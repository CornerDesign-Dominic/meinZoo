import test from 'node:test';
import assert from 'node:assert/strict';
import { attractions, arrival, planTour, stopChance, visitPens, donationRange } from '../tours.js';

test('stop limits and donation bands',()=>{
  assert.equal(stopChance(0,0),0);
  assert.equal(stopChance(0,10),.15);
  assert.equal(stopChance(90,10),.9);
  assert.deepEqual([.2,.5,1,1.5,2,3].map(donationRange),[[1,2],[1,3],[2,4],[3,5],[4,7],[5,10]]);
});

test('same recipients in either direction, at most two gifts per person',()=>{
  const pens=Array.from({length:10},(_,i)=>({id:i+1}));
  const animals=pens.map(p=>({id:p.id+10,pen:p.id}));
  const zoo={pens,stands:[],gate:{groups:[]}};
  const site=attractions(zoo,animals,()=>5);
  zoo.zooPlacement={order:pens.map(p=>p.id).reverse()};
  const reverse=attractions(zoo,animals,()=>5);
  assert.deepEqual(reverse.route,[...site.route].reverse());
  for(const rate of [.10,.15]){
    let stops=0,gifts=0;
    for(let id=1;id<=5000;id++){
      const g={id,size:3,start:0,until:300000},other={...g};
      planTour(g,site,rate);
      planTour(other,reverse,rate);
      assert.deepEqual(g.gifts,other.gifts);
      for(let m=0;m<3;m++)assert.ok(g.gifts.filter(a=>a.member===m).length<=2);
      gifts+=g.gifts.length;
      stops+=Object.keys(g.stops).length*3;
    }
    console.log({rate,gifts,stops});
    assert.ok(Math.abs(gifts/stops-rate)<.01);
  }
});
test('gift only at actual stop and once, weighted recipient',()=>{
  const group={id:1,size:1,start:0,until:20000};
  const zoo={pens:[{id:1}],stands:[],gate:{groups:[group]}};
  const site=attractions(zoo,[{id:2,pen:1},{id:3,pen:1}],a=>a.id===2?1:9);
  planTour(group,site);
  group.stops[1]=true;
  group.gifts=[{pen:1,member:0,target:.2,amount:0}];
  const at=arrival(group,0);
  assert.equal(visitPens(zoo,site,at-1),0);
  assert.equal(visitPens(zoo,site,at),3);
  assert.equal(zoo.gate.animals[3],3);
  assert.equal(visitPens(zoo,site,at+1),0);
});
