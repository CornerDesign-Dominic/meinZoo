import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createPlayerZoo} from '../server/engine.js';
import {buy} from '../game.js';
import {display} from '../server/player-view.js';
import {firebaseConfig} from '../firebase-config.js';

test('unanalysed carriers and non-carriers have identical visible state',()=>{
  const z=createPlayerZoo('player');
  buy(z,'ibex','w');
  const a=z.animals[0];
  Object.assign(a,{bred:true,traitKnown:false,carrier:true,privateState:{secret:true},
    pregnancy:{due:123,father:{name:'Fox',carrier:true,genes:{secret:true}},litter:[1,4]}});
  a.genes.secret=42;
  z.internal='secret';
  const first=display(z);
  a.carrier=false;
  assert.equal(first,display(z));
  assert.doesNotMatch(first,/secret|carrier|litter|privateState/);
  const visible=JSON.parse(first).animals[0];
  assert.deepEqual(visible.pregnancy,{due:123,father:{name:'Fox'}});
  assert.equal(visible.genes.size,a.genes.size);
  a.traitKnown=true;
  assert.equal(JSON.parse(display(z)).animals[0].carrier,false);
  a.carrier=true;
  assert.equal(JSON.parse(display(z)).animals[0].carrier,true);
});

test('release UI has no open time or balance controls; local beta grant is gated',async()=>{
  for(const name of ['app.js','index.html','cloud-client.js']){
    const source=await readFile(new URL('../'+name,import.meta.url),'utf8');
    assert.doesNotMatch(source,/test-cash|test-tokens|skip-month|skip-year|vorspulen/i);
    if(name!=='app.js')assert.doesNotMatch(source,/Testguthaben/i);
    else{
      assert.match(source,/!cloud && initialSave \? \{available:/);
      assert.match(source,/if\(cloud\|\|!initialSave\|\|!session.current\(\)\|\|session.deleting\)/);
      assert.match(source,/if\(!await verifyTestCode\(code\)\)/);
    }
  }
});

test('both callable handlers require verified account and correct App Check context',async()=>{
  const {openZoo,zooAction}=await import('../server/index.js');
  const auth={uid:'guest'},app={appId:firebaseConfig.appId};
  for(const fn of [openZoo,zooAction]){
    for(const request of [{auth},{app},{auth,data:{app,uid:'guest'}}])
      await assert.rejects(fn.run(request),{code:'unauthenticated'});
    await assert.rejects(fn.run({auth,app:{appId:'wrong'}}),{code:'permission-denied'});
    await assert.rejects(fn.run({auth,app,data:{local:null,uid:'other'}}),{code:'invalid-argument'});
  }
});

const host=process.env.FIRESTORE_EMULATOR_HOST;
test('direct Firestore access is denied even for the owner', {skip:!host}, async t=>{
  assert.match(host,/^(127\.0\.0\.1|localhost):\d+$/);
  const {initializeTestEnvironment,assertFails}=await import('@firebase/rules-unit-testing');
  const {doc,getDoc,setDoc,deleteDoc,getDocs,collection,setLogLevel}=await import('firebase/firestore');
  setLogLevel('silent');
  const [hostname,port]=host.split(':');
  const rules=await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
  const env=await initializeTestEnvironment({projectId:'demo-zoo-rules',firestore:{host:hostname,port:Number(port),rules}});
  t.after(()=>env.cleanup());
  const paths=['players/owner','zoos/z1','zoos/z1/simulation/core-0','zoos/z1/enclosures/pen',
    'animals/a1','transactions/t1','imports/owner','market/listing','deletions/job','lineage/ancestor'];
  await env.withSecurityRulesDisabled(async context=>{
    const db=context.firestore();
    for(const path of paths)await setDoc(doc(db,path),{ownerUid:'owner'});
  });
  for(const context of [env.unauthenticatedContext(),env.authenticatedContext('owner'),env.authenticatedContext('other')]){
    const db=context.firestore();
    for(const path of paths){
      const ref=doc(db,path);
      await assertFails(getDoc(ref));
      await assertFails(setDoc(ref,{ownerUid:'other'}));
      await assertFails(deleteDoc(ref));
    }
    await assertFails(setDoc(doc(db,'imports/new'),{sha256:'fake'}));
    await assertFails(getDocs(collection(db,'animals')));
  }
});
