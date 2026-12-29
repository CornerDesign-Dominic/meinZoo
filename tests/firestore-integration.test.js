import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {createPlayerZoo,createCommandHandler} from '../server/engine.js';
import {FirestoreStore} from '../server/firestore-store.js';
import {paths} from '../server/firestore-model.js';
import {buy,buildEnclosure,DAY} from '../game.js';

const host=process.env.FIRESTORE_EMULATOR_HOST;
test('FB-04 Firestore', {skip:!host}, async t=>{
  assert.match(host,/^(127\.0\.0\.1|localhost):\d+$/);
  const {initializeApp,deleteApp}=await import('firebase-admin/app');
  const {getFirestore}=await import('firebase-admin/firestore');
  const app=initializeApp({projectId:'demo-meinzoo'},randomUUID());
  t.after(()=>deleteApp(app));
  const db=getFirestore(app),a=new FirestoreStore(db),b=new FirestoreStore(db);
  const uid=randomUUID(),start=Date.now();
  let time=start;
  const send=(store,data,user=uid)=>createCommandHandler(store,()=>time)({auth:{uid:user},data});
  const cmd=(z,action='resume',args={})=>({requestId:randomUUID(),revision:z.revision,zooId:z.zooId,action,args});
  const state=r=>JSON.parse(r.state);
  const z=createPlayerZoo(uid,1);
  buy(z,'fox','m',1);buildEnclosure(z,1);
  z.animals[0].carrier=true;z.animals[0].traitKnown=false;
  z.zooPlacement={groups:[],order:[2]};
  const raw=JSON.stringify(z);
  const grant=db.doc('imports/'+uid);
  await t.test('approved migration once, private traits masked, server clock',async()=>{
    assert.equal(await a.open(uid,true),null);
    await assert.rejects(a.open(uid,raw),{code:'permission-denied'});
    await grant.create({sha256:createHash('sha256').update(raw).digest('hex')});
    await assert.rejects(a.open(uid,raw+' '),{code:'permission-denied'});
    const p=await a.open(uid,raw,start);
    assert.equal((await grant.get()).exists,false);
    const s=state(await send(b,cmd(p)));
    assert.equal(s.zooId,z.zooId);assert.equal(s.updated,start);
    assert.equal(s.animals[0].carrier,undefined);
    assert.deepEqual(s.zooPlacement,z.zooPlacement);
    assert.equal((await db.doc(paths.animal(z.animals[0].globalId)).get()).data().privateState.carrier,true);
    assert.equal((await b.open(uid,raw)).revision,1);
  });
  await t.test('two devices, one purchase, stale writes rejected, unchanged animal untouched',async()=>{
    const ref=db.doc(paths.animal(z.animals[0].globalId));
    const before=(await ref.get()).updateTime;
    const purchase=cmd(await b.open(uid,null),'buy',{kind:'fox',sex:'w'});
    const [one,two]=await Promise.all([send(a,purchase),send(b,purchase)]);
    assert.deepEqual(one,two);
    assert.equal(state(one).animals.length,2);
    assert.ok(before.isEqual((await ref.get()).updateTime));
    await assert.rejects(send(b,{...purchase,requestId:randomUUID()}),{code:'aborted'});
    const other=randomUUID();
    await b.open(other,null);
    await assert.rejects(send(b,purchase,other),{code:'permission-denied'});
    time+=3*DAY;
    const newer=await send(b,cmd(await b.open(uid,null)));
    assert.equal(newer.report.simulated,DAY);
    assert.equal(state(await send(a,purchase)).revision,state(newer).revision);
  });
  await t.test('reconnect resolves a lost confirmation and fences delayed purchases',async()=>{
    const user=randomUUID();
    const pointer=await a.open(user,null,time);
    const purchase=cmd(pointer,'buy',{kind:'fox',sex:'m'});
    await send(a,purchase,user); // Commit succeeded but the device missed the reply.
    const sync=state(await send(b,cmd(await b.open(user,true)),user));
    assert.equal(sync.animals.length,1);
    const late=cmd(sync,'buy',{kind:'fox',sex:'w'});
    const fresh=state(await send(b,cmd(await b.open(user,true)),user));
    await assert.rejects(send(a,late,user),{code:'aborted'});
    const final=state(await send(a,cmd(await a.open(user,true)),user));
    assert.equal(final.tokens,fresh.tokens);
    assert.deepEqual(final.animals.map(x=>x.globalId),sync.animals.map(x=>x.globalId));
  });
  await t.test('colliding animal ID rolls back player, grant and checkpoint',async()=>{
    const other=randomUUID(),copy={...z,ownerUid:other,zooId:'z_'+randomUUID()};
    const data=JSON.stringify(copy),ref=db.doc('imports/'+other);
    await ref.create({sha256:createHash('sha256').update(data).digest('hex')});
    await assert.rejects(a.open(other,data),e=>e.code===6);
    assert.equal((await db.doc(paths.player(other)).get()).exists,false);
    assert.equal((await db.doc(paths.simulation(copy.zooId,'core-0')).get()).exists,false);
    assert.ok((await ref.get()).exists);
  });
  await t.test('concurrent first launch creates one zoo, wrong schema stops writes',async()=>{
    const other=randomUUID();
    const [x,y]=await Promise.all([a.open(other,null),b.open(other,null)]);
    assert.equal(x.zooId,y.zooId);
    await db.doc(paths.player(other)).update({schemaVersion:999});
    await assert.rejects(send(b,cmd(x),other),{code:'failed-precondition'});
  });
});
