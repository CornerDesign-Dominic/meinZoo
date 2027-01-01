import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, loadGame, buildStand, upgradeStand, buy, buildEnclosure, concessions, standWidth } from '../game.js';
import { processOrder, laneCount, serviceTime, waitingParties, previewStand, trade, advanceTime } from '../trading.js';
import { tourGeometry, planTour, attractions, arrival, walkSegment, visitPens, stepLength } from '../tours.js';

function order(stand,id,time=0,count=1) {
  const group={id,size:count,wants:{[stand.kind]:count},until:time};
  processOrder(stand,group,0,time);
  return group;
}

test('All 15 stands have shared widths, reproducible party times and the intended number of sellers',()=>{
  for(const kind of Object.keys(concessions)) for(let level=1;level<=5;level++){
    const stand={id:37,kind,level};
    const width=[30,40,50,60,70][level-1];
    assert.equal(standWidth(level),width);
    assert.equal(stepLength(stand),18*width/70);
    assert.equal(laneCount(stand),level>=4?2:1);
    const durations=new Set();
    for(let id=1;id<=100;id++){
      const g=order({...stand},id,0,3);
      const duration=serviceTime(stand,g);
      assert.ok(duration>=2500 && duration<=3500);
      assert.equal(g.until,duration);
      assert.equal(g.waits[0].service,duration);
      assert.equal(order({...stand},id).until,duration);
      durations.add(duration);
    }
    assert.ok(durations.size>50);
  }
});

test('Two counters select shortest line, favor earlier finish on ties, one shared limit',()=>{
  const stand={id:11,kind:'drinks',level:4};
  const first=order(stand,1),second=order(stand,2);
  assert.equal(first.waits[0].lane,0);
  assert.equal(second.waits[0].lane,1);
  assert.equal(first.waits[0].position,0);
  assert.equal(second.waits[0].position,0);
  const ahead=first.until<second.until ? first : second;
  const before=structuredClone(stand), forecast=order(previewStand(stand),3);
  assert.deepEqual(stand,before);
  const third=order(stand,3),fourth=order(stand,4);
  assert.deepEqual(forecast,third);
  assert.equal(third.waits[0].lane,ahead.waits[0].lane);
  assert.equal(third.waits[0].position,1);
  assert.equal(third.until,ahead.until+advanceTime+third.waits[0].service);
  assert.notEqual(fourth.waits[0].lane,third.waits[0].lane);
  order(stand,5); order(stand,6);
  assert.equal(order(stand,7).waits,undefined);
  assert.equal(waitingParties(stand),6);
  assert.equal(stand.queue.length,6);
  const z={stands:[stand],gate:{groups:[]}};
  trade(z,{},ahead.until);
  assert.equal(waitingParties(stand),5);
  trade(z,{},100000);
  assert.equal(waitingParties(stand),0);
  assert.equal(stand.sold,6);
  assert.equal(stand.lost,1);
});

test('Upgrading an occupied stand preserves current serving time and opens a second lane',()=>{
  const z=newGame(0);
  z.cash=1e6;
  buildStand(z,'drinks');
  buy(z,'ibex','m',0);
  buildEnclosure(z,z.animals[0].id);
  for(let i=0;i<200;i++)z.animals.push({...z.animals[0],id:100+i});
  const stand=z.stands[0];
  stand.level=3;
  const site=attractions(z,[],()=>0);
  const g={id:11,start:0,size:1};
  planTour(g,site);
  g.wants.drinks=1;
  z.gate.groups.push(g);
  z.time=arrival(g,0)+1000;
  trade(z,site,z.time);
  visitPens(z,site,z.time);
  const before=walkSegment(g,z.time,site.geometry);
  assert.ok(upgradeStand(z,stand.id));
  const next=tourGeometry(z);
  const after=walkSegment(g,z.time,next);
  assert.equal(after.depart,before.depart);
  assert.equal(after.from,next.centers.get(stand.id));
  assert.equal(order(stand,1,z.time).waits[0].lane,1);
  assert.equal(stand.requests,2);
});

test('V214 stand resize on load preserves pending sales and current checkout exactly once',()=>{
  const z=newGame(0);
  buildStand(z,'drinks');
  const stand=z.stands[0];
  delete stand.lines;
  const site=attractions({...z,stands:[{...stand,level:5}]},[],()=>0);
  const g={id:7,start:0,size:1};
  planTour(g,site);
  const at=arrival(g,0),finish=at+30000;
  z.time=at+1000;
  g.waits={0:{duration:30000,service:30000,position:0}};
  g.until+=30000;
  g.purchased={drinks:true};
  stand.queue=[finish];
  z.gate.groups=[g];
  visitPens(z,site,z.time);
  const loaded=loadGame(structuredClone(z));
  const again=loadGame(structuredClone(loaded));
  assert.deepEqual(again.gate.groups,loaded.gate.groups);
  assert.deepEqual(again.stands[0].lines,{0:[finish]});
  const segment=walkSegment(again.gate.groups[0],z.time,tourGeometry(again));
  assert.equal(segment.depart,finish);
  const shops=attractions(again,[],()=>0);
  assert.equal(trade(again,shops,finish).sales.drinks,2);
  assert.equal(trade(again,shops,finish+1).sales.drinks,0);
  assert.equal(waitingParties(again.stands[0]),0);
});
