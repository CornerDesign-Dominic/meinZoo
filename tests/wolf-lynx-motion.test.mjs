import assert from 'node:assert/strict';
import {habitatLayouts} from '../habitat-layouts.js';
import {createHabitatMotion} from '../habitat-motion.js';
import {animalAnimationFrame,animalFrameFacing} from '../animal-animation.js';
const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
for(const kind of ['wolf','lynx']){
const layout=habitatLayouts[kind];let frames=new Set, actions=new Set,visited=new Set,climb=0,steps=0,plays=new Set;
for(const count of [1,5])for(let seed=1;seed<=5;seed++){
  const m=createHabitatMotion(kind,count,rng(seed));
  m.animals[0].juvenile=true;
  for(let i=0;i<18000;i++){
    m.update(.1);
    const reserved=m.animals.map(a=>a.place).filter(Boolean);
    assert.equal(new Set(reserved).size,reserved.length,kind+' duplicate reservation');
    for(const a of m.animals){
      assert(Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.walkDistance),kind+' nonfinite position');
      assert(a.x>=5&&a.x<=95&&a.y>=15&&a.y<layout.glassTop,kind+' outside glass '+JSON.stringify([a.x,a.y]));
      const f=animalAnimationFrame(kind,a);
      assert(Number.isInteger(f)&&f>=0&&f<40,kind+' animation frame '+f);
      assert([-1,1].includes(animalFrameFacing(f,a.facing)));
      if(a.climb!=null)climb++;
      if(a.play)plays.add(a.play.kind);
      if(a.action)actions.add(a.action);
      if(a.node)visited.add(a.node);
      frames.add(f);steps++;
    }
  }
}
assert(actions.has('sleep'));assert(actions.has('lie'));assert(actions.has('sniff'));
if(kind==='wolf'){assert(actions.has('drink'));assert.equal(climb,0)}else{assert(actions.has('groom'));assert(climb>0);assert(plays.has('pounce'));}
assert(visited.size>=Object.keys(layout.nodes).length);
console.log(kind,steps,'agent steps:',frames.size+' frames visited',Array.from(actions),Array.from(plays),climb+' ascent/descent ticks',visited.size+' nodes/rest stops');
}
