import test from 'node:test';
import assert from 'node:assert/strict';
import {closeFamily,newGame,loadGame,buy,buildEnclosure,assign,advance,returnAnimal,configureRelease,releaseDefaults,stats,MONTH} from '../game.js';
import {initialDocuments,paths,animalDetail,collectArchives,enclosureDocument} from '../server/firestore-model.js';

function family(){
  const z=newGame(0);
  buy(z,'fox','m',0);
  const p=buildEnclosure(z,1);
  buy(z,'fox','w',0);
  assign(z,3,p.id);
  return z;
}
test('local handles remain usable, global IDs survive reload and differ between zoos',()=>{
  const z=family(),other=family();
  const ids=x=>[x.zooId,...x.animals.map(a=>a.globalId),x.pens[0].globalId];
  assert.equal(new Set([...ids(z),...ids(other)]).size,8);
  assert.deepEqual(ids(loadGame(JSON.parse(JSON.stringify(z)))),ids(z));
  delete z.zooId;
  for(const a of z.animals)delete a.globalId;
  delete z.pens[0].globalId;
  const migrated=loadGame(z);
  assert.ok(ids(migrated).every(Boolean));
  assert.deepEqual(ids(loadGame(structuredClone(migrated))),ids(migrated));
});
test('father identity survives departure, migration and birth, archive observes immediate release',t=>{
  const z=family();
  t.mock.method(Math,'random',()=>0);
  const [father,mother]=z.animals;
  advance(z,MONTH);
  assert.equal(mother.pregnancy.father.globalId,father.globalId);
  returnAnimal(z,father.id);
  const loaded=loadGame(structuredClone(z)),archived=new Map();
  const stop=collectArchives(loaded,(path,value)=>archived.set(path,value));
  configureRelease(loaded,2,{...releaseDefaults,newborn:true,normal:100},0);
  advance(loaded,mother.pregnancy.due-loaded.time);
  stop();
  assert.equal(archived.size,2);
  for(const [path,a] of archived){
    assert.equal(path,paths.animal(a.id));
    assert.deepEqual(a.parentIds,[mother.globalId,father.globalId]);
    assert.equal(a.status,'released');
    assert.equal(a.generation,2);
    assert.equal(a.breederZooId,z.zooId);
    assert.equal(a.ownerZooId,null);
  }
});
test('projection excludes concealed traits and private parent snapshots',()=>{
  const z=family(),[a,b]=z.animals;
  a.bred=true;a.carrier=true;a.traitKnown=false;
  b.pregnancy={due:1000,father:structuredClone(a)};
  const docs=initialDocuments(z,'user_1');
  const summary=docs.get(paths.enclosures(z.zooId,z.pens[0].globalId));
  assert.equal(summary.appeal,stats(z).reputation);
  assert.equal(summary.pregnant,1);
  assert.equal(summary.nextEvent,1000);
  assert.deepEqual([summary.males,summary.females,summary.young],[1,1,0]);
  assert.equal(docs.get(paths.animal(a.globalId)).privateState.carrier,true);
  assert.equal(animalDetail(a).trait,'unknown');
  assert.doesNotMatch(JSON.stringify([animalDetail(b),animalDetail(a),summary]),/carrier|traitKnown|father|privateState/);
  assert.throws(()=>initialDocuments(z,'a/b'));
  b.globalId=a.globalId;
  assert.throws(()=>initialDocuments(z,'user_1'),/Duplicate/);
});
test('enclosure projection only inspects the supplied group',()=>{
  const z=family(),group=z.animals;
  Object.defineProperty(z,'animals',{get(){throw Error('full scan');}});
  assert.equal(enclosureDocument(z,z.pens[0],group).members.length,2);
});

test('global pedigree excludes family after local handles change',()=>{
  const a={globalId:'one',id:1,parentIds:['m','f']};
  assert.ok(closeFamily(a,{globalId:'m',id:99}));
  assert.ok(closeFamily(a,{globalId:'two',id:98,parentIds:['other','f']}));
  assert.ok(!closeFamily(a,{globalId:'three',id:97,parentIds:['x','y']}));
});
