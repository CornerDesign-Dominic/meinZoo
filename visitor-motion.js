import { processOrder } from './trading.js';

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

// A stand's sales queue counts individual orders. Its visible queue instead has
// one buyer per party. Predict acceptance before the stand is reached by running
// the same patience and capacity checks on a private copy, never on live data.
export function planLine(stand, people, clock) {
  const simulated = {kind:stand.kind, level:stand.level, queue:[...(stand.queue??[])]};
  const line = [];
  people.sort((a,b)=>a.time-b.time || a.v.id-b.v.id);
  for (const {v,time,current} of people) {
    let finish;
    if (current) {
      finish=v.segment.depart;
    } else {
      const probe = {wants:v.group.wants,until:time};
      processOrder(simulated,probe,0,time);
      if (!probe.waits) continue;
      finish=probe.until;
    }
    if (finish+advanceTime < clock) {
      // The next group no longer needs this buyer as a waypoint. The buyer
      // still needs their exact counter position until they rejoin the path.
      v.atCounter={id:v.id, ahead:[]};
      continue;
    }
    const entry = {finish, time, size:v.group.size, id:v.id, ahead:line.slice(-8)};
    if (current) v.atCounter=entry;
    else v.join=entry;
    line.push(entry);
  }
  return line;
}

const advanceTime=1700;
// A quarter turn toward lane 3, then extend left without blocking lanes 4–5.
// Each party advances over time when the preceding buyer leaves the counter.
export function queuePoint(entry, clock, scale) {
  let rank=0, spacing=0, moving=false;
  for (const previous of entry.ahead) {
    const weight=1-ease((clock-previous.finish)/advanceTime);
    if (weight>0 && weight<1) moving=true;
    rank+=weight;
    spacing+=weight*(31+offset(previous.id)*5+(previous.size-1)*15);
  }
  return {
    dx:(14*Math.min(1,rank)-spacing)*scale,
    y:.12+.36*ease(rank/2)+offset(entry.id)*.032,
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
