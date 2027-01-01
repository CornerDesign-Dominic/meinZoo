import { processOrder, laneCount, advanceTime, previewStand } from './trading.js';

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

// Forecast with private copies of both the shared sales limit and the
// physical lines. The visitor ID keeps the forecast identical to checkout.
export function planLine(stand, people, clock, width=0, scale=1) {
  const simulated=previewStand(stand);
  const lines=Array.from({length:laneCount(stand)},()=>[]);
  const entries=[];
  people.sort((a,b)=>a.time-b.time || a.v.id-b.v.id);
  for (const {v,time,current} of people) {
    let finish, wait;
    if (current) {
      finish=v.segment.depart;
      wait=v.segment.wait;
    } else {
      const probe = {id:v.id, wants:v.group.wants, until:time};
      processOrder(simulated,probe,0,time);
      wait=probe.waits?.[0];
      if (!wait) continue;
      finish=probe.until;
    }
    const lane=wait?.lane??0;
    const line=lines[lane];
    // Stop slightly left of each server so their face stays visible.
    // Keep that anchor after service, even when the line has moved on.
    const server=lines.length===1 ? 0 : width*(lane===0 ? -.18 : .18);
    const counter=server-Math.min(width*.12,18*scale);
    const entry={finish,time,size:v.group.size,id:v.id,lane,counter,
      parallel:lines.length>1, ahead:line.slice(-8).filter(p=>p.finish>time)};
    if (current) v.atCounter=entry;
    else v.join=entry;
    if (finish+advanceTime < clock) continue;
    line.push(entry);
    entries.push(entry);
  }
  return entries;
}

// A quarter turn toward lane 3, then extend left without blocking lanes 4–5.
// Each party advances over time when the preceding buyer leaves the counter.
export function queuePoint(entry, clock, scale) {
  let rank=0, spacing=0, moving=false;
  for (const previous of entry.ahead) {
    const weight=1-ease((clock-previous.finish)/advanceTime);
    if (weight>0 && weight<1) moving=true;
    rank+=weight;
    spacing+=weight*(29+offset(previous.id)*4+(previous.size-1)*10);
  }
  // The left line bends into path lane two, the right into lane three.
  // Both leave lanes four and five free, even when the tails extend left.
  const depth=entry.parallel && entry.lane===0 ? .20 : .36;
  return {
    dx:(14*Math.min(1,rank)-spacing)*scale,
    y:.12+depth*ease(rank/2)+offset(entry.id)*.032,
    moving,
  };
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
