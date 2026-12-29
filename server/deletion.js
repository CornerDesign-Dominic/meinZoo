import {createHash,randomUUID} from 'node:crypto';
import {paths} from './firestore-model.js';
import {CommandError} from './actions.js';

const fail=code=>{throw new CommandError(code)};
const pedigreeKey=id=>createHash('sha256').update('pedigree-v1:'+id).digest('hex');

export async function activeAccount(auth,uid){
  try{
    const user=await auth.getUser(uid);
    if(user.disabled)fail('unauthenticated');
    return user;
  }catch(error){
    if(error.code==='auth/user-not-found')fail('unauthenticated');
    throw error;
  }
}

// The UID is obtained exclusively from the verified callable context.
// Anonymous sessions have no password. Never accept an old anonymous token
// for a guest that has subsequently been linked to an email address.
export function checkConfirmation(data,token,user,now=Date.now()){
  if(data?.confirm!=='DELETE'||!user.uid||data.expectedUid!==user.uid||Object.keys(data).length!==2)fail('invalid-argument');
  const provider=token?.firebase?.sign_in_provider;
  if(provider==='anonymous'&&!user.email&&!user.providerData.length)return;
  const age=Math.floor(now/1000)-token?.auth_time;
  if(provider!=='password'||!user.email||!Number.isSafeInteger(token.auth_time)||age<0||age>300)
    fail('unauthenticated');
}

export async function requestDeletion(db,auth,request){
  const {uid,token}=request.auth;
  const user=await activeAccount(auth,uid);
  checkConfirmation(request.data,token,user);
  return enqueue(db,uid,user.metadata.creationTime);
}

export async function enqueue(db,uid,created,external=false){
  const player=db.doc(paths.player(uid));
  return db.runTransaction(async tx=>{
    const pointer=(await tx.get(player)).data();
    if(pointer?.deleting)return {queued:true};
    if(!pointer&&external){
      tx.delete(db.doc('imports/'+uid));
      return {queued:false};
    }
    const zooId=pointer?.zooId??null;
    if(zooId){
      const zoo=(await tx.get(db.doc(paths.zoo(zooId)))).data();
      if(zoo?.ownerUid!==uid)fail('permission-denied');
    }
    // A single commit fences openZoo and every in-flight zooAction.
    const job=randomUUID();
    tx.set(player,{deleting:job,zooId});
    tx.create(db.doc('deletions/'+job),{uid,zooId,created});
    tx.delete(db.doc('imports/'+uid));
    return {queued:true};
  });
}

async function drain(db,query,apply){
  for(;;){
    const count=await db.runTransaction(async tx=>{
      const page=await tx.get(query.limit(150));
      for(const doc of page.docs)apply(tx,doc);
      return page.size;
    });
    if(count<150)return;
  }
}

// Never retain names, raw legacy IDs (some contain zoo IDs), account keys,
// private genes, balances or timestamps in the relationship graph.
function retire(db,tx,doc,zooId){
  const a=doc.data();
  if(a.ownerZooId&&a.ownerZooId!==zooId){
    const updates={};
    if(a.breederZooId===zooId)updates.breederZooId=null;
    if(a.archiveZooId===zooId)updates.archiveZooId=null;
    tx.update(doc.ref,updates);
    return;
  }
  tx.set(db.doc('lineage/'+pedigreeKey(doc.id)),{
    kind:a.kind,generation:a.generation??null,parentIds:(a.parentIds??[]).map(pedigreeKey)
  });
  tx.delete(doc.ref);
}

export async function finishDeletion(db,auth,jobId){
  const job=db.doc('deletions/'+jobId);
  const data=(await job.get()).data();
  if(!data)return;
  const {uid,zooId,created}=data;
  const player=db.doc(paths.player(uid));
  if((await player.get()).data()?.deleting!==jobId)return;
  if(zooId){
    const animals=db.collection('animals');
    for(const field of ['ownerZooId','archiveZooId','breederZooId']){
      await drain(db,animals.where(field,'==',zooId),(tx,doc)=>retire(db,tx,doc,zooId));
    }
    await drain(db,db.collection('transactions').where('command.zooId','==',zooId),
      (tx,doc)=>tx.delete(doc.ref));
    await db.recursiveDelete(db.doc(paths.zoo(zooId)));
  }
  try{
    const user=await auth.getUser(uid);
    if(user.metadata.creationTime!==created)fail('failed-precondition');
    await auth.deleteUser(uid);
  }catch(error){
    if(error.code!=='auth/user-not-found')throw error;
  }
  await db.runTransaction(async tx=>{
    if((await tx.get(player)).data()?.deleting!==jobId)return;
    tx.delete(player);
    tx.delete(job);
  });
}
