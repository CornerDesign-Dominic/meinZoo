import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,buy,buildEnclosure,assign,advance,releaseDefaults,release,moveToHolding,
  pendingReleases,retryRelease,cancelRelease,configureRelease,shouldReleaseBaby,DAY,seniorAgeFraction,
  cashBalance,resumeZoo,sum,expandNursery,moveToNursery} from '../game.js';

function setup(){
  const z=newGame(0);
  z.tokens=500;
  buy(z,'meerkat','m',0);
  const p=buildEnclosure(z,1);
  p.breedingPaused=true;
  buy(z,'meerkat','w',0);
  assign(z,3,p.id);
  return z;
}
function expectLitter(z,a,due=0){
  a.pregnancy={due,father:structuredClone(z.animals[0]),litter:[4,4]};
}
const all={...releaseDefaults,newborn:true,normal:100};
function twins(){
  const z=setup();
  buy(z,'meerkat','w',0);
  assert.ok(assign(z,4,2));
  expectLitter(z,z.animals[1]);
  expectLitter(z,z.animals[2]);
  configureRelease(z,2,all,1000);
  z.cash=1200;
  advance(z,0);
  return z;
}
test('automation off by default, both gene cutoffs inclusive, albino override',()=>{
  const z=setup();
  expectLitter(z,z.animals[1]);
  advance(z,0);
  assert.equal(z.animals.length,6);
  assert.equal(pendingReleases(z).length,0);
  const rule={...all,normal:60,albino:80,keepAlbinos:false};
  for(const [albino,genes,expected] of [[false,59,true],[false,60,false],[true,79,true],[true,80,false]]){
    assert.equal(shouldReleaseBaby({albino,genes},rule),expected);
  }
  assert.ok(!shouldReleaseBaby({genes:0,albino:true},all));
  assert.ok(!configureRelease(z,2,{...rule,normal:101},0));
  assert.ok(!configureRelease(z,2,rule,-1));
});
test('8 newborns × 50, 1200 cash, 1000 reserve, exactly four paid and four pending',()=>{
  const z=twins();
  assert.equal(z.cash,1000);
  assert.equal(z.animals.length,7);
  const pending=pendingReleases(z);
  assert.equal(pending.length,4);
  assert.ok(pending.every(a=>a.pen===null));
  const saved=loadGame(JSON.parse(JSON.stringify(z)));
  const id=pending[0].id;
  assert.ok(!retryRelease(saved,id));
  saved.cash=1050;
  assert.ok(retryRelease(saved,id));
  assert.ok(!retryRelease(saved,id));
  assert.equal(saved.cash,1000);
  assert.equal(pendingReleases(saved).length,3);
  assert.ok(cancelRelease(saved,pending[1].id));
  saved.cash=2000;
  assert.ok(!retryRelease(saved,pending[1].id));
  assert.equal(saved.cash,2000);
});
test('recheck genes, location, new price and reserve before retry',()=>{
  const z=twins();
  const [a,b,c,d]=pendingReleases(z);
  z.cash=6000;
  a.genes=100;
  assert.ok(!retryRelease(z,a.id));
  assert.ok(expandNursery(z));
  assert.ok(moveToNursery(z,b.id));
  assert.ok(!retryRelease(z,b.id));
  c.genes=30;
  configureRelease(z,2,{...all,normal:30},1000);
  assert.ok(!retryRelease(z,c.id));
  assert.equal(z.cash,1000);
  assert.ok(!retryRelease(z,d.id));
  const other=twins(),waiting=pendingReleases(other)[0];
  waiting.kind='fox';
  other.cash=2000;
  assert.ok(!retryRelease(other,waiting.id));
  assert.equal(other.cash,2000);
});
test('birth is settled before placement, other young retain free slots, offline ledger reconciles',t=>{
  const z=setup();
  configureRelease(z,2,all,0);
  expectLitter(z,z.animals[1],1000);
  const before=cashBalance(z);
  const report=resumeZoo(z,2000);
  assert.equal(report.expenses,200);
  assert.equal(z.animals.length,2);
  assert.ok(Math.abs(report.net+report.expenses+sum(report.costs)-report.tickets)<1e-8);
  assert.equal(cashBalance(z),before+report.net);
  assert.equal(resumeZoo(loadGame(z),2000).expenses,0);
  t.mock.method(Math,'random',()=>0);
  z.animals[0].albino=true;
  expectLitter(z,z.animals[1],z.time);
  advance(z,0);
  assert.equal(z.animals.filter(a=>a.albino&&a.bred).length,4);
  assert.equal(z.animals.filter(a=>a.pen===2).length,3);
});
function ageSoon(z){
  const a=z.animals[0];
  a.born=1000-a.span*DAY*seniorAgeFraction;
  configureRelease(z,2,{...releaseDefaults,seniors:true},1000);
}
test('senior waits for unrelated replacement and funds, cancellation survives later ticks',()=>{
  const z=setup();
  ageSoon(z);
  buy(z,'meerkat','m',0);
  z.animals.at(-1).parents=[3];
  advance(z,2000);
  assert.equal(pendingReleases(z)[0].pen,2);
  assert.ok(!retryRelease(z,1));
  buy(z,'meerkat','m',0);
  const next=z.animals.at(-1);
  z.cash=1019;
  assert.ok(!retryRelease(z,1));
  assert.equal(z.animals[0].pen,2);
  z.cash=1020;
  assert.ok(retryRelease(z,1));
  assert.equal(z.cash,1000);
  assert.equal(next.pen,2);
  assert.ok(!retryRelease(z,1));
  const other=setup();
  ageSoon(other);
  advance(other,2000);
  assert.ok(cancelRelease(other,1));
  advance(other,60000);
  assert.equal(pendingReleases(other).length,0);
});
test('manual release refills when enabled, moving out cancels pending action',()=>{
  const z=setup();
  z.pens[0].refillBreeders=true;
  buy(z,'meerkat','m',0);
  const next=z.animals.at(-1);
  assert.ok(release(z,1));
  assert.equal(next.pen,2);
  const other=setup();
  ageSoon(other);
  advance(other,2000);
  moveToHolding(other,1);
  assert.ok(!retryRelease(other,1));
});
test('senior release can run without replacement, pending pregnancy stays protected',()=>{
  const z=setup();
  const mother=z.animals[1];
  mother.born=1000-mother.span*DAY*seniorAgeFraction;
  expectLitter(z,mother,5000);
  configureRelease(z,2,{...releaseDefaults,seniors:true,requireSuccessor:false},1000);
  advance(z,2000);
  assert.equal(pendingReleases(z)[0].id,mother.id);
  assert.ok(!retryRelease(z,mother.id));
  advance(z,4000);
  assert.equal(z.animals.filter(a=>a.bred).length,4);
  assert.ok(retryRelease(z,mother.id));
  assert.equal(z.animals.length,5);
});
test('disabling the rule clears the queue without a charge',()=>{
  const z=twins(),[baby]=pendingReleases(z);
  configureRelease(z,2,releaseDefaults,0);
  assert.equal(pendingReleases(z).length,0);
  assert.ok(!retryRelease(z,baby.id));
  assert.equal(z.cash,1000);
});
