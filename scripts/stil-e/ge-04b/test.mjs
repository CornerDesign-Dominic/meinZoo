import assert from 'node:assert/strict';
import {previewFrame} from './motion.js';
import {animalAnimationFrame} from '../../../animal-animation.js';

for(let walkRow=0;walkRow<5;walkRow++){
  for(const action of ['stand','sit','lie','sleep','gnaw','groom','float']){
    const frames=new Set();
    for(let i=0;i<=500;i++){
      const p={action,walkRow,pose:1,waiting:5-i/100,pauseDuration:5};
      if(action==='float') Object.assign(p,{pose:0,waiting:p.waiting+.01,swim:{phase:'float',depth:3}});
      frames.add(previewFrame('beaver',p));
    }
    assert.equal(frames.size,1,action);
  }
  for(const swim of [undefined,{depth:3,phase:'swim'}]){
    const changes=[0,0];
    let last=[];
    for(let i=0;i<=1000;i++){
      const p={pose:0,walkRow,travelSeconds:i/100,walkDistance:i/100*(swim?7:6),swim};
      const pair=[animalAnimationFrame('beaver',p),previewFrame('beaver',p)];
      pair.forEach((v,j)=>{if(i && v!==last[j])changes[j]++});
      last=pair;
    }
    assert.equal(changes[1],40);
    if(!walkRow)console.log(swim?'Water':'Land','changes in 10 s',changes);
  }
}
