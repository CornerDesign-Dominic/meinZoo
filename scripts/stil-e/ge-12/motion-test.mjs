import assert from 'node:assert/strict';
import {habitatLayouts} from '../../../habitat-layouts.js';
import {createHabitatMotion} from '../../../habitat-motion.js';
import {previewFrame} from './motion.js';
const {nodes,climbEdges}=habitatLayouts.ibex;
for(const edge of climbEdges)for(const [start,end] of [edge,[...edge].reverse()]){
  const sim=createHabitatMotion('ibex',1,()=>.5);
  const a=sim.animals[0];
  Object.assign(a,{node:start,x:nodes[start][0],y:nodes[start][1],waiting:0,route:[end],place:null});
  const seen=new Set();
  for(let i=0;i<200 && a.node!==end;i++){
    sim.update(.01);
    if(a.climb===null)continue;
    const frame=previewFrame('ibex',a);
    seen.add(frame);
    if(frame===20 || frame===24){
      const [x,y]=nodes[frame===20?end:start];
      assert(Math.abs(a.x-x)<1e-6 && Math.abs(a.y-y)<1e-6 && a.lift===0);
    }
    assert(a.y-a.lift<81.3);
  }
  assert.equal(a.node,end);
  assert.deepEqual([...seen],[24,28,20]);
}
for(const action of ['stand','sit','lie','sleep','sniff','graze']){
  const frames=new Set();
  for(let i=0;i<=500;i++)frames.add(previewFrame('ibex',{action,pose:1,waiting:5-i/100,pauseDuration:5}));
  assert.equal(frames.size,1);
}
for(let walkRow=0;walkRow<5;walkRow++)for(let n=0;n<100;n++){
  assert.equal(previewFrame('ibex',{pose:0,walkRow,travelSeconds:n/100}),4*walkRow+Math.floor(n/25));
}
console.log('6 jumps, 6 quiet poses, 5 walking directions OK');
