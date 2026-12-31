import assert from 'node:assert/strict';
import {habitatLayouts} from '../habitat-layouts.js';
import {createHabitatMotion} from '../habitat-motion.js';
import {animalAnimationFrame,animalFrameFacing} from '../animal-animation.js';
const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(const kind of ['koala','tiger','ibex','badger','wombat','bear']){
 const layout=habitatLayouts[kind], visited=new Set(), frames=new Set(), actions=new Set();
 let climbSteps=0, treeRestSteps=0, climbsWithoutLift=0, maxLift=0;
 for(const n of [1,layout.placeOrder.length]) for(let seed=1;seed<=4;seed++){
  const m=createHabitatMotion(kind,n,seeded(seed));
  m.animals.forEach((a,i)=>a.juvenile=i>=2);
  for(let i=0;i<18000;i++){
   m.update(.1);
   const reservations=m.animals.map(a=>a.place).filter(Boolean);
   assert.equal(reservations.length,new Set(reservations).size,kind+' reserved places unique');
   const climbingEdges=new Set();
   for(const a of m.animals){
    assert.ok([a.x,a.y,a.walkDistance].every(Number.isFinite),kind+' finite positions');
    assert.ok(a.x>=5&&a.x<=95&&a.y>=0&&a.y<layout.glassTop+0.1,kind+' valid anchors '+a.x+','+a.y);
    visited.add(a.node);
    if(a.action)actions.add(a.action);
    const f=animalAnimationFrame(kind,a);
    assert.ok(Number.isInteger(f)&&f>=0&&f<40,kind+' frame index');
    assert.ok([-1,1].includes(animalFrameFacing(f,a.facing)),kind+' facing');
    frames.add(f);
    maxLift=Math.max(maxLift,a.lift||0);
    if(a.climb!=null){
      climbSteps++;
      if(kind==='koala'){
        assert.equal(a.lift||0,0,'Koala must not jump');
        assert.ok(Number.isFinite(a.depthY),'Koala depth scale remains defined');
        if(a.leg&&a.leg.depthFrom===56&&a.leg.depthTo===56)assert.equal(a.depthY,56,'No perspective shrink during vertical climbing');
        assert.ok((a.climbSurface==='beam'?[0,1,2,3]:[28,30,31]).includes(f),'surface-specific continuous climbing frames');
        if(a.leg&&layout.climbEdges.some(([x,y])=>[x,y].includes(a.node)&&[x,y].includes(a.leg.end))){
          const k=[a.node,a.leg.end].sort().join('|');assert.ok(!climbingEdges.has(k),'Trunk edge reserved');climbingEdges.add(k)
        }
        climbsWithoutLift++;
      }
    }
    if(kind==='koala'&&a.treeRest){
      assert.equal(f,29,'arboreal sleep frame');treeRestSteps++;
    }
   }
  }
 }
 if(kind==='koala'){assert.ok(climbSteps>0&&treeRestSteps>0);assert.equal(climbSteps,climbsWithoutLift)}
 if(kind==='tiger'){assert.equal(climbSteps,0);assert.equal(visited.size,Object.keys(layout.nodes).length+layout.placeOrder.length);assert.ok(actions.has('sniff')&&actions.has('rub'))}
 console.log(JSON.stringify({species:kind,runs:8,secondsEach:1800,maxResidents:layout.placeOrder.length,visited:visited.size,frames:frames.size,actions:[...actions],climbSteps,treeRestSteps,maxLift}));
}
