import test from 'node:test';
import assert from 'node:assert/strict';
import { planLine, queuePoint, laneY, throughLane, fenceOffset } from '../visitor-motion.js';
import { visitorConfig } from '../visitors.js';
import { offer, serviceTime, advanceTime, processOrder } from '../trading.js';

const buyer = (id, time, size=1, demand=1) => ({
  v:{id,group:{id,size,wants:{drinks:demand}}},
  current:false, time
});

test('Curved queue approaches lane three, leaving the two lower lanes open',()=>{
  const stand={id:41,kind:'drinks',level:3,queue:[]};
  const people=Array.from({length:10},(_,i)=>buyer(i+1,1000));
  const line=planLine(stand,people,0);
  assert.equal(line.length,offer('drinks',3).queue);
  const pts=line.map(e=>queuePoint(e,1000,1));
  assert.equal(pts[0].dx,0);
  assert.ok(pts[0].y<pts[1].y && pts[1].y<pts[2].y);
  assert.ok(pts.every(p=>p.y<=laneY(2)));
  assert.ok(pts.slice(2).every(p=>Math.abs(p.y-laneY(2))<.04));
  assert.ok(pts.slice(1).every((p,i)=>p.dx<pts[i].dx));
  assert.equal(people[8].v.join,undefined);
  assert.deepEqual(stand.queue,[]);
  assert.equal(stand.sold,undefined);
  assert.ok(people.every(p=>!p.v.group.purchased));
});

test('One buyer per family, steps forward only after the preceding party finishes',()=>{
  const stand={id:41,kind:'drinks',level:3,queue:[]};
  const [family,next]=planLine(stand,[buyer(1,0,3,2),buyer(2,0)],0);
  assert.equal(family.finish,serviceTime(stand,{id:1}));
  assert.ok(family.finish>=2500 && family.finish<=3500);
  assert.equal(next.ahead.length,1);
  let previous=queuePoint(next,family.finish-1,1);
  assert.ok(previous.dx<0 && !previous.moving);
  for(let elapsed=0;elapsed<=advanceTime;elapsed+=20){
    const p=queuePoint(next,family.finish+elapsed,1);
    assert.ok(p.dx>=previous.dx && p.dx-previous.dx<2);
    assert.ok(p.y<=previous.y+.00001);
    previous=p;
  }
  assert.equal(previous.dx,0);
  assert.equal(previous.moving,false);
});

test('Prediction respects patience, real service times, and confirmed queue position',()=>{
  const stand={id:31,kind:'drinks',level:1,queue:[30000,60000],lines:{0:[60000]}};
  const a=buyer(2,1000);
  assert.equal(planLine(stand,[a],0).length,0);
  const current={v:{id:3,group:{size:1},segment:{depart:60000}},current:true,time:1000};
  const n=buyer(4,57000);
  const line=planLine(stand,[n,current],56000);
  assert.equal(line.length,2);
  assert.equal(line[1].finish,60000+advanceTime+serviceTime(stand,n.v.group));
  assert.ok(queuePoint(n.v.join,57000,1).dx<0);
  assert.deepEqual(stand.queue,[30000,60000]);
  assert.deepEqual(stand.lines,{0:[60000]});
});

test('Five lanes, smooth bypass before the queue and varied reproducible fence positions',()=>{
  assert.equal(visitorConfig.lanes,5);
  const queues=[{left:100,right:250}];
  for(let lane=0;lane<5;lane++){
    assert.equal(throughLane(lane,1,100,[],1),laneY(lane));
    let y=laneY(lane);
    for(let x=0;x<=350;x++){
      const n=throughLane(lane,1,x,queues,1);
      if(x>=100&&x<=250) assert.ok(n>=laneY(3));
      assert.ok(Math.abs(n-y)<.02);
      y=n;
    }
    assert.equal(y,laneY(lane));
  }
  const a={id:1,stops:{42:true}}, b={id:2,stops:{42:true}};
  assert.equal(fenceOffset(a,42,400),fenceOffset(a,42,400));
  assert.notEqual(fenceOffset(a,42,400),fenceOffset(b,42,400));
  assert.equal(fenceOffset(a,9,400),0);
});

test('After advancing, a departing buyer retains the same counter anchor off the active list',()=>{
  const customer={v:{id:5,group:{size:2},segment:{depart:10000,wait:{lane:1}}},current:true,time:1000};
  const stand={kind:'drinks',level:5,queue:[]};
  const [entry]=planLine(stand,[customer],10000,200);
  const old=queuePoint(entry,11699,1);
  assert.equal(planLine(stand,[customer],11701,200).length,0);
  assert.equal(customer.v.atCounter.counter,18);
  assert.deepEqual(queuePoint(customer.v.atCounter,11701,1),old);
});

test('Two independent paths end at the staff members on the same counter',()=>{
  for (const level of [4,5]) {
    const stand={id:42,kind:'drinks',level,queue:[]};
    const people=Array.from({length:6},(_,i)=>buyer(i+1,1000));
    const entries=planLine(stand,people,0,200);
    assert.equal(entries.length,6);
    for(const lane of [0,1]) {
      const line=entries.filter(e=>e.lane===lane);
      assert.equal(line.length,3);
      assert.equal(line[0].counter,lane===0?-54:18);
      for(const [i,entry] of line.entries()) {
        assert.deepEqual(entry.ahead,line.slice(0,i));
        const point=queuePoint(entry,1000,1);
        assert.equal(i===0,point.dx===0);
        assert.ok(point.y<=laneY(2));
      }
      const tail=queuePoint(line[2],1000,1);
      assert.ok(Math.abs(tail.y-laneY(lane+1))<.04);
    }
    // Draw and simulation agree on the serving worker and finish time.
    for(const {v,time} of people) {
      const group={...v.group,until:time};
      processOrder(stand,group,0,time);
      assert.equal(v.join.lane,group.waits[0].lane);
      assert.equal(v.join.finish,group.until);
    }
  }
});
