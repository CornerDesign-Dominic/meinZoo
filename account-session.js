// The default Firebase app holds existing accounts. A second auth session
// keeps a guest available when the player temporarily switches accounts.
export async function openSession(primary, guest, sdk, prepare=()=>{}) {
  await Promise.all([primary.authStateReady(),guest.authStateReady()]);
  const auth = primary.currentUser ? primary : guest;
  prepare(auth);
  if (!auth.currentUser) await sdk.signInAnonymously(guest);
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Missing Firebase session');
  const current = () => (primary.currentUser ?? guest.currentUser)?.uid === uid;
  return {
    auth, sdk, uid, current,
    watch(onChange) {
      const check = () => { if (!current()) onChange(); };
      const unsub = [primary,guest].map(a=>sdk.onAuthStateChanged(a,check));
      return () => unsub.forEach(stop=>stop());
    },
    async link(email,password) {
      const user = auth.currentUser;
      if (!current() || !user?.isAnonymous) throw new Error('Guest session changed');
      const credential = sdk.EmailAuthProvider.credential(email,password);
      const result = await sdk.linkWithCredential(user,credential);
      if (result.user.uid !== uid || !current()) throw new Error('Unexpected account change');
      return result.user;
    },
    async login(email,password) {
      if (!current()) throw new Error('Session changed');
      prepare(primary);
      return sdk.signInWithEmailAndPassword(primary,email,password);
    },
    async logout() {
      if (!current() || auth.currentUser.isAnonymous) return;
      await sdk.signOut(auth);
    }
  };
}

const legacyKeys = ['meinzoo-save-v3','meinzoo-save-v2','meinzoo-save-v1'];
export function accountStore(storage,session) {
  const key = 'meinzoo-save-v3:uid:' + encodeURIComponent(session.uid);
  const claim = 'meinzoo-legacy-owner';
  function read() {
    if (!session.current()) throw new Error('Account changed');
    const data = JSON.parse(storage.getItem(key));
    if (data && data.ownerUid !== session.uid) throw new Error('Wrong zoo owner');
    return data;
  }
  function save(zoo) {
    if (session.deleting || !session.current() || (zoo.ownerUid && zoo.ownerUid !== session.uid))
      throw new Error('Wrong zoo owner');
    zoo.ownerUid = session.uid;
    storage.setItem(key,JSON.stringify(zoo));
  }
  function migrate() {
    const existing = read();
    if (existing) return existing;
    const owner = storage.getItem(claim);
    if (owner && owner !== session.uid) return null;
    for (const oldKey of legacyKeys) {
      const old = JSON.parse(storage.getItem(oldKey));
      if (!old || (old.ownerUid && old.ownerUid !== session.uid)) continue;
      storage.setItem(claim,session.uid);
      save(old);
      return old;
    }
    return null;
  }
  return {read,save,migrate};
}

// Clear only this account. A different guest can remain signed in on the
// same device. Unscoped legacy saves belong to their first migration owner.
export function clearPlayerData(storage,uid){
  storage.removeItem('meinzoo-save-v3:uid:'+encodeURIComponent(uid));
  storage.removeItem('meinzoo-overview-v1:'+encodeURIComponent(uid));
  const claim='meinzoo-legacy-owner',mine=storage.getItem(claim)===uid;
  for(const key of legacyKeys){
    const value=storage.getItem(key);
    if(!value)continue;
    let owner;
    try{owner=JSON.parse(value)?.ownerUid}catch{if(!mine)continue}
    if(owner===uid||(!owner&&mine))storage.removeItem(key);
  }
  if(mine)storage.removeItem(claim);
}

export async function removePlayer(session,password,storage,queue){
  const {uid,sdk,auth}=session,user=auth.currentUser;
  const check=()=>{
    if(!session.current()||user?.uid!==uid||auth.currentUser!==user)throw Error('Account changed');
  };
  check();
  if(session.deleting)throw Error('Deletion pending');
  session.deleting=true;
  try{
    if(!user.isAnonymous){
      const credential=sdk.EmailAuthProvider.credential(user.email,password);
      await sdk.reauthenticateWithCredential(user,credential);
      check();
    }
    if(queue){
      await user.getIdToken(true);
      check();
      const result=await queue();
      if(result?.data?.queued!==true)throw Error('Not confirmed');
    }else await sdk.deleteUser(user);
  }catch(error){
    session.deleting=false;
    throw error;
  }
  try{
    clearPlayerData(storage,uid);
  }finally{
    if(auth.currentUser?.uid===uid)await sdk.signOut(auth);
  }
}
