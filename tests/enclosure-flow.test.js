import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,buildHabitat,buildEnclosure,buy,assignGroup,moveCheck,demolish,enclosurePlans,loadGame} from '../game.js';
import {planTour,arrival} from '../tours.js';
import {exitSegment} from '../visitors.js';
import {apply,validate} from '../server/actions.js';
import {penSection} from '../routes.js';

test('Empty construction once per species, insufficient funds, opening from a specific animal',()=>{
  const z=newGame(), cash=z.cash;
  const p=buildHabitat(z,'ibex');
  assert.equal(z.animals.length,0);
  assert.equal(z.cash,cash-enclosurePlans.ibex.basePrice);
  assert.equal(p.capacity,3);
  assert.equal(buildHabitat(z,'ibex'),null);
  assert.equal(buildHabitat(z,'__proto__'),null);
  z.cash=0;
  assert.equal(buildHabitat(z,'bear'),null);
  assert.equal(z.pens.length,1);
  assert.ok(demolish(z,p.id));
  z.cash=cash;
  buy(z,'ibex','m');
  assert.equal(buildEnclosure(z,z.animals[0].id).id,z.animals[0].pen);
  assert.equal(penSection('#gehege-1/statistik'),'statistik');
});

test('Moving animals validates all places and both adult limits before any transfer',()=>{
  const z=newGame(); z.tokens=500;
  const p=buildHabitat(z,'ibex');
  for(const sex of ['m','m','w','w']) assert.ok(buy(z,'ibex',sex));
  const [a,b,c,d]=z.animals.map(a=>a.id);
  for(const ids of [[a,b],[a,a],[a,9999],[a,b,c,d],[]]) assert.equal(assignGroup(z,ids,p.id),false);
  assert.ok(z.animals.every(a=>a.pen===null));
  assert.match(moveCheck(z,p)([a,b]),/Männchen/);
  z.animals[1].born=z.time;
  assert.equal(assignGroup(z,[a,b,c],p.id),true);
  assert.equal(assignGroup(z,[d],p.id),false);
  assert.equal(z.animals[3].pen,null);
});

test('Server validates global IDs for a new habitat and group transfer',()=>{
  const z=newGame();
  const run=(action,args)=>apply(z,validate({requestId:'test',revision:0,zooId:z.zooId,action,args}),Date.now());
  assert.ok(run('build-habitat',{kind:'ibex'}));
  for (const sex of ['m','w']) buy(z,'ibex',sex);
  const animalIds=z.animals.map(a=>a.globalId), penId=z.pens[0].globalId;
  assert.equal(run('assign-group',{animalIds:[animalIds[0],'unknown'],penId}),false);
  assert.ok(run('assign-group',{animalIds,penId}));
  assert.ok(z.animals.every(a=>a.pen===z.pens[0].id));
});

test('Existing visitors keep their schedule and exit speed across multiple purchases and reload',()=>{
  const z=newGame(); z.cash=500000;
  const first=buildHabitat(z,'ibex');
  const g={id:1,size:2,start:0,until:72000};
  planTour(g,{route:[first.id],sorted:[]});
  g.waits={0:{duration:3000,service:1000}};
  g.until+=3000;
  z.gate.groups.push(g);
  const due=arrival(g,0), oldEnd=g.until;
  const next=buildHabitat(z,'wolf');
  const after=g.until;
  const last=buildHabitat(z,'bear');
  const widths=new Map([[next.id,360],[last.id,400]]);
  assert.equal(arrival(g,0),due);
  assert.deepEqual(g.route,[first.id]);
  assert.deepEqual(exitSegment(g,oldEnd-1,1760,widths),{end:oldEnd,right:1000});
  assert.deepEqual(exitSegment(g,oldEnd,1760,widths),{start:oldEnd,end:after,left:1000,right:1360});
  assert.ok(after-oldEnd>25000);
  const loaded=loadGame(structuredClone(z)).gate.groups[0];
  assert.deepEqual(exitSegment(loaded,after,1760,widths),{start:after,end:g.until,left:1360,right:1760});
  assert.ok(demolish(z,last.id));assert.equal(g.until,after);
});
