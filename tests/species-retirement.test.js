import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buy,buildEnclosure,loadGame,prepareSpeciesRetirement,migrateRetiredSpecies,
  species,enclosurePlans,genetics,growth,DAY,MONTH,stats,advance,resumeZoo,cashBalance} from '../game.js';
import {findSpecies} from '../species-catalog.js';
import {wildlife} from '../wildlife.js';
import {habitatLayouts,animations} from '../habitat-layouts.js';
import {imageVersions} from '../image-versions.js';
import {speciesUpdates} from '../species-data.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';
import {wikiResults} from '../wiki-page.js';
import {getZooLayout} from '../zoo-layout.js';
import {accountStore} from '../account-session.js';
import {createPlayerZoo,createCommandHandler} from '../server/engine.js';
import {LocalStore} from '../server/local-store.js';
import {validate} from '../server/actions.js';

function oldZoo(z=newGame(0)){
  z.cash=12000;z.tokens=100;
  assert.ok(buy(z,'wombat','m',0));
  const pen=buildEnclosure(z,z.animals[0].id);
  z.pens.push(
    {id:10,globalId:'pen_fox',kind:'fox',capacity:5,area:80,fence:'wood',climate:'forest'},
    {id:11,globalId:'pen_lion',kind:'lion',capacity:4,area:260,fence:'steel',climate:'savanna'},
    {id:12,globalId:'pen_empty_lion',kind:'lion',capacity:3,area:260,fence:'steel',climate:'savanna'});
  const founder=z.animals[0];
  const add=(id,kind,pen,bred,born,extra={})=>z.animals.push({...founder,id,globalId:'an_'+id,kind,pen,bred,born, ...extra});
  add(20,'fox',10,false,-1*DAY);
  add(21,'fox',null,false,-1*DAY);
  add(22,'lion',11,false,-3*DAY);
  add(23,'fox',null,true,0,{nursery:true,nurserySlot:0});
  add(24,'lion',11,true,-4*DAY,{seniorAge:14});
  add(25,'lion',null,true,-15*DAY,{seniorAge:14,pendingRelease:{pen:11,stage:'Senior'}});
  z.nurseryPlaces=2;
  z.research={unlocked:true,projects:{fox:{bonus:2,remaining:100},lion:{bonus:1},wombat:{bonus:1}}};
  z.breedingBook.fox={normal:{total:3}};z.breedingBook.lion={normal:{total:3}};
  z.shopPurchases.bySpecies.fox=2;z.shopPurchases.bySpecies.lion=1;
  z.zooPlacement={groups:[{id:'g1',name:'Alte Gruppe',items:[10,pen.id]}],order:['g1',11,12]};
  z.gate.records={10:{total:1},[pen.id]:{total:2}};
  z.gate.previousRecords={11:{total:3}};
  z.gate.animals={20:5,[founder.id]:9};
  z.taskBook={version:1,tutorial:{status:'completed',completed:['buy','build','settle','welfare','stand','breeding']},progress:{}};
  z.nextId=30;
  return z;
}
test('only the ten approved release species are in the market, wiki, art and action registries',()=>{
  const keys=['badger','bear','beaver','deer','ibex','koala','lynx','tiger','wolf','wombat'];
  for(const registry of [species,enclosurePlans,genetics,growth,wildlife,habitatLayouts,animations,imageVersions])
    assert.deepEqual(Object.keys(registry).sort(),keys);
  assert.deepEqual([...speciesUpdates.basis].sort(),keys);
  const z=newGame(0);z.tokens=100000;
  for(const kind of ['fox','lion','meerkat']){
    assert.equal(buy(z,kind,'m',0),false);
    assert.equal(holdingKind(holdingSpeciesRoute(kind)),null);
    assert.throws(()=>validate({requestId:'a',zooId:z.zooId,revision:0,action:'buy',args:{kind,sex:'m'}}));
  }
  assert.equal(z.tokens,100000);
  assert.deepEqual(findSpecies('').map(([k])=>k).sort(),keys);
  assert.equal(findSpecies('rotfuchs').length,0);
  assert.equal(findSpecies('löwe').length,0);
  assert.doesNotMatch(wikiResults({query:''}),/Rotfuchs|Löwe|data-wiki-kind="(?:fox|lion)"/);
});
test('existing purchases, offspring, empty pens, upgrades and paid art research refund once',()=>{
  const old=oldZoo(),snapshot=structuredClone(old);
  const {state,report}=prepareSpeciesRetirement(old);
  assert.deepEqual(report,{animals:6,purchased:3,offspring:3,pens:3,tokens:232,construction:46100,research:77500});
  assert.deepEqual(old,snapshot);
  assert.equal(state.animals.length,1);
  const restored=loadGame(old,0);
  assert.equal(restored.tokens,old.tokens+232);
  assert.equal(restored.cash,old.cash+123600);
  assert.equal(restored.ledger.support,old.ledger.support+123600);
  assert.deepEqual(restored.animals,[old.animals[0]]);
  assert.deepEqual(restored.pens,[old.pens[0]]);
  assert.equal(restored.nurseryPlaces,2);
  assert.deepEqual(restored.research,{unlocked:true});
  assert.deepEqual(restored.taskBook,old.taskBook);
  assert.equal(restored.nextId,30);
  assert.equal(restored.zooId,old.zooId);
  assert.deepEqual(restored.zooPlacement,{groups:[{id:'g1',name:'Alte Gruppe',items:[2]}],order:['g1']});
  assert.deepEqual(getZooLayout(restored),restored.zooPlacement);
  assert.deepEqual(restored.gate.records,{2:{total:2}});
  assert.deepEqual(restored.gate.previousRecords,{});
  assert.deepEqual(restored.gate.animals,{1:9});
  assert.deepEqual(Object.keys(restored.breedingBook),['wombat']);
  assert.deepEqual(Object.keys(restored.shopPurchases.bySpecies),['wombat']);
  assert.match(restored.log[0].message,/232 Tiermünzen und 123600 Zoogeld/);
  assert.equal(restored.diary[0].filter(x=>x.type==='refund').length,1);
  assert.deepEqual(loadGame(JSON.parse(JSON.stringify(restored)),0),restored);
  const original=structuredClone(restored);
  resumeZoo(restored,MONTH);
  assert.equal(restored.animals.length,1);
  assert.equal(restored.tokens,original.tokens);
  assert.ok(Number.isFinite(stats(restored).net));
});
test('legacy versions and untyped empty pens are migrated before obsolete rules are accessed',()=>{
  for(const version of [1,2,3]){
    const z=newGame(0);z.version=version;
    z.cash=2400;z.tokens=5;
    z.animals=[{id:1,kind:'fox',pen:2,sex:'m',born:-DAY,bred:false}];
    z.pens=[{id:2,kind:'fox',area:80,fence:'wood',capacity:3},
      {id:3,climate:'savanna',area:260,fence:'steel'}];
    delete z.gate;
    z.nextId=4;
    const migrated=loadGame(z,0);
    assert.deepEqual(migrated.animals,[]);
    assert.deepEqual(migrated.pens,[]);
    assert.equal(migrated.tokens,29);
    assert.equal(migrated.cash,23900);
    assert.equal(loadGame(migrated,0).cash,23900);
  }
});
test('refund settles outstanding Zoogeld first, existing retained animal and shared nursery survive',()=>{
  const z=oldZoo();z.cash=0;z.outstanding=1000;
  const before=cashBalance(z);
  const migrated=loadGame(z,0);
  assert.equal(cashBalance(migrated)-before,123600);
  assert.equal(migrated.outstanding,0);
  assert.equal(migrated.cash,122600);
  assert.equal(migrated.animals[0].globalId,z.animals[0].globalId);
});
test('installed PWA account storage keeps the migration and does not refund again on restart',()=>{
  const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  const store=accountStore(storage,{uid:'test-player',current:()=>true});
  const old=oldZoo();store.save(old);
  const first=loadGame(store.read(),0);store.save(first);
  const second=loadGame(store.read(),0);store.save(second);
  assert.deepEqual(first,second);
  assert.equal(second.tokens,old.tokens+232);
  assert.equal(second.cash,old.cash+123600);
});
test('server transaction migration and idempotent receipt preserve the same refunded balances',async t=>{
  const z=oldZoo(createPlayerZoo('uid',0));const db=new LocalStore();t.after(()=>db.close());
  db.seed(z);
  const handle=createCommandHandler(db,()=>0);
  const req={auth:{uid:'uid'},data:{requestId:'retire-once',zooId:z.zooId,revision:0,action:'resume',args:{}}};
  const response=await handle(req);
  assert.equal(response.report.tokenDelta,232);
  assert.equal(response.report.support,123600);
  assert.equal(response.report.net,123600);
  assert.equal(response.balance.cash,z.cash+123600);
  assert.equal(response.balance.tokens,z.tokens+232);
  assert.equal(db.load('uid').animals.length,1);
  assert.deepEqual(await handle(req),response);
  assert.deepEqual(db.load('uid').research,{unlocked:true});
  const again=await handle({...req,data:{...req.data,revision:1,requestId:'later'}});
  assert.equal(again.report.tokenDelta,0);
  assert.equal(again.report.support,0);
  assert.equal(again.balance.cash,response.balance.cash);
  assert.equal(again.balance.tokens,response.balance.tokens);
});
test('new zoo and all-active old zoo receive no retirement refund; empty zoo can restart with ibex',t=>{
  const z=newGame(0);
  assert.deepEqual(prepareSpeciesRetirement(z).report,{animals:0,purchased:0,offspring:0,pens:0,tokens:0,construction:0,research:0});
  assert.deepEqual(loadGame(z,0),z);
  assert.ok(buy(z,'ibex','m',0));
  const pen=buildEnclosure(z,z.animals[0].id);
  z.animals[0].born=-100*DAY;z.cash=0;z.tokens=0;
  t.mock.method(Math,'random',()=>0);
  advance(z,1000);
  assert.equal(z.animals.length,0);
  assert.ok(z.tokens>=48);
  assert.ok(z.cash>=3500);
});
