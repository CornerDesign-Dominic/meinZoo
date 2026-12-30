import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, buy, buildEnclosure, assign, advance, adulthoodTime, animalBodyLength,
  loadGame, animalAppeal, sizeBonus, charismaBonus, rollLengthMm, species, stats, growth,
  breedingBookPage, moveToNursery, expandNursery, moveToHolding, returnAnimal, DAY } from '../game.js';

function ibex(lengthMm, charisma=25, albino=false) {
  return {kind:'ibex',lengthMm,albino,genes:{longevity:50,fertility:50,size:100,charisma}};
}

test('charisma and measured length add before the albino multiplier',()=>{
  assert.equal(animalAppeal(ibex(1200)),12);
  assert.equal(animalAppeal(ibex(undefined,100)),13.8);
  assert.equal(animalAppeal(ibex(900,0)),10.8);
  assert.equal(animalAppeal(ibex(1700,100)),15.6);
  assert.equal(animalAppeal(ibex(1650,100,true)),23.4);
  assert.equal(charismaBonus(ibex(1200,26)),.2);
  assert.equal(sizeBonus(ibex(1350)),2.5);
  assert.equal(sizeBonus(ibex(1500)),5);
  assert.equal(sizeBonus(ibex(1575)),10);
  assert.equal(sizeBonus(ibex(1635)),14);
  assert.equal(sizeBonus(ibex(1800)),15);
  const animal=ibex(1635,70,true);
  const score=animalAppeal(animal);
  Object.assign(animal.genes,{size:0,longevity:0,fertility:0});
  assert.equal(animalAppeal(animal),score);
});

test('rare lengths stay possible above the bonus cap and vary by one millimetre',()=>{
  for(const mm of [1500,1520,1635,1636,1700,1800]){
    const draws=[.99,0,1-2**(-(mm/10-150)/1.5)];
    assert.equal(rollLengthMm(ibex(),()=>draws.shift()),mm);
  }
  for(const [kind,{means,tail,half}] of Object.entries(growth)){
    assert.equal(rollLengthMm({kind,genes:0},()=>0),means[0]*10);
    assert.equal(rollLengthMm({kind,genes:100},()=>0),means[1]*10);
    assert.equal(sizeBonus({kind,lengthMm:(means[0]+means[1])*5}),0);
    assert.equal(sizeBonus({kind,lengthMm:tail*10}),5);
    assert.equal(sizeBonus({kind,lengthMm:(tail+10*half)*10}),15);
  }
});

function family(){
  const z=newGame(0);
  z.cash=500000;
  buy(z,'ibex','m',0);
  const pen=buildEnclosure(z,1);
  buy(z,'ibex','w',0);
  assign(z,3,pen.id);
  z.animals[1].pregnancy={due:0,litter:[1,1],father:structuredClone(z.animals[0])};
  advance(z,0);
  const baby=z.animals.at(-1);
  baby.sex='w'; // The father already occupies the only adult male slot.
  assert.equal(baby.lengthMm,undefined);
  assert.equal(animalBodyLength(z,baby),null);
  assert.equal(sizeBonus(baby),0);
  baby.born=1000-adulthoodTime(baby);
  return [z,baby];
}

test('growth is finalized once on maturity, even with automatic transfer or nursery',()=>{
  for(const route of ['pen','transfer','nursery']){
    const [z,baby]=family();
    if(route==='transfer')z.pens[0].storeMatured=true;
    if(route==='nursery'){
      moveToHolding(z,baby.id);
      advance(z,2000);
      assert.equal(baby.lengthMm,undefined);
      assert.ok(expandNursery(z));
      assert.ok(moveToNursery(z,baby.id));
    }
    advance(z,999);
    assert.equal(baby.lengthMm,undefined);
    advance(z,2);
    const mm=baby.lengthMm;
    assert.ok(Number.isInteger(mm)&&mm>0);
    assert.equal(baby.pen===null,route!=='pen');
    const copy=loadGame(JSON.parse(JSON.stringify(z)));
    advance(copy,100000);
    assert.equal(copy.animals.at(-1).lengthMm,mm);
    assert.equal(animalBodyLength(copy,copy.animals.at(-1)),mm/10);
  }
});

test('old adults retain the original length, growth records survive departure',()=>{
  const z=newGame(0);
  z.tokens=500;
  buy(z,'ibex','m',0);
  assert.ok(z.animals[0].lengthMm>0);
  delete z.animals[0].lengthMm;
  z.animals[0].genes.size=50;
  const copy=loadGame(structuredClone(z));
  assert.equal(copy.animals[0].lengthMm,1225);
  assert.ok(returnAnimal(copy,1));
  assert.equal(breedingBookPage(copy,'ibex').normal.length,122.5);
  const [familyZoo,baby]=family();
  familyZoo.animals=[baby];
  assert.equal(breedingBookPage(familyZoo,'ibex').normal.length,0);
});

test('only housed animals contribute to visitors and donation weights',()=>{
  const z=newGame(0);
  z.animals=[{...ibex(1650,100,true),id:1,pen:1,sex:'m',born:-4*DAY},
    {...ibex(1200),id:2,pen:1,sex:'w',born:-4*DAY}];
  const result=stats(z);
  assert.equal(result.reputation,35.4);
  assert.equal(result.guests,Math.round(720+26*Math.sqrt(35.4)));
  assert.ok(result.donationsByAnimal[1]>result.donationsByAnimal[2]);
  z.animals[0].pen=null;
  assert.equal(stats(z).reputation,species.ibex.appeal);
});
