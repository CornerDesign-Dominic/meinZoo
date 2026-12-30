import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,buildEnclosure,buy,assign,advance,expandNursery,nurserySlots,moveToNursery,
  species,unlockResearch,breeding,releaseCost,MONTH} from '../game.js';

function setup(){
  const z=newGame(0);
  z.cash=500000;
  buy(z,'ibex','m',0);
  buildEnclosure(z,1);
  z.pens[0].breedingPaused=true;
  return z;
}
test('Fixed species chances, litters and release fees',()=>{
  for(const [kind,base,min,limit,price] of [
    ['ibex',27,1,1,200],['badger',14,1,2,300],['wombat',14,1,1,400],['bear',7,2,3,1400]]){
    const r=species[kind].reproduction;
    assert.deepEqual([r.base,...r.litter],[base,min,limit]);
    assert.deepEqual(['Jungtier','Erwachsen','Senior'].map(s=>releaseCost(kind,s)),[price/2,price,price/5]);
  }
});
test('Lab access survives reload, legacy projects never affect fertility',()=>{
  const z=setup();
  assert.ok(unlockResearch(z));
  assert.equal(unlockResearch(z),false);
  buy(z,'ibex','w',0);
  assign(z,3,2);
  z.pens[0].breedingPaused=false;
  z.research.projects={ibex:{bonus:10,remaining:1}};
  const loaded=loadGame(z,0);
  assert.deepEqual(loaded.research,{unlocked:true});
  assert.equal(breeding(loaded,loaded.pens[0]).rate,.27);
  advance(loaded,MONTH);
  assert.deepEqual(loaded.research,{unlocked:true});
});
test('ten individual slots, insufficient funds, holding age and existing slots',()=>{
  const z=setup(),a=z.animals[0];
  a.pen=null;a.born=0;
  advance(z,1000);
  assert.equal(a.born,z.time);
  assert.ok(!moveToNursery(z,a.id));
  z.cash=4999;
  assert.ok(!expandNursery(z));
  z.cash=500000;
  for(const price of [5000,5000,10000,15000,20000,30000,40000,50000,75000,100000]){
    const before=z.cash;
    assert.ok(expandNursery(z));
    assert.equal(z.cash,before-price);
  }
  assert.ok(!expandNursery(z));
  assert.ok(moveToNursery(z,a.id,4));
  advance(z,1000);
  assert.equal(z.time-a.born,1000);
  assert.equal(nurserySlots(loadGame(z)).length,10);
  delete z.nurseryPlaces;
  const old=loadGame(z);
  assert.equal(nurserySlots(old).length,5);
  assert.equal(nurserySlots(old)[4].id,a.id);
});
test('existing pregnancies retain due date, parent and saved litter range',t=>{
  const z=setup();
  buy(z,'ibex','w',0);assign(z,3,2);
  z.animals[1].pregnancy={father:structuredClone(z.animals[0]),due:2000,litter:[4,4]};
  delete z.nurseryPlaces;
  const restored=loadGame(z);
  t.mock.method(Math,'random',()=>0);
  advance(restored,1999);
  assert.equal(restored.animals.length,2);
  advance(restored,1);
  assert.equal(restored.animals.length,6);
  assert.ok(restored.animals[2].ancestors.includes(1));
});
