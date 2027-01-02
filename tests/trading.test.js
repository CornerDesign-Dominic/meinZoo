import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,loadGame,buildStand,upgradeStand,offer,stats,buy,buildEnclosure,assign,
  cashBalance,resumeZoo,collectReturnReport,MONTH,concessions,sum,moveToHolding} from '../game.js';
import {processOrder,trade,runningCosts,enclosureStaff} from '../trading.js';

function setup(){
  const z=newGame(0);
  z.cash=100000;
  buy(z,'ibex','m',0);
  buildEnclosure(z,1);
  buy(z,'ibex','w',0);
  assign(z,3,2);
  z.pens[0].breedingPaused=true;
  for(const kind in concessions)assert.ok(buildStand(z,kind));
  return z;
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' vs '+b);

test('one store per type, thresholds, funds and maximum level',()=>{
  const z=setup(),s=z.stands[0];
  assert.ok(!buildStand(z,'drinks'));
  assert.ok(!upgradeStand(z,s.id));
  const animal=z.animals[0];
  for(let i=0;i<200;i++)z.animals.push({...animal,id:i+100});
  z.cash=0;
  assert.ok(!upgradeStand(z,s.id));
  z.cash=100000;
  for(const level of [2,3]){
    const before=z.cash;
    assert.ok(upgradeStand(z,s.id));
    assert.equal(before-z.cash,offer(s.kind,level).cost);
  }
  assert.ok(!upgradeStand(z,s.id));
  assert.equal(s.level,3);
});

test('legacy duplicates refund only once and preserve designs and first ID',()=>{
  for(const modern of [false,true]){
    const z=newGame();
    if(!modern) delete z.gate;
    z.stands=[{id:2,kind:'drinks',design:'coffee'},{id:4,kind:'drinks',design:'lemonade'}];
    const upgraded=loadGame(z);
    assert.equal(upgraded.cash,8000+(modern?1000:450));
    assert.equal(upgraded.stands.length,1);
    assert.equal(upgraded.stands[0].id,2);
    assert.equal(upgraded.stands[0].design,'coffee');
    assert.deepEqual(upgraded.stands[0].archivedDesigns,['lemonade']);
    assert.equal(loadGame(upgraded).cash,upgraded.cash);
  }
});

test('Family checkout is atomic, full lines reject exactly once',()=>{
  const s=setup().stands[0], a={id:1,size:3,wants:{drinks:2},until:0};
  processOrder(s,a,0,0);
  const b={id:2,size:1,wants:{drinks:1},until:0};
  processOrder(s,b,0,0);
  processOrder(s,b,0,0);
  assert.equal(s.lost,1);
  assert.equal(s.declined,1);
  const run=t=>trade({stands:[s],gate:{groups:[]}},null,t);
  assert.equal(run(a.until-1).sales.drinks,0);
  const result=run(a.until);
  assert.equal(result.sales.drinks,4);
  assert.equal(result.costs.goods,2);
  assert.equal(run(a.until+1).sales.drinks,0);
});

test('adult and juvenile operating rates, thresholds and idle pens',()=>{
  const z=setup();
  assert.equal(stats(z).feed,12);
  z.animals[0].born=0;
  assert.equal(stats(z).feed,9);
  assert.deepEqual(runningCosts(2,3,1300,11,25,100),
    {feed:11,personnel:371,medical:15,maintenance:24,cleaning:455,facilities:260});
  moveToHolding(z,1);moveToHolding(z,3);
  assert.equal(sum(stats(z).costs),0);
});

test('online, offline and repeated reload agree on receipts, queues, expenses and balance',()=>{
  const z=setup();
  for(const s of z.stands)Object.assign(s,{level:2,places:2,menu:concessions[s.kind].products.map(p=>p.id)});
  z.stands[0].prices={lemon:0.9,orange:0.8};
  const copy=structuredClone(z),before=cashBalance(z);
  const report=resumeZoo(z,MONTH);
  let live=copy;
  for(let time=0;time<MONTH;time+=7919){
    resumeZoo(live,time);
    if(time%7===0)live=loadGame(JSON.parse(JSON.stringify(live)));
  }
  resumeZoo(live,MONTH);
  assert.deepEqual(live.gate,z.gate);
  assert.deepEqual(live.stands,z.stands);
  assert.deepEqual(live.lastLedger.sales,z.lastLedger.sales);
  assert.equal(cashBalance(live),cashBalance(z));
  close(report.net,report.tickets+report.donations+sum(report.sales)-sum(report.costs));
  close(report.net,cashBalance(z)-before);
  close(z.lastLedger.net,cashBalance(z)-100000);
  assert.equal(z.lastLedger.expenses,6000);
  assert.equal(z.ledger.net,0);
  collectReturnReport(z,report);
  const reload=loadGame(JSON.parse(JSON.stringify(z)));
  const repeated=resumeZoo(reload,MONTH);
  assert.equal(repeated.net,0);
  close(collectReturnReport(reload,repeated).net,report.net);
});

test('staffing tiers only change the cost of each additional occupied enclosure',()=>{
  assert.equal(enclosureStaff(0),0);
  for(let n=1;n<=150;n++){
    const expected=n<=3?130:n<=5?195:n<=10?75:142;
    assert.equal(enclosureStaff(n)-enclosureStaff(n-1),expected);
  }
  assert.equal(enclosureStaff(100),13935);
  assert.equal(runningCosts(100,400,1300,0,0,100).personnel,15295);
});

test('vacant enclosures stop costing money immediately and after reload',()=>{
  const z=setup();
  const first=resumeZoo(z,MONTH/2);
  close(first.costs.personnel,95);
  for(const a of z.animals)moveToHolding(z,a.id);
  const loaded=loadGame(JSON.parse(JSON.stringify(z)));
  const second=resumeZoo(loaded,MONTH);
  assert.equal(second.costs.personnel,0);
  close(loaded.lastLedger.costs.personnel,95);
});
