import {animalAnimationFrame,animalSwimDepthStage} from '../../../animal-animation.js';

export function previewFrame(kind,p){
  if(kind!=='beaver')return animalAnimationFrame(kind,p);
  const depth=animalSwimDepthStage(p);
  const beat=Math.floor((p.travelSeconds??0)*4)%4;
  if(depth===1||depth===2)return 3+depth;
  if(depth===3)return p.swim.phase==='float'&&p.waiting>0?0:beat;
  if(p.pose===0)return beat;
  if(p.action==='sleep')return 7;
  if(p.action==='lie'||(!p.action&&p.pose===2))return 6;
  if(['sit','gnaw','groom','eat','feed'].includes(p.action))return 5;
  return 4;
}
