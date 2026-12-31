import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {animations,habitatLayouts} from '../habitat-layouts.js';
import {animalAnimationFrame,animalFrameFacing} from '../animal-animation.js';
import {createHabitatMotion,habitatDepthScale} from '../habitat-motion.js';
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const key=(a,b)=>[a,b].sort().join(':');
// Shore safety from visual annotation of 960x640 painting. Dry-side
// contour is intentionally set a little behind walking paths with drift.
const shore=[[0,50],[26,50],[30,53],[36,56],[41,60],[47,65],[59,68],[79,68],[90,69],[100,69]];
function shoreY(x){for(let i=1;i<shore.length;i++){const [x0,y0]=shore[i-1],[x1,y1]=shore[i];if(x<=x1)return y0+(y1-y0)*(x-x0)/(x1-x0)}}
for(const kind of ['beaver','deer']){
 if(!habitatLayouts[kind])continue;
 const layout=habitatLayouts[kind];
 const read=name=>JSON.parse(readFileSync(new URL('../species/'+kind+'/'+name+'.json',import.meta.url),'utf8'));
 const {neighbors,...raw}=layout;
 const edges=new Set(layout.connections.map(([a,b])=>key(a,b)));
 const wet=new Set(layout.waterNodes??[]);
 test(kind+': registry faithfully matches local draft; graph and dry-land access connected',()=>{
  assert.deepEqual(raw,read('habitat'));assert.deepEqual(animations[kind],read('animation'));
  assert.equal(layout.placeOrder.length,5);assert.equal(new Set(layout.placeOrder).size,5);
  const seen=new Set([Object.keys(layout.nodes)[0]]);
  for(const node of seen)for(const next of layout.neighbors[node])seen.add(next);
  assert.equal(seen.size,Object.keys(layout.nodes).length);
  for(const p of Object.values(layout.places))assert.ok(layout.nodes[p.access]&&p.point[1]<layout.glassTop);
  for(const [name,p] of [...Object.entries(layout.nodes),...Object.entries(layout.places).map(([name,p])=>[name,p.point])]){
   assert.ok(p[0]>=12&&p[0]<=88&&p[1]>=(wet.has(name)?42:51)&&p[1]<layout.glassTop-2.5);
   if(kind==='beaver')assert.ok(wet.has(name)?p[1]<shoreY(p[0]):p[1]>=shoreY(p[0]),name+': '+p.toString());
  }
 });
 test(kind+': 16 seeded five-resident motion simulations, juvenile play, stationary gestures and safe walking',()=>{
  const actions=new Set(),visitedActivities=new Set(),frames=new Set(),walkRows=new Set();let visits=0,play=0;
  for(let seed=1;seed<=16;seed++){
   const m=createHabitatMotion(kind,5,rng(seed));
   m.animals[3].juvenile=m.animals[4].juvenile=true;
   for(let i=0;i<12000;i++){
    m.update(.1);
    const booked=m.animals.filter(a=>a.place).map(a=>a.place);
    assert.equal(booked.length,new Set(booked).size);
    for(const a of m.animals){
     assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y));
     assert.ok(a.x>=9&&a.x<=91&&a.y>=(a.swim?42:50)&&a.y<layout.glassTop,kind+': '+a.x+','+a.y);
     if(kind==='beaver'&&!a.swim)assert.ok(a.y>=shoreY(a.x),'dry-water crossing: '+a.x+','+a.y);
     assert.ok(!a.leg?.climbing&&a.climb==null&&!a.lift);
     const f=animalAnimationFrame(kind,a);
     assert.ok(Number.isInteger(f)&&f>=0&&f<40);if(!a.swim)frames.add(f);
     assert.ok([-1,1].includes(animalFrameFacing(f,a.facing)));
     if(a.leg&&!layout.places[a.node]&&!layout.places[a.leg.end])assert.ok(edges.has(key(a.node,a.leg.end)));
     if(a.pose===0&&!a.swim)walkRows.add(Math.floor(f/4));
     if(a.play)play++;
     if(a.waiting>0){
      actions.add(a.action);
      if(layout.nodeActions[a.node]?.action===a.action){visitedActivities.add(a.node);assert.deepEqual([a.x,a.y],layout.nodes[a.node]);}
      if(layout.places[a.node])visits++;
     }
    }
   }
  }
  assert.equal(visitedActivities.size,Object.keys(layout.nodeActions).length);
  assert.ok(play>0&&visits>0);
  for(const action of ['stand','lie','sleep',...new Set(Object.values(layout.nodeActions).map(a=>a.action))])assert.ok(actions.has(action),kind+' missing '+action);
  for(const f of [21,25,27])assert.ok(frames.has(f),'frame '+f);
  if(kind==='beaver')for(const f of [22,31])assert.ok(frames.has(f),'groom frame '+f);
  assert.equal(walkRows.size,5);
  assert.ok(!frames.has(29),"no alternating breathing frame");
  assert.ok(!frames.has(30),"feeding uses one fixed target pose");
 });
}
