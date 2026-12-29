import test from 'node:test';
import assert from 'node:assert/strict';
import {openSession,accountStore} from '../account-session.js';
import {initialDocuments,paths} from '../server/firestore-model.js';
import {newGame} from '../game.js';

function setup() {
  const values=new Map();
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
  const client=()=>({currentUser:null,authStateReady:async()=>{},notify:()=>{}});
  const primary=client(),guest=client();
  let guests=0;
  const sdk={
    signInAnonymously:async auth=>{auth.currentUser={uid:'guest'+ ++guests,isAnonymous:true};},
    EmailAuthProvider:{credential:(email,password)=>({email,password})},
    linkWithCredential:async (user,{email})=>{
      if(email==='used')throw Object.assign(new Error(),{code:'auth/email-already-in-use'});
      user.isAnonymous=false;user.email=email;guest.notify();return {user};
    },
    signInWithEmailAndPassword:async(auth,email)=>{auth.currentUser={uid:email,isAnonymous:false};auth.notify();},
    signOut:async auth=>{auth.currentUser=null;auth.notify();},
    onAuthStateChanged:(auth,fn)=>{auth.notify=fn;return ()=>auth.notify=()=>{};}
  };
  return {primary,guest,storage,open:()=>openSession(primary,guest,sdk),sdk};
}

test('returning Firebase user takes precedence before any anonymous account is created',async()=>{
  const {primary,guest,open}=setup();
  primary.authStateReady=async()=>{primary.currentUser={uid:'registered'};};
  assert.equal((await open()).uid,'registered');
  assert.equal(guest.currentUser,null);
});

test('one guest persists through linking and keeps the original zoo and UID',async()=>{
  const {storage,open}=setup(),s=await open(),store=accountStore(storage,s);
  const old=newGame(0);
  storage.setItem('meinzoo-save-v3',JSON.stringify(old));
  assert.equal(store.migrate().zooId,old.zooId);
  let changes=0;s.watch(()=>changes++);
  await assert.rejects(s.link('used','password'),{code:'auth/email-already-in-use'});
  assert.ok(s.auth.currentUser.isAnonymous);
  await s.link('fresh','password');
  const again=await open();
  assert.equal(changes,0);
  assert.equal(again.uid,s.uid);
  assert.equal(again.auth.currentUser.isAnonymous,false);
  assert.equal(accountStore(storage,again).read().zooId,old.zooId);
  await s.logout();
  assert.equal(changes,1);
  assert.equal(accountStore(storage,await open()).migrate(),null);
});

test('switches isolate saves, stale tabs cannot write, logout restores guest',async()=>{
  const {open,storage}=setup(),a=await open(),store=accountStore(storage,a);
  const z=newGame(0);store.save(z);
  let changes=0;const stop=a.watch(()=>changes++);
  await a.login('B','password');
  assert.equal(changes,1);stop();
  assert.throws(()=>store.save(z));
  const b=await open(),other=accountStore(storage,b);
  assert.equal(other.migrate(),null);
  assert.throws(()=>other.save(z));
  const second=newGame(1);other.save(second);
  await b.logout();
  const again=await open();
  assert.equal(accountStore(storage,again).read().zooId,z.zooId);
  await again.login('B','password');
  assert.equal(accountStore(storage,await open()).read().zooId,second.zooId);
  assert.throws(()=>initialDocuments(z,'B'));
  assert.equal(initialDocuments(z,a.uid).get(paths.zoo(z.zooId)).ownerUid,a.uid);
});

test('failed guest login does not consume an existing save',async()=>{
  const {storage,sdk,open}=setup();
  storage.setItem('meinzoo-save-v3','original');
  sdk.signInAnonymously=async()=>{throw new Error('offline');};
  await assert.rejects(open(),/offline/);
  assert.equal(storage.getItem('meinzoo-save-v3'),'original');
  assert.equal(storage.getItem('meinzoo-legacy-owner'),null);
});
