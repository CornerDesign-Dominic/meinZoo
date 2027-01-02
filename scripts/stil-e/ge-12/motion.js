import {animalAnimationFrame,climbTakeoff,climbLanding} from '../../../animal-animation.js';

export function previewFrame(kind,p) {
  if(kind!=='ibex')return animalAnimationFrame(kind,p);
  if(p.climb!=null)return p.climb>=climbTakeoff && p.climb<climbLanding ? 7 : 4;
  if(p.pose!==0){
    if(p.action==='sleep')return 6;
    if(p.action==='lie'||p.action==='sit'||(!p.action&&p.pose===2))return 5;
    return 4;
  }
  return Math.floor((p.travelSeconds??0)*4)%4;
}
