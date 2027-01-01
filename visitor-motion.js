import { processOrder, advanceTime, previewStand } from './trading.js';

export const laneY = lane => .15 + lane * .175;
const clamp = t => Math.max(0, Math.min(1, t));
export function ease(t) {
  t = clamp(t);
  return t*t*(3-2*t);
}

// Stable even after a refresh. Visitors stop at different places along the fence.
const offset = id => (Math.imul(id, 2654435761) >>> 0) / 4294967296 - .5;
export function fenceOffset(group,id,width) {
  return group.stops?.[id] ? offset(group.id ^ Math.imul(id, 127)) * width * .46 : 0;
}

// Die Vorschau simuliert die Schlange, ohne echte Verkäufe zu buchen.
export function planLine(stand, people, clock, width=0, scale=1) {
  const simulated=previewStand(stand);
  const line=[];
  const entries=[];
  people.sort((a,b)=>a.time-b.time || a.v.id-b.v.id);
  for (const {v,time,current} of people) {
    let finish;
    if (current) {
      finish=v.segment.depart;
    } else {
      const probe = {id:v.id, wants:v.group.wants, until:time};
      processOrder(simulated,probe,0,time);
      if (!probe.waits?.[0]) continue;
      finish=probe.until;
    }

    // Stop slightly left of each server so their face stays visible.
    // Keep that anchor after service, even when the line has moved on.
    const counter=-Math.min(width*.12,18*scale);
    const entry={finish,time,size:v.group.size,id:v.id,counter,
      ahead:line.slice(-8).filter(p=>p.finish>time)};
    if (current) v.atCounter=entry;
    else v.join=entry;
    if (finish+advanceTime < clock) continue;
    line.push(entry);
    entries.push(entry);
  }
  return entries;
}

// Gerade Reihe auf den ersten drei Gehspuren. Die beiden unteren bleiben frei.
export function queuePoint(entry,clock) {
  let rank=0,moving=false;
  for(const previous of entry.ahead){
    const weight=1-ease((clock-previous.finish)/advanceTime);
    if(weight>0 && weight<1)moving=true;
    rank+=weight;
  }
  return {dx:0,y:laneY(Math.min(2,rank)),moving};
}

export function throughLane(lane,id,x,lines,scale) {
  const base=laneY(lane);
  if (lane>=3) return base;
  let amount=0;
  for (const {left,right} of lines) {
    const distance=Math.max(left-x,x-right);
    amount=Math.max(amount,ease(1-distance/(98*scale)));
  }
  return base+(laneY(3+id%2)-base)*amount;
}
