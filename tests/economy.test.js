import test from 'node:test';
import assert from 'node:assert/strict';
import { releaseTokens, releaseReward, returnAnimal, newGame, buy, buildEnclosure, advance, cashBalance, loadGame, MONTH, stats } from '../game.js';

test('sub-unit income survives uneven ticks and save/load', () => {
  const z = newGame(0);
  buy(z,'ibex','m',0);
  buildEnclosure(z,1);
  const initial = z.cash;
  const copy = structuredClone(z);
  const actual = resumeZoo(z,MONTH);
  advance(copy,7777);
  const restored = loadGame(JSON.parse(JSON.stringify(copy)));
  advance(restored,MONTH-7777);
  assert.equal(cashBalance(restored),cashBalance(z));
  assert.ok(Math.abs(cashBalance(z)-initial-actual.tickets-actual.donations+Object.values(actual.costs).reduce((a,b)=>a+b))<1e-8);
});

import { assign, buildStand, resumeZoo, visitorCounts, moveToHolding, upgradeEnclosure } from '../game.js';

function starter(kind) {
  const z = newGame(0);
  buy(z,kind,'m',0);
  const pen = buildEnclosure(z,1);
  pen.breedingPaused = true;
  buy(z,kind,'w',0);
  assign(z,3,pen.id);
  assert.equal(z.animals.filter(a=>a.pen === pen.id).length,2);
  if (kind === 'ibex') for (const animal of z.animals) {
    animal.genes.charisma = 25;
    animal.lengthMm = 1200;
  }
  return z;
}

for (const [kind,price] of Object.entries({ibex:3500})) {
  test(kind + ' starter pair, enclosure and first vending machine', () => {
    const z = starter(kind);
    assert.ok(buildStand(z,'drinks'));
    assert.equal(z.cash,8000-price-1000);
  });
}

test('847 individual tickets including families, identical online and offline', () => {
  const z = starter('ibex');
  assert.equal(stats(z).reputation,24);
  const copy = structuredClone(z);
  const report = resumeZoo(z,MONTH);
  assert.equal(report.entries,847);
  assert.equal(report.tickets,847);
  assert.deepEqual(z.gate.lastMonth,{entered:847,tickets:847});
  assert.equal(visitorCounts(z).entered,0);
  resumeZoo(copy,30000);
  assert.deepEqual(visitorCounts(copy),{entered:3,present:3,tickets:3});
  assert.deepEqual(copy.gate.groups.map(g=>g.size),[1,2]);
  const loaded = loadGame(JSON.parse(JSON.stringify(copy)));
  assert.equal(resumeZoo(loaded,30000).tickets,0);
  for(let t=60000;t<=MONTH;t+=30000) resumeZoo(loaded,t);
  assert.deepEqual(loaded.gate,z.gate);
  assert.equal(cashBalance(loaded),cashBalance(z));
});

test('only occupied pens affect price, and only new arrivals pay the new price', () => {
  const z = starter('ibex');
  advance(z,30000);
  z.tokens += 100;
  z.cash += 6000;
  buy(z,'wombat','m',0);
  const pen = buildEnclosure(z,4);
  assert.equal(stats(z).ticketPrice,1.25);
  advance(z,60000);
  assert.equal(z.gate.tickets,3+(z.gate.entered-3)*1.25);
  moveToHolding(z,4);
  assert.equal(stats(z).ticketPrice,1);
  assert.equal(stats(z).reputation,24);
  assert.ok(pen);
});

test('old saves keep expanded slots, ignore release appeal and have no idle costs', () => {
  const z = starter('ibex');
  upgradeEnclosure(z,2);
  delete z.gate;
  z.releaseReputation = 900;
  moveToHolding(z,1);
  moveToHolding(z,3);
  const restored = loadGame(z);
  assert.equal(restored.pens[0].capacity,4);
  assert.equal(stats(restored).reputation,0);
  assert.equal(stats(restored).net,0);
  assert.equal(resumeZoo(restored,MONTH).entries,0);
  const old = newGame(0);
  delete old.gate;
  old.cash = 2400;
  assert.equal(loadGame(old).cash,8000);
});

test('market prices, purchase refunds, and independent release payouts',()=>{
  for(const [kind,price,...payout] of [['ibex',24,5,10,2],['badger',32,6,12,2],['wombat',40,10,20,4],['bear',270,40,80,16]]){
    const z=newGame(0);
    z.tokens=price;
    assert.ok(buy(z,kind,'m',0));
    assert.equal(z.tokens,0);
    assert.equal(releaseReward(z,z.animals[0]).tokens,0);
    assert.ok(returnAnimal(z,1));
    assert.equal(z.tokens,price);
    assert.deepEqual(['Jungtier','Erwachsen','Senior'].map(stage=>releaseTokens(kind,stage)),payout);
  }
});
test('starter balance buys an ibex pair or a single wombat',()=>{
  const z=newGame(0);
  assert.ok(buy(z,'wombat','w',0));
  assert.equal(buy(z,'wombat','m',0),false);
  assert.equal(z.tokens,24);
});
