import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,buildEnclosure,buy,assign,advance,expandNursery,nurserySlots,moveToNursery,
  species,unlockResearch,breedingUpgrade,breedingResearch,startBreedingResearch,releaseCost,HOUR} from '../game.js';

function setup(){
  const z=newGame(0);
  z.cash=500000;
  buy(z,'fox','m',0);
  buildEnclosure(z,1);
  z.pens[0].breedingPaused=true;
  return z;
}
test('species-specific breeding, release prices and first project',()=>{
  const z=setup();
  for(const [kind,base,max,min,limit,price,first,hours] of [
    ['fox',10,20,2,4,200,10000,12],['meerkat',10,30,2,4,100,5000,6],
    ['wombat',20,35,1,1,400,15000,16],['lion',5,15,1,4,1000,40000,36],['bear',10,25,1,3,1400,60000,30]]){
    const r=species[kind].reproduction;
    assert.deepEqual([r.base,r.base+r.maxBonus,...r.litter],[base,max,min,limit]);
    assert.deepEqual(['Jungtier','Erwachsen','Senior'].map(s=>releaseCost(kind,s)),[price/2,price,price/5]);
    assert.equal(breedingResearch(z,kind).cost,first);
    assert.equal(breedingResearch(z,kind).duration,hours*HOUR);
  }
});
test('research price increases linearly, existing progress survives reload',()=>{
  let z=setup();
  assert.ok(unlockResearch(z));
  assert.equal(z.cash,396500);
  assert.ok(startBreedingResearch(z,z.pens[0]));
  assert.equal(z.cash,386500);
  advance(z,HOUR);
  z=loadGame(JSON.parse(JSON.stringify(z)));
  assert.equal(breedingResearch(z,'fox').remaining,11*HOUR);
  advance(z,11*HOUR);
  assert.equal(breedingUpgrade(z,'fox').chance,11);
  assert.equal(breedingResearch(z,'fox').cost,12500);
  z.research.projects.fox.bonus=10;
  assert.ok(!startBreedingResearch(z,z.pens[0]));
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
test('existing pregnancies retain due date, parent and original litter range',t=>{
  const z=setup();
  buy(z,'fox','w',0);assign(z,3,2);
  z.animals[1].pregnancy={father:structuredClone(z.animals[0]),due:2000};
  delete z.nurseryPlaces;
  const restored=loadGame(z);
  t.mock.method(Math,'random',()=>0);
  advance(restored,1999);
  assert.equal(restored.animals.length,2);
  advance(restored,1);
  assert.equal(restored.animals.length,6);
  assert.ok(restored.animals[2].ancestors.includes(1));
});
