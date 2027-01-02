import {firebaseConfig} from '../firebase-config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createCommandHandler,createPlayerZoo,firebaseEndpoint} from '../server/engine.js';
import {LocalStore} from '../server/local-store.js';
import {DAY,MONTH,buy,buildEnclosure,assign,releaseDefaults,stats} from '../game.js';
import {paths} from '../server/firestore-model.js';

function setup(t,configure=()=>{},file){
  const z=createPlayerZoo('uid',0);
  configure(z);
  const db=new LocalStore(file);
  t.after(()=>db.close());
  db.seed(z);
  let now=0,id=0;
  const handle=createCommandHandler(db,()=>now);
  const request=(action='resume',args={})=>({auth:{uid:'uid'},data:{
    requestId:'r'+ ++id,zooId:z.zooId,revision:db.load('uid').revision,action,args}});
  const send=(...args)=>handle(request(...args));
  return {z,db,request,handle,send,state:()=>db.load('uid'),at:v=>now=v};
}
function pair(z){
  buy(z,'ibex','m',0);buildEnclosure(z,1);
  buy(z,'ibex','w',0);assign(z,3,2);
}
test('only authenticated owners and exact commands reach the simulation',async t=>{
  const {request,handle,state}=setup(t);
  const req=request();
  await assert.rejects(handle({data:req.data}),{code:'unauthenticated'});
  await assert.rejects(handle({...req,auth:{uid:'other'}}),{code:'permission-denied'});
  for(const extra of [{now:1},{ownerUid:'uid'},{cash:1},{action:'skip-year'},{action:'test-tokens'},
    {action:'test-cash'},{action:'constructor'},{revision:-1},{action:'buy',args:{kind:'ibex',sex:'m',price:0}},
    {action:'configure-release',args:{penId:'pen',reserve:0,settings:{...releaseDefaults,normal:101}}},
    {action:'release-holding',args:{animalIds:['a','a']}}]){
    await assert.rejects(handle({...req,data:{...req.data,...extra}}),{code:'invalid-argument'});
  }
  await assert.rejects(handle({...req,data:{...req.data,zooId:'other'}}),{code:'permission-denied'});
  assert.equal(state().revision,0);
});
test('parallel purchases, changed retries and conflicting revisions cannot double charge',async t=>{
  const {request,handle,state,at}=setup(t);
  const req=request('buy',{kind:'ibex',sex:'w'}),stale=request('buy',{kind:'ibex',sex:'m'});
  const [a,b]=await Promise.all([handle(req),handle(req)]);
  assert.deepEqual(a,b);
  assert.equal(a.actionDelta.tokens,-24);
  assert.equal(state().tokens,40);
  at(DAY);
  await assert.rejects(handle(stale),{code:'aborted'});
  req.data.args.sex='m';
  await assert.rejects(handle(req),{code:'already-exists'});
  assert.equal(state().animals.length,1);
  assert.equal(state().updated,0);
});
test('receipt persists after reconnect and after subsequent actions',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'zoo-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'db');
  const {request,handle,send,state}=setup(t,pair,file);
  const animalId=state().animals[0].globalId;
  const req=request('return',{animalId});
  const first=await handle(req);
  await send('resume');
  const second=new LocalStore(file);
  try{
    assert.deepEqual(await createCommandHandler(second,()=>DAY)(req),first);
    assert.equal(second.load('uid').tokens,40);
    assert.equal(second.load('uid').revision,2);
    assert.equal(second.archive(paths.animal(animalId)).status,'returned');
  }finally{second.close();}
});
test('72 hours advance exactly 24 once. Clock rollback never creates time',async t=>{
  const {at,state,send,request,handle}=setup(t,z=>{pair(z);z.pens[0].breedingPaused=true;});
  at(3*DAY);
  const req=request(),first=await handle(req);
  assert.equal(first.report.simulated,DAY);
  assert.equal(first.pausedMs,2*DAY);
  assert.equal(first.report.entries,12*stats(state()).guests);
  assert.equal(state().updated,3*DAY);
  assert.deepEqual(await handle(req),first);
  const saved=state();
  at(DAY);
  assert.equal((await send()).report.elapsed,0);
  assert.equal(state().cash,saved.cash);
  at(3*DAY+100);
  await send();
  assert.equal(state().time,DAY+100);
});
test('invalidated purchase after catch-up still checkpoints a birth exactly once',async t=>{
  const {state,request,handle,at,db}=setup(t,z=>{
    pair(z);
    z.pens[0].breedingPaused=true;
    z.pens[0].autoRelease={...releaseDefaults,newborn:true,normal:100};
    z.animals[1].pregnancy={father:structuredClone(z.animals[0]),due:1,litter:[2,2]};
  });
  at(500);
  const req=request('buy',{kind:'bear',sex:'w'});
  const result=await handle(req);
  assert.equal(result.accepted,false);
  assert.equal(result.report.tokenDelta,10);
  assert.equal(result.report.expenses,200);
  assert.equal(state().animals.length,2);
  assert.equal(state().tokens,26);
  assert.equal(state().time,500);
  assert.deepEqual(await handle(req),result);
  assert.equal(db.load('uid').tokens,26);
  assert.doesNotMatch(JSON.stringify(result),/carrier|father|traitKnown|genes/);
});
test('IDs, occupancy, explicit automation settings, research and server budget',async t=>{
  const {state,send,at}=setup(t,z=>{z.cash=500000;});
  await send('buy',{kind:'ibex',sex:'w'});
  const animalId=state().animals[0].globalId;
  assert.ok((await send('build',{animalId})).accepted);
  const penId=state().pens[0].globalId;
  for(let i=0;i<2;i++)await send('breeding-automation',{penId,setting:'breedingPaused',enabled:true});
  assert.equal(state().pens[0].breedingPaused,true);
  assert.ok((await send('unlock-research')).accepted);
  await assert.rejects(send('start-breeding-research',{penId}),{code:'invalid-argument'});
  at(6*MONTH);
  await send();
  assert.deepEqual(state().research,{unlocked:true});
  assert.equal((await send('demolish',{penId})).accepted,false);
  await send('move',{animalId});
  assert.equal((await send('release-holding',{animalIds:[animalId,'foreign']})).accepted,false);
  assert.equal(state().animals.length,1);
  assert.ok((await send('release-holding',{animalIds:[animalId]})).accepted);
  assert.equal(state().animals.length,0);
});
test('storage failure rolls back zoo, archive and receipt together',async t=>{
  const {handle,request,state,db}=setup(t,pair);
  const before=state(),animalId=before.animals[0].globalId;
  const req=request('return',{animalId});
  const original=db.transact.bind(db);
  db.transact=(uid,id,fn)=>original(uid,id,input=>{
    const result=fn(input);
    result.reply.invalid=1n; // receipt serialization fails after archive insertion
    return result;
  });
  await assert.rejects(handle(req),TypeError);
  assert.deepEqual(state(),before);
  assert.equal(db.archive(paths.animal(animalId)),undefined);
  db.transact=original;
  assert.ok((await handle(req)).accepted);
});
test('Firebase callable boundary uses trusted auth and maps errors',async t=>{
  const {db,request}=setup(t);
  const endpoint=firebaseEndpoint({
    onCall:(options,fn)=>{assert.equal(options.region,'europe-west3');assert.equal(options.enforceAppCheck,true);return fn;},
    HttpsError:class extends Error{constructor(code,msg){super(msg);this.code=code;}}
  },db);
  await assert.rejects(endpoint({data:request().data}),{code:'unauthenticated'});
  const app={appId:firebaseConfig.appId};
  await assert.rejects(endpoint(request()),{code:'unauthenticated'});
  await assert.rejects(endpoint({...request(),app:{appId:'other'}}),{code:'permission-denied'});
  await assert.rejects(endpoint({data:request().data,app}),{code:'unauthenticated'});
  for(const name of ['test-cash','test-tokens','skip-month','skip-year'])
    await assert.rejects(endpoint({...request(name),app}),{code:'invalid-argument'});
  assert.equal((await endpoint({...request(),app})).accepted,true);
});

test('daily limits use the clock of the server even after a return or clock rollback',async t=>{
  const {at,state,send}=setup(t,z=>{z.tokens=1000;});
  const midnight=new Date(2026,11,30).getTime();
  // Start the server clock immediately before the local server day changes.
  at(midnight-1);
  for(let i=0;i<4;i++)assert.ok((await send('buy',{kind:'ibex',sex:'w'})).accepted);
  const animalId=state().animals[0].globalId;
  assert.ok((await send('return',{animalId})).accepted);
  at(midnight-DAY-1);
  assert.equal((await send('buy',{kind:'ibex',sex:'m'})).accepted,false);
  at(midnight);
  assert.ok((await send('buy',{kind:'ibex',sex:'m'})).accepted);
});

test('same request ID is scoped to the authenticated player',async t=>{
  const {db,handle,request}=setup(t);
  const z=createPlayerZoo('other',0);db.seed(z);
  const req=request('buy',{kind:'ibex',sex:'w'});
  await handle(req);
  await assert.rejects(handle({...req,auth:{uid:'other'}}),{code:'permission-denied'});
  const other=await handle({auth:{uid:'other'},data:{...req.data,zooId:z.zooId}});
  assert.equal(other.zooId,z.zooId);
  assert.equal(db.load('other').tokens,40);
});

test('starter rewards use server progress, reject invented amounts and survive retries', async t=>{
  const {request,handle,state,send}=setup(t,pair);
  const start=state();
  for(const args of [{id:'pair',tokens:999},{id:'missing'},{id:'__proto__'}])
    await assert.rejects(send('task-claim',args),{code:'invalid-argument'});
  assert.equal((await send('task-claim',{id:'birth'})).accepted,false);
  const req=request('task-claim',{id:'pair'});
  assert.equal((await handle(req)).accepted,true);
  assert.equal((await handle(req)).accepted,true);
  assert.equal((await send('task-claim',{id:'pair'})).accepted,false);
  assert.equal(state().cash,start.cash+500);
  assert.equal(state().tokens,start.tokens+15);
  assert.equal(state().taskBook.progress.pair,'claimed');
});

test('daily chest: server day, immutable retries, duplicate and stale claims',async t=>{
  const {request,send,handle,state,at}=setup(t);
  const day='1970-01-01';
  for(const args of [{day,cash:500},{day,tokens:25},{day,now:0},{day:[]},{}])
    await assert.rejects(send('daily-chest',args),{code:'invalid-argument'});
  assert.equal((await send('daily-chest',{day:'1970-01-02'})).accepted,false);
  const req=request('daily-chest',{day});
  const first=await handle(req);
  assert.ok(first.accepted);
  const prize=state().taskBook.dailyChest;
  assert.deepEqual(first.actionDelta,{cash:prize.cash,tokens:prize.tokens});
  assert.deepEqual(await handle(req),first);
  assert.equal((await send('daily-chest',{day})).accepted,false);
  assert.deepEqual(state().taskBook.dailyChest,prize);
  assert.equal(state().cash,8000+prize.cash);
  assert.equal(state().tokens,64+prize.tokens);
  at(23*3600000);
  assert.equal((await send('daily-chest',{day})).accepted,false);
  assert.ok((await send('daily-chest',{day:'1970-01-02'})).accepted);
  assert.equal(state().taskBook.dailyChest.day,'1970-01-02');
});
