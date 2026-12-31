import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, buildHabitat, buildStand, applyZooLayout, demolish, loadGame } from '../game.js';
import { attractions, arrival, planTour, tourGeometry, visitPens, walkSegment } from '../tours.js';
import { trade } from '../trading.js';

function setup(shop=false) {
  const z=newGame(0);
  z.cash=1e6;
  if(shop) buildStand(z,'drinks');
  for(const kind of ['ibex','wolf','bear','koala']) buildHabitat(z,kind);
  const site=attractions(z,z.pens.map(p=>({id:p.id+100,pen:p.id})),()=>50);
  for(const p of site.sorted) p.chance=1;
  const g={id:12,start:0,size:1};
  planTour(g,site,1);
  z.gate.groups.push(g);
  return {z,g,site};
}
function distance(g,t,geometry) {
  const s=walkSegment(g,t,geometry);
  return geometry.length*(s.from+(s.to-s.from)*s.fraction);
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<.002,a+' vs '+b);

test('An occupied stop is paid once, unvisited pens moved behind are skipped, pace stays stable',()=>{
  const {z,g,site}=setup();
  g.gifts=[1,4].map(pen=>({pen,member:0,target:0,amount:0}));
  const at=arrival(g,0,site.geometry);
  assert.ok(visitPens(z,site,at)>0);
  const before=walkSegment(g,at,site.geometry);
  const initialPace=g.pace;
  z.time=before.depart+5000;
  const position=distance(g,z.time,site.geometry);
  const receipt=structuredClone(z.gate.records[1]);
  applyZooLayout(z,{order:[4,3,2,1],groups:[]});
  const after=tourGeometry(z);
  assert.deepEqual(g.route,[3,2]);
  assert.equal(g.pace,initialPace);
  close(distance(g,z.time,after),position);
  close(distance(g,z.time+2000,after),position+2000/initialPace);
  const next=attractions(z,z.pens.map(p=>({id:p.id+100,pen:p.id})),()=>50);
  assert.equal(visitPens(z,next,g.until),0);
  assert.deepEqual(z.gate.records[1],receipt);
  assert.equal(z.gate.records[4],undefined);
  assert.equal(z.gate.records[3].passed,1);
  assert.equal(z.gate.records[2].passed,1);
});

test('Moving a stand during a family order preserves the remaining wait and sells once',()=>{
  const {z,g,site}=setup(true);
  g.size=3;
  g.wants.drinks=2;
  const at=arrival(g,0);
  z.time=at+3000;
  trade(z,site,z.time);
  visitPens(z,site,z.time);
  const before=walkSegment(g,z.time,site.geometry);
  assert.ok(before.wait);
  const [stand]=z.stands;
  applyZooLayout(z,{order:[1,3,2,4,5],groups:[]});
  const same=walkSegment(g,z.time,tourGeometry(z));
  assert.equal(same.depart,before.depart);
  assert.deepEqual(same.wait,before.wait);
  applyZooLayout(z,{order:[4,5,3,2,1],groups:[]});
  const next=attractions(z,[],()=>0);
  const moved=walkSegment(g,z.time,next.geometry);
  close(moved.from,before.from);
  assert.equal(moved.depart,before.depart);
  assert.ok(!g.route.includes(stand.id));
  const loaded=loadGame(JSON.parse(JSON.stringify(z)));
  assert.deepEqual(walkSegment(loaded.gate.groups[0],z.time,tourGeometry(loaded)),moved);
  trade(z,next,g.until);
  assert.equal(stand.sold,2);
  assert.equal(stand.requests,2);
  assert.equal(g.purchased.drinks,true);
});

test('Appending different sized habitats and demolishing a future one preserves walking speed',()=>{
  const {z,g,site}=setup();
  z.time=15000;
  const x=distance(g,z.time,site.geometry);
  const original=arrival(g,0,site.geometry);
  buildHabitat(z,'badger');
  buildHabitat(z,'tiger');
  const longer=tourGeometry(z);
  close(distance(g,z.time,longer),x);
  assert.equal(arrival(g,0,longer),original);
  assert.ok(demolish(z,2));
  const shorter=tourGeometry(z);
  close(distance(g,z.time,shorter),x);
  assert.ok(!g.route.includes(2));
  close(distance(g,z.time+5000,shorter),x+5000/g.pace);
});

test('Changing group names alone leaves the entire itinerary intact',()=>{
  const {z,g}=setup();
  const before=structuredClone(g);
  applyZooLayout(z,{order:['g1',3,4],groups:[{id:'g1',name:'Wald',items:[1,2]}]});
  assert.deepEqual(g,before);
});

test('After the last stop, new pavement adds only its own walking time, further layout changes add none',()=>{
  const {z,g,site}=setup();
  z.time=g.until-8000;
  visitPens(z,site,z.time);
  assert.equal(g.cursor,g.route.length);
  const x=distance(g,z.time,site.geometry);
  const exit=g.until;
  buildHabitat(z,'badger');
  const longer=tourGeometry(z);
  close(distance(g,z.time,longer),x);
  close(distance(g,z.time+2000,longer),x+2000/g.pace);
  assert.equal(g.until-exit,Math.round((longer.length-site.geometry.length)*g.pace));
  const later=g.until;
  applyZooLayout(z,{order:[5,4,3,2,1],groups:[]});
  assert.equal(g.route.length,0);
  assert.deepEqual(g.gifts,[]);
  assert.deepEqual(g.stops,{});
  assert.ok(Math.abs(g.until-later)<=1);
  close(distance(g,g.until,tourGeometry(z)),longer.length);
});

test('V213 saves with a previously rearranged path are repaired once, without revisiting the first stop',()=>{
  const {z}=setup();
  z.time=44000;
  z.gate.groups=[{id:7,start:0,until:150000,baseEnd:150000,route:[1,2,3,4],cursor:1,
    size:1,stops:{},gifts:[],wants:{}}];
  z.zooPlacement={order:[4,3,2,1],groups:[]};
  const fixed=loadGame(JSON.parse(JSON.stringify(z)));
  const g=fixed.gate.groups[0];
  assert.deepEqual(g.route,[3,2]);
  assert.ok(g.pace>0);
  assert.deepEqual(loadGame(JSON.parse(JSON.stringify(fixed))).gate.groups,[g]);
});
