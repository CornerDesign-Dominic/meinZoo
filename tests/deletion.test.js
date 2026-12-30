import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {activeAccount,checkConfirmation,requestDeletion,finishDeletion,enqueue} from '../server/deletion.js';
import {FirestoreStore} from '../server/firestore-store.js';
import {createCommandHandler} from '../server/engine.js';
import {firebaseConfig} from '../firebase-config.js';

const confirm={confirm:'DELETE',expectedUid:'a'};
const guest={firebase:{sign_in_provider:'anonymous'}};
const registered={firebase:{sign_in_provider:'password'},auth_time:100};
const user={uid:'a',email:'test@example.invalid',providerData:[{}]};
test('deletion requires explicit confirmation, recent login and correct account type',()=>{
  checkConfirmation(confirm,guest,{uid:'a',providerData:[]});
  checkConfirmation(confirm,registered,user,400000);
  assert.throws(()=>checkConfirmation(confirm,registered,user,401000));
  assert.throws(()=>checkConfirmation(confirm,guest,user));
  for(const data of [{},null,{...confirm,uid:'other'},{...confirm,expectedUid:'other'},{confirm:'no'}])
    assert.throws(()=>checkConfirmation(data,registered,user,100000),{code:'invalid-argument'});
});

test('deletion rejects missing app evidence and unauthenticated callers',async()=>{
  const {deletePlayer}=await import('../server/index.js');
  const app={appId:firebaseConfig.appId};
  for(const request of [{app},{auth:{uid:'someone'}}])
    await assert.rejects(deletePlayer.run({...request,data:confirm}),{code:'unauthenticated'});
});

const {FIRESTORE_EMULATOR_HOST:fs,FIREBASE_AUTH_EMULATOR_HOST:host}=process.env;
test('FB-07 Auth and Firestore deletion with interruption and retries',{skip:!fs||!host},async t=>{
  for(const h of [host,fs])assert.match(h,/^(127\.0\.0\.1|localhost):\d+$/);
  const {initializeApp,deleteApp}=await import('firebase-admin/app');
  const {getFirestore}=await import('firebase-admin/firestore');
  const {getAuth}=await import('firebase-admin/auth');
  const app=initializeApp({projectId:'demo-meinzoo'},randomUUID());
  t.after(()=>deleteApp(app));
  const db=getFirestore(app),auth=getAuth(app);
  const store=new FirestoreStore(db,uid=>activeAccount(auth,uid));
  const {uid}=await auth.createUser({email:randomUUID()+'@example.invalid'});
  const other=await auth.createUser({});
  const foreign=await store.open(other.uid,null);
  const p=await store.open(uid,null);
  const pointer=db.doc('players/'+uid);
  const request={auth:{uid,token:{...registered,auth_time:Math.floor(Date.now()/1000)}},data:{...confirm,expectedUid:uid}};
  const action=createCommandHandler(store);
  const buy=()=>action({auth:{uid},data:{zooId:p.zooId,revision:p.revision,action:'buy',args:{kind:'ibex',sex:'w'},requestId:randomUUID()}});
  const first=await buy();
  const id=JSON.parse(first.state).animals[0].globalId;
  const receipts=db.collection('transactions').where('command.zooId','==',p.zooId);
  assert.equal((await receipts.get()).size,1);
  const archive=db.doc('animals/an_'+p.zooId+'_1');
  const unrelated=db.doc('animals/'+randomUUID());
  const batch=db.batch();
  batch.set(db.doc('imports/'+uid),{sha256:'pending'});
  batch.set(archive,{kind:'ibex',parentIds:[id],breederZooId:p.zooId,name:'personal',privateState:{carrier:true}});
  batch.set(unrelated,{kind:'ibex',ownerZooId:foreign.zooId,breederZooId:p.zooId,name:'kept'});
  for(let i=0;i<151;i++)batch.set(db.doc('animals/'+randomUUID()),{kind:'ibex',archiveZooId:p.zooId});
  await batch.commit();
  await requestDeletion(db,auth,request);
  const job=(await pointer.get()).data().deleting;
  await requestDeletion(db,auth,request);
  assert.equal((await pointer.get()).data().deleting,job);
  await assert.rejects(store.open(uid,null),{code:'cancelled'});
  await assert.rejects(buy(),{code:'cancelled'});
  await assert.rejects(finishDeletion(db,{getUser:()=>auth.getUser(uid),deleteUser:async()=>{throw Error('interrupted')}},job),/interrupted/);
  assert.ok((await db.doc('deletions/'+job).get()).exists);
  await finishDeletion(db,auth,job);
  await finishDeletion(db,auth,job);
  await assert.rejects(auth.getUser(uid),{code:'auth/user-not-found'});
  await assert.rejects(store.open(uid,null),{code:'unauthenticated'});
  for(const path of [pointer.path,archive.path,'animals/'+id,'deletions/'+job,'imports/'+uid,'zoos/'+p.zooId,'zoos/'+p.zooId+'/simulation/core-0'])
    assert.equal((await db.doc(path).get()).exists,false,path);
  assert.equal((await receipts.get()).empty,true);
  const lineage=await db.collection('lineage').get();
  const records=lineage.docs.map(d=>d.data());
  assert.ok(records.length>=153);
  assert.ok(records.some(a=>a.parentIds.some(parent=>lineage.docs.some(d=>d.id===parent))));
  for(const a of records)assert.deepEqual(Object.keys(a).sort(),['generation','kind','parentIds']);
  assert.ok(!JSON.stringify(records).includes(p.zooId));
  assert.deepEqual((await unrelated.get()).data(),{kind:'ibex',ownerZooId:foreign.zooId,breederZooId:null,name:'kept'});
  assert.equal((await store.open(other.uid,null)).zooId,foreign.zooId);
  await auth.deleteUser(other.uid);
  await enqueue(db,other.uid,other.metadata.creationTime,true);
  await finishDeletion(db,auth,(await db.doc('players/'+other.uid).get()).data().deleting);
  assert.equal((await unrelated.get()).exists,false);
});

import {removePlayer,clearPlayerData} from '../account-session.js';
test('local cleanup removes only owned saves, overview and claimed legacy data',()=>{
  const keys=['meinzoo-overview-v1:a','meinzoo-save-v3:uid:a','meinzoo-save-v1',
    'meinzoo-save-v3:uid:b','meinzoo-overview-v1:b'];
  const values=new Map(keys.map(k=>[k,'{}']));
  values.set('meinzoo-legacy-owner','a');
  values.set('meinzoo-save-v2','{"ownerUid":"b"}');
  const storage={getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  clearPlayerData(storage,'a');
  assert.deepEqual([...values.keys()],[...keys.slice(3),'meinzoo-save-v2']);
});

test('wrong password, changed session and unconfirmed deletion preserve local data',async()=>{
  let removed=0,active=true;
  const storage={getItem:()=>null,removeItem:()=>removed++};
  const user={email:'x@example.invalid',uid:'a',getIdToken:async()=>{}};
  const sdk={EmailAuthProvider:{credential:()=>({})},reauthenticateWithCredential:async()=>{throw Error('wrong')},
    signOut:async()=>{active=false}};
  const s={auth:{currentUser:user},sdk,uid:user.uid,current:()=>active};
  await assert.rejects(removePlayer(s,'bad',storage,null),/wrong/);
  sdk.reauthenticateWithCredential=async()=>{active=false};
  await assert.rejects(removePlayer(s,'ok',storage,null),/changed/);
  active=true;sdk.reauthenticateWithCredential=async()=>{};
  await assert.rejects(removePlayer(s,'ok',storage,async()=>({data:{}})),/confirmed/);
  assert.equal(removed,0);
  await removePlayer(s,'ok',storage,async()=>({data:{queued:true}}));
  assert.equal(removed,2);
  assert.equal(active,false);
});

test('a guest deletion is bound to the confirmed session even during a token refresh',async()=>{
  let active=true,requests=0;
  const guest={uid:'guest',isAnonymous:true,getIdToken:async()=>{active=false}};
  const session={uid:'guest',auth:{currentUser:guest},current:()=>active,sdk:{}};
  await assert.rejects(removePlayer(session,null,{},()=>{requests++}),/changed/);
  assert.equal(requests,0);
  assert.equal(session.deleting,false);
});
