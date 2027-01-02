import {animalAnimationFrame,animalSwimDepthStage} from '../../../animal-animation.js';

const rest = {sit:23,lie:25,sleep:27,gnaw:21,groom:22};
export function previewFrame(kind,p) {
  if(kind!=='beaver') return animalAnimationFrame(kind,p);
  const depth=animalSwimDepthStage(p);
  if(depth===1 || depth===2 || (p.swim?.phase==='float' && p.waiting>0))
    return animalAnimationFrame(kind,p);
  if(p.pose!==0 && !depth)
    return rest[p.action] ?? animalAnimationFrame(kind,p);
  // One four-frame cycle per second of actual travel. No idle time accrues.
  return (p.walkRow??0)*4 + Math.floor((p.travelSeconds??0)*4)%4;
}
