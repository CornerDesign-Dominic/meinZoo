import { habitatLayouts } from '../habitat-layouts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buy, buildEnclosure, assign, canAssign, advance, MONTH, DAY,
  enclosureCapacity, enclosureUpgradePrice, enclosurePlans, upgradeEnclosure, breeding, setBreedingAutomation, stats, species, lifeStage, adultCount, residents, moveToHolding } from '../game.js';

function setup(sexes, kind = 'ibex') {
  const z = newGame(0);
  z.tokens = Math.max(1000, sexes.length * species[kind].price);
  z.cash = 100000;
  let p;
  for (const sex of sexes) {
    assert.ok(buy(z,kind,sex,0));
    const a = z.animals.at(-1);
    if (!p) p = buildEnclosure(z,a.id);
    else {
      if (residents(z,p.id).length === p.capacity) assert.ok(upgradeEnclosure(z,p.id));
      assert.ok(assign(z,a.id,p.id));
    }
  }
  return [z,p];
}

test('each species accepts a pair and enforces both independent adult caps, including seniors', () => {
  for (const [kind, info] of Object.entries(species)) {
    const [z,p] = setup('mw',kind);
    assert.ok(breeding(z,p).rate);
    p.capacity = 9;
    for (const sex of ['m','w']) {
      const first = z.animals.find(a=>a.sex===sex);
      first.born = -first.seniorAge * DAY - 1;
      assert.equal(lifeStage(z,first),'Senior');
      const a = {...first,id:z.nextId++,pen:null,born:-6*DAY};
      z.animals.push(a);
      while (adultCount(z,p,sex) < info.adultGroup[sex][1]) {
        assert.ok(canAssign(z,a,p));
        z.animals.push({...a,id:z.nextId++,pen:p.id});
      }
      assert.equal(canAssign(z,a,p),false);
      a.born = 0;
      assert.ok(canAssign(z,a,p));
    }
  }
});

// Exercise the general matching algorithm with a hypothetical two-male group.
function allowTwoMalesForPairingTest(t) {
  const limits = species.ibex.adultGroup.m;
  const previous = limits[1];
  t.after(() => { limits[1] = previous; });
  limits[1] = 2;
}

test('one female gets one failed attempt per interval, even across reload and staggered arrivals', t => {
  allowTwoMalesForPairingTest(t);
  let [z] = setup('mmw');
  for (const a of z.animals) a.genes.fertility=50;
  t.mock.method(Math,'random',()=>.99);
  z.animals[1].nextAttempt += MONTH/2;
  advance(z,MONTH);
  assert.equal(z.animals[2].retryAt,2*MONTH);
  z=loadGame(structuredClone(z));
  Math.random.mock.mockImplementation(()=>0);
  advance(z,MONTH/2);
  assert.ok(!z.animals[2].pregnancy);
  advance(z,MONTH/2);
  assert.ok(z.animals[2].pregnancy);
});

test('two compatible pairs get two attempts even when one pairing would be siblings', t => {
  allowTwoMalesForPairingTest(t);
  const [z] = setup('mmww');
  for (const a of z.animals) a.genes.fertility=50;
  z.animals[1].parents = z.animals[3].parents = [99,100];
  t.mock.method(Math,'random',()=>0);
  advance(z,MONTH);
  assert.equal(z.animals.filter(a=>a.pregnancy).length,2);
  assert.equal(z.animals[2].pregnancy.father.id,z.animals[1].id);
});

test('overflow moves to holding at birth and on maturity while parents stay', t => {
  const [z,p] = setup('mw');
  z.animals[0].genes.fertility=50;
  const litter=species.ibex.reproduction.litter;
  species.ibex.reproduction.litter=[2,2];
  t.after(()=>{species.ibex.reproduction.litter=litter});
  t.mock.method(Math,'random',()=>0);
  advance(z,MONTH+species.ibex.reproduction.gestation+60000);
  assert.equal(residents(z,p.id).length,3);
  assert.equal(z.animals.filter(a=>a.pen===null).length,1);
  const a=z.animals.find(a=>a.bred && a.pen===p.id);
  a.sex='m';
  a.born=z.time-species.ibex.adult.m*DAY+1000;
  advance(z,60000);
  assert.equal(a.pen,null);
  assert.equal(adultCount(z,p,'m'),1);
  assert.equal(lifeStage(z,a),'Erwachsen');
});

test('legacy migration preserves animals, balances and removes obsolete fields', () => {
  const [z,p]=setup('mww');
  z.animals.push({...z.animals[0],id:z.nextId++});
  z.animals[0].enteredAt=0;
  p.condition=42;
  const migrated=loadGame(structuredClone(z));
  assert.equal(migrated.animals.length,4);
  assert.equal(migrated.animals.at(-1).pen,null);
  assert.equal(migrated.cash,z.cash);
  assert.equal(migrated.tokens,z.tokens);
  assert.ok(!('condition' in migrated.pens[0]));
  assert.ok(!('enteredAt' in migrated.animals[0]));
  assert.deepEqual(loadGame(structuredClone(migrated)),migrated);
});

test('donations follow appeal and exclude animals in storage', () => {
  const [z]=setup('mw');
  const [a,b]=z.animals;
  a.genes.charisma=90;
  b.genes.charisma=25;
  a.lengthMm=b.lengthMm=675;
  const amounts=stats(z).donationsByAnimal;
  assert.ok(amounts[a.id]>amounts[b.id]);
  moveToHolding(z,a.id);
  assert.equal(stats(z).donationsByAnimal[a.id],undefined);
});

test('pause blocks new attempts across reload, including offline time, without cancelling pregnancies', t => {
  let [z,p] = setup('mw');
  t.mock.method(Math,'random',()=>0);
  assert.ok(setBreedingAutomation(p,'breedingPaused'));
  z=loadGame(structuredClone(z));
  p=z.pens[0];
  assert.equal(breeding(z,p).rate,0);
  advance(z,3*MONTH);
  assert.equal(z.animals.length,2);
  assert.ok(!z.animals[1].pregnancy);
  setBreedingAutomation(p,'breedingPaused');
  advance(z,MONTH);
  assert.ok(z.animals[1].pregnancy);
  setBreedingAutomation(p,'breedingPaused');
  advance(z,species.ibex.reproduction.gestation+60000);
  assert.equal(z.animals.length,3);
  assert.equal(residents(z,p.id).length,p.capacity);
  assert.equal(z.animals.filter(a=>a.pen===null).length,0);
});

test('legacy overflow setting never acts as a pause, even at capacity', () => {
  for (const oldValue of [true,false]) {
    const [z,p]=setup('mww');
    p.storeYoung=oldValue;
    const saved=loadGame(structuredClone(z));
    assert.ok(breeding(saved,saved.pens[0]).rate);
    assert.ok(!('storeYoung' in saved.pens[0]));
  }
});

test('all enclosure upgrades use increasing prices and have matching resident positions', () => {
  for (const [kind,max] of Object.entries({ibex:5,wombat:5,bear:6})) {
    const [z,p]=setup('mw',kind);
    const plan=enclosurePlans[kind];
    assert.equal(p.capacity,3);
    assert.equal(plan.max,max);
    const layout=habitatLayouts[kind];
    assert.equal(new Set(layout.placeOrder).size,max);
    for (const key of layout.placeOrder) assert.ok(layout.nodes[layout.places[key].access]);
    for (let n=3;n<max;n++) {
      const price=enclosureUpgradePrice(z,p);
      assert.equal(price,Math.round(plan.basePrice*(25+(n-3)*10)/100));
      z.cash=price-1;
      assert.equal(upgradeEnclosure(z,p.id),false);
      z.cash=price;
      assert.ok(upgradeEnclosure(z,p.id));
      assert.equal(z.cash,0);
      assert.equal(p.capacity,n+1);
      assert.equal(loadGame(structuredClone(z)).pens[0].capacity,n+1);
    }
    z.cash=100000;
    assert.equal(enclosureUpgradePrice(z,p),null);
    assert.equal(upgradeEnclosure(z,p.id),false);
  }
  assert.equal(enclosureCapacity({...species.ibex,reproduction:{litter:[1,20]}}).max,13);
});

test('retired species cannot be bought or contribute to a running zoo',()=>{
  const [z,p]=setup('mw');
  assert.equal(buy(z,'meerkat','m',0),false);
  assert.ok(!species.meerkat && !enclosurePlans.meerkat);
  const before=stats(z).reputation;
  z.pens.push({...p,id:100,kind:'meerkat'});
  z.animals.push({...z.animals[0],id:101,kind:'meerkat',pen:100});
  z.research.projects={meerkat:{remaining:100}};
  const loaded=loadGame(z);
  assert.equal(loaded.pens.length,1);
  assert.equal(loaded.animals.length,2);
  assert.equal(loaded.research.projects,undefined);
  assert.equal(stats(loaded).reputation,before);
});
