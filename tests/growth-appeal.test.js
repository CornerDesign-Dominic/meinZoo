import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, buy, buildEnclosure, assign, advance, adulthoodTime, animalBodyLength,
  loadGame, animalAppeal, sizeBonus, charismaBonus, rollLengthMm, species, stats, growth,
  breedingBookPage, moveToNursery, expandNursery, moveToHolding, returnAnimal, DAY } from '../game.js';

function lion(lengthMm, charisma=25, albino=false) {
  return {kind:'lion',lengthMm,albino,genes:{longevity:50,fertility:50,size:100,charisma}};
}

test('charisma and measured length add before the albino multiplier',()=>{
  assert.equal(animalAppeal(lion(1900)),38);
  assert.equal(animalAppeal(lion(undefined,100)),43.7);
  assert.equal(animalAppeal(lion(1500,0)),34.2);
  assert.equal(animalAppeal(lion(2600,100)),49.4);
  assert.equal(animalAppeal(lion(2500,100,true)),74.1);
  assert.equal(charismaBonus(lion(1900,26)),.2);
  assert.equal(sizeBonus(lion(2100)),2.5);
  assert.equal(sizeBonus(lion(2300)),5);
  assert.equal(sizeBonus(lion(2400)),10);
  assert.equal(sizeBonus(lion(2486)),14.3);
  assert.equal(sizeBonus(lion(3000)),15);
  const animal=lion(2486,70,true);
  const score=animalAppeal(animal);
  Object.assign(animal.genes,{size:0,longevity:0,fertility:0});
  assert.equal(animalAppeal(animal),score);
});

test('rare lengths stay possible above the bonus cap and vary by one millimetre',()=>{
  for(const mm of [2300,2320,2486,2487,2600,2700]){
    const draws=[.99,0,1-2**(-(mm/10-230)/2)];
    assert.equal(rollLengthMm(lion(),()=>draws.shift()),mm);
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
  buy(z,'fox','m',0);
  const pen=buildEnclosure(z,1);
  buy(z,'fox','w',0);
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
  buy(z,'lion','m',0);
  assert.ok(z.animals[0].lengthMm>0);
  delete z.animals[0].lengthMm;
  z.animals[0].genes.size=50;
  const copy=loadGame(structuredClone(z));
  assert.equal(copy.animals[0].lengthMm,1950);
  assert.ok(returnAnimal(copy,1));
  assert.equal(breedingBookPage(copy,'lion').normal.length,195);
  const [familyZoo,baby]=family();
  familyZoo.animals=[baby];
  assert.equal(breedingBookPage(familyZoo,'fox').normal.length,0);
});

test('only housed animals contribute to visitors and donation weights',()=>{
  const z=newGame(0);
  z.animals=[{...lion(2500,100,true),id:1,pen:1,sex:'m',born:-4*DAY},
    {...lion(1900),id:2,pen:1,sex:'w',born:-4*DAY}];
  const result=stats(z);
  assert.equal(result.reputation,112.1);
  assert.equal(result.guests,Math.round(720+26*Math.sqrt(112.1)));
  assert.ok(result.donationsByAnimal[1]>result.donationsByAnimal[2]);
  z.animals[0].pen=null;
  assert.equal(stats(z).reputation,species.lion.appeal);
});
