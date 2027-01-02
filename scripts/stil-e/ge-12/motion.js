import {animalAnimationFrame} from '../../../animal-animation.js';
const rest={sit:23,lie:25,sleep:27,sniff:21,graze:21};
export function previewFrame(kind,p) {
  if(kind!=='ibex'||p.climb!=null||p.play?.kind==='pounce')return animalAnimationFrame(kind,p);
  if(p.pose!==0)return rest[p.action]??animalAnimationFrame(kind,p);
  return (p.walkRow??0)*4+Math.floor((p.travelSeconds??0)*4)%4;
}
