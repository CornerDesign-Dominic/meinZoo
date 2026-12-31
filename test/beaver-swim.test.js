import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {habitatLayouts,animations} from '../habitat-layouts.js';
import {createHabitatMotion} from '../habitat-motion.js';
import {animalAnimationFrame,animalFrameFacing,animalSwimDepthStage,usesSwimAtlas} from '../animal-animation.js';
import {pixelScene} from '../pixel-zoo.js';
import {newGame,DAY} from '../game.js';
import {compileSpecies,readSpecies} from '../scripts/build-species.js';
const kind='beaver',h=habitatLayouts[kind],wet=new Set(h.waterNodes);
const key=(a,b)=>[a,b].sort().join(':');const swim=new Set(h.swimEdges.map(([a,b])=>key(a,b)));
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
test('all water edges explicit, exactly two land accesses and independent connected land/water areas',()=>{
 assert.ok(animations.beaver.swimming);
 const gates=new Set(h.swimEdges.filter(([a,b])=>wet.has(a)!==wet.has(b)).map(([a,b])=>wet.has(a)?b:a));
 assert.deepEqual([...gates].sort(),['leftWaterAccess','rightWaterAccess']);
 for(const [a,b] of h.connections)assert.equal(swim.has(key(a,b)),wet.has(a)||wet.has(b));
 for(const b of Object.values(h.places))assert.ok(!wet.has(b.access));
 for(const n of Object.keys(h.nodeActions))assert.ok(!wet.has(n));
});
test('16 seeded five-resident simulations: enter, float/swim and exit; no land walk on water or water shortcut',()=>{
 let entries=0,exits=0;const frames=new Set(),modes=new Set(),gateVisits=new Set(),depths=new Set();
 const swimCounts=[];
 for(let seed=1;seed<=16;seed++){
  const m=createHabitatMotion(kind,5,rng(seed));m.animals[3].juvenile=m.animals[4].juvenile=true;
  const prior=new Map();let visited=0;
  let first=null;
  for(let i=0;i<12000;i++){
   m.update(.1);
   const booked=m.animals.filter(a=>a.place).map(a=>a.place);
   assert.equal(booked.length,new Set(booked).size);
   for(const a of m.animals){
    assert.ok(Number.isFinite(a.x)&&Number.isFinite(a.y));assert.ok(a.x>=9&&a.x<=91&&a.y>=42&&a.y<h.glassTop);
    if(wet.has(a.node)&&!a.leg)assert.ok(a.swim,'standing dry in water');
    if(a.leg&&a.leg.swimming)assert.ok(swim.has(key(a.node,a.leg.end))&&a.swim);
    if(a.leg&&!a.leg.swimming)assert.ok(!wet.has(a.node)&&!wet.has(a.leg.end)&&!a.swim);
    if(a.swim){
     const phase=a.swim.phase;modes.add(phase);
     if(phase==='enter'&&prior.get(a)!=='enter'){entries++;visited++;first??=i*.1;gateVisits.add(a.node)}
     if(phase==='exit'&&prior.get(a)!=='exit')exits++;
     assert.equal(a.pose,0);assert.ok(!a.play&&!a.lift&&!a.climb);
     const f=animalAnimationFrame(kind,a);
     assert.ok(f>=0&&f<40);frames.add(f);
     assert.ok([-1,1].includes(animalFrameFacing(f,a.facing,true)));
     const depth=animalSwimDepthStage(a);depths.add(depth);
     assert.equal(usesSwimAtlas(a),depth>0);
     if(phase==='enter'||phase==='exit')assert.equal(depth,0,'dry path to lip never submerges');
     if(depth===1||depth===2)assert.equal(f,[20,24,32,28,36][a.walkRow]+depth);
     if(depth===3)assert.ok(phase==='float'?f>=20:f<20);
     if(a.leg&&a.leg.waterFrom===0&&a.leg.waterTo===0)assert.equal(depth,0);
     if(phase==='float')assert.ok(wet.has(a.node));
    }
    prior.set(a,a.swim?.phase??null);
   }
  }
  assert.ok(visited>=5);assert.ok(first<240,'first swim not frequent enough: '+first);
  swimCounts.push(visited);
 }
 assert.ok(entries>=80&&exits>=70&&entries-exits<=80);
 assert.deepEqual([...modes].sort(),['enter','exit','float','swim']);
 assert.equal(gateVisits.size,2);
 assert.ok(frames.size>=20);
 assert.deepEqual([...depths].sort(),[0,1,2,3]);
 console.log('swim entries/exits',entries,exits,'per seed',swimCounts);
});
test('optional swim atlas selected for every age/sex/albino while other species stay land-only',()=>{
 const zoo=newGame(0);
 for(const sex of ['m','w'])for(const albino of [false,true])for(const born of [0,-5*DAY]){
  const residents=[{id:'a',kind,sex,albino,born,name:'Test',seniorAge:14}];
  const html=pixelScene(kind,residents,zoo,false,false);
  const family=born===0?'beaver-cub-':sex==='w'?'beaver-w-':'';
  const filename=family+(albino?'albino-':'')+'swim-animation.webp';
  assert.ok(html.includes('data-swim-atlas="./species/beaver/images/'+filename+'?v='));
  assert.ok(existsSync(new URL('../species/beaver/images/'+filename,import.meta.url)));
  assert.match(html,/data-land-atlas=/);
 }
 const deer=pixelScene('deer',[{id:'b',kind:'deer',sex:'m',albino:false,born:-5*DAY,name:'Test',seniorAge:14}],zoo,false,false);
 assert.doesNotMatch(deer,/swim-atlas/);
});
test('species builder rejects water graph mismatch and missing dedicated swim atlas',()=>{
 const entries=readSpecies();
 const b=entries.find(x=>x.id===kind);
 assert.doesNotThrow(()=>compileSpecies(entries));
 const broken=structuredClone(entries);broken.find(x=>x.id===kind).habitat.swimEdges.pop();
 assert.throws(()=>compileSpecies(broken),/Schwimmwege/);
 const depths=structuredClone(entries);depths.find(x=>x.id===kind).habitat.waterDepth.waterWestLip=3;assert.throws(()=>compileSpecies(depths),/Wassertiefen/);
 const missing=structuredClone(entries);delete missing.find(x=>x.id===kind).images['swim-animation'];
 assert.throws(()=>compileSpecies(missing),/swim-animation/);
});
test('other species keep previous ground-only motion: no opt-in swim data at runtime',()=>{
 for(const sample of ['badger','deer','ibex','bear','wombat']){
  const m=createHabitatMotion(sample,Math.min(3,habitatLayouts[sample].placeOrder.length),rng(74));
  for(let i=0;i<4000;i++){m.update(.1);for(const a of m.animals)assert.ok(!a.swim)}
 }
});
