// Project the saved admission ledger onto the visible part of the zoo path.
import { concessions } from './balance.js';
export const visitorConfig = Object.freeze({
  lanes: 4, referenceHeight: 75,
  pointSpacing: 84, watchMin: 5, watchMax: 15, serviceMin: 3, serviceMax: 5,
  queueSize: 5, standDepartureDistance: 58, purchase: Object.fromEntries(Object.entries(concessions).map(([key,v])=>[key,v.demand]))
});
const C = visitorConfig;
// The shared 4×4 atlas contains side, rear three-quarter, front three-quarter and rear idle rows.
const spriteRows = { right: 0, up: 1, down: 2, standing: 3 };
const spritePositions = ['0%', '33.3333%', '66.6667%', '100%'];
const random = (a,b) => a + Math.random()*(b-a);
const laneY = lane => .22 + lane*.19;
const randomLane = () => Math.floor(Math.random()*C.lanes);
const looks = {
  woman: ['woman-amber', 'woman-red', 'woman-green'],
  man: ['man-green', 'man-blue', 'man-rust'],
  childA: ['child-berry', 'child-mint'],
  childB: ['child-blue', 'child-gold'],
};
const formationOptions = [
  { name: 'family', types: ['man', 'child', 'woman'], weight: 4 },
  { name: 'child', types: ['child'], weight: 2 },
  { name: 'children', types: ['childA', 'childB'], weight: 3 },
  { name: 'parents', types: ['man', 'woman'], weight: 2 },
  { name: 'woman', types: ['woman'], weight: 3 },
  { name: 'man', types: ['man'], weight: 3 },
  { name: 'couple', types: ['adult', 'adult'], weight: 3 },
  { name: 'parent-child', types: ['adult', 'child'], weight: 3 },
];
const pick = values => values[Math.floor(Math.random() * values.length)];
const groupIsStanding = group => group.state === 'watch' || (group.state === 'queue' && group.arrived);
const visitors = [];
let buildings = [], width = 0, scale = 1, layer = null, track = null, scroll = null;
let last = 0, frame = 0, pathHeight = 1;
const nodes = new Map();
const reserved = new Map();
const queues = new Map();
const motion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function release(v) {
  if(v.point) reserved.delete(v.point.key);
  if(v.queue) {
    const q=queues.get(v.queue);
    const index = q?.members.indexOf(v.id) ?? -1;
    if (index >= 0) {
      q.members.splice(index, 1);
      if (index === 0) q.remaining = 0;
    }
  }
  v.point=null; v.queue=null; v.arrived=false;
}
function spawn(x, {id, size, until}) {
  const options = formationOptions.filter(({ types }) => types.length === size);
  let roll = random(0, options.reduce((total, option) => total + option.weight, 0));
  const formation = options.find(option => (roll -= option.weight) < 0);
  const members = [];
  let speed = 0;
  for (const [index, type] of formation.types.entries()) {
    const role = type === 'adult' ? pick(['woman', 'man']) : type === 'child' ? pick(['childA', 'childB']) : type;
    const look = pick(looks[role].filter(key => members.every(member => member.look !== key)));

    members.push({
      look, shift: index - (formation.types.length - 1) / 2,
      phase: Math.random(), stride: role.startsWith('child') ? random(.76, .95) : random(.92, 1.12),
    });
  }
  const lane = randomLane();
  return {
    id, until, x, y: laneY(lane), lane, speed,
    state: 'walk', direction: 'right', formation: formation.name, members, standingBlend: 0,
    seen: new Set(), bought: new Set(), timer: 0, point: null, queue: null, arrived: false,
  };
}
function continueWalk(v) {
  release(v); v.state='walk'; v.lane=randomLane(); v.timer=0;
}
function choose(v,b) {
  v.seen.add(b.id);
  if(b.type==='pen') {
    if(!b.appeal || Math.random()>=.1+.8*b.appeal/(b.appeal+100)) return;
    const free=b.points.filter(p=>p.x>=v.x && !reserved.has(p.key));
    if(!free.length)return;
    const p=free[Math.floor(Math.random()*free.length)];
    reserved.set(p.key,v.id);v.point=p;v.state='approach';return;
  }
  if(v.bought.has(b.kind)||Math.random()>=(C.purchase[b.kind]||0))return;
  let q=queues.get(b.id);
  if(!q){q={members:[],remaining:0};queues.set(b.id,q);}
  if(q.members.length>=C.queueSize)return;
  // Do not move backwards to join the queue.
  if(b.queue[q.members.length].x<v.x)return;
  q.members.push(v.id);v.bought.add(b.kind);v.queue=b.id;v.state='queue';
}
function move(v,x,y,dt) {
  const dx=x-v.x, dy=(y-v.y)*pathHeight;
  const distance=Math.hypot(dx,dy);
  if(distance>.1) v.direction=Math.abs(dy)>Math.abs(dx)*.24 ? (dy<0?'up':'down') : 'right';
  const step=v.speed*scale*dt;
  if(distance<=step || distance<.1){v.x=x;v.y=y;return true;}
  v.x+=dx*step/distance;v.y+=dy*step/distance/pathHeight;return false;
}
let clock = 0;
function tick(dt) {
  clock += dt * 1000;
  for(const v of visitors) {
    const seconds = Math.max(.1, (v.until-clock)/1000);
    // Keep scheduled departures even after a stop, rotation or a long queue.
    if (seconds < 6 && v.state !== 'walk') continueWalk(v);
    v.speed = Math.max(0, width - v.x) / scale / seconds;
    if(v.state==='watch'){
      v.timer-=dt;if(v.timer<=0)continueWalk(v);
    }else if(v.state==='approach'){
      if(move(v,v.point.x,v.point.y,dt)){v.state='watch';v.timer=random(C.watchMin,C.watchMax);}
    }else if(v.state==='queue'){
      const b=buildings.find(b=>b.id===v.queue),q=queues.get(v.queue);
      const index=q?.members.indexOf(v.id)??-1;
      if(!b||index<0){continueWalk(v);continue;}
      v.arrived=move(v,b.queue[index].x,b.queue[index].y,dt);
    }else if(v.state==='leave-stand'){
      const step=Math.min(v.departureDistance, v.speed*dt);
      v.direction='right';
      v.x+=step*scale;
      v.departureDistance-=step;
      if(v.departureDistance<=0)continueWalk(v);
    }else{
      const old=v.x;
      const step=v.speed*scale*dt;
      const dy=laneY(v.lane)-v.y;
      const laneStep=Math.min(Math.abs(dy), .65*step/pathHeight);
      move(v,v.x+step,v.y+Math.sign(dy)*laneStep,dt);
      for(const b of buildings){
        if(seconds>6&&!v.seen.has(b.id)&&v.x>=b.start && old<=b.end){choose(v,b);if(v.state!=='walk')break;}
      }
    }
  }
  for(const q of queues.values()){
    if(!q.members.length){q.remaining=0;continue;}
    const v=visitors.find(v=>v.id===q.members[0]);
    if(!v||!v.arrived)continue;
    if(!q.remaining)q.remaining=random(C.serviceMin,C.serviceMax);
    q.remaining-=dt;
    if(q.remaining<=0){
      release(v);
      v.state='leave-stand';
      v.departureDistance=C.standDepartureDistance;
    }
  }
}
function draw() {
  if (!layer || !track?.isConnected) return;
  const left = scroll.scrollLeft - 120 * scale;
  const right = scroll.scrollLeft + scroll.clientWidth + 120 * scale;
  const visible = new Set();
  for (const v of visitors) {
    if (v.x < left || v.x > right) continue;
    visible.add(v.id);
    let group = nodes.get(v.id);
    if (!group) {
      group = document.createElement('div');
      group.className = 'sim-visitor-group';
      group.dataset.visitorGroup = v.id;
      group.dataset.visitorFormation = v.formation;
      for (const member of v.members) {
        const node = document.createElement('span');
        node.className = 'sim-visitor';
        node.dataset.look = member.look;
        group.append(node);
      }
      nodes.set(v.id, group);
      layer.append(group);
    }
    if (group.dataset.visitorState !== v.state) group.dataset.visitorState = v.state;
    group.style.transform = 'translate3d(' + v.x + 'px,' + (v.y * pathHeight) + 'px,0)';
    group.style.zIndex = String(1 + Math.round(v.y * 100));
    const standing = groupIsStanding(v);
    const row = spriteRows[standing ? 'standing' : v.direction];
    for (const [index, member] of v.members.entries()) {
      const node = group.children[index];
      const step = standing ? 0 : Math.floor(member.phase * 4);
      const position = spritePositions[step] + ' ' + spritePositions[row];
      if (node.style.backgroundPosition !== position) node.style.backgroundPosition = position;
      const x = member.shift * (25 + 10 * v.standingBlend) * scale;
      const y = member.shift * 4 * (1 - v.standingBlend) * scale;
      node.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-100%)';
    }
  }
  for (const [id, node] of nodes) {
    if (visible.has(id)) continue;
    node.remove();
    nodes.delete(id);
  }
}

function loop(now) {
  frame = requestAnimationFrame(loop);
  const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
  last = now;
  if (document.hidden || motion || !track?.isConnected) return;
  tick(dt);
  for (const v of visitors) {
    const nextBlend = v.state === 'walk' || v.state === 'leave-stand' ? 0 : 1;
    const step = Math.min(Math.abs(nextBlend - v.standingBlend), dt * 3);
    v.standingBlend += Math.sign(nextBlend - v.standingBlend) * step;
    if (groupIsStanding(v)) continue;
    for (const member of v.members) member.phase = (member.phase + dt / member.stride) % 1;
  }
  draw();
}

export function attachVisitors(root,zoo){
  const next=root.querySelector('.pixel-track');
  if (!next) {
    track = null;
    layer = null;
    nodes.clear();
    return;
  }
  if (track !== next) nodes.clear();
  track=next;scroll=root.querySelector('.pixel-scroll');layer=track.querySelector('.visitor-layer');
  if(!layer)return;
  const oldWidth=width, oldScale=scale;
  pathHeight=track.querySelector('.pixel-path').offsetHeight||1;
  scale=(parseFloat(getComputedStyle(layer).fontSize)||C.referenceHeight)/C.referenceHeight;
  width=track.clientWidth;
  const previous=new Map(buildings.map(b=>[b.id,b]));
  const nextBuildings=[];
  for(const panel of track.querySelectorAll('[data-visitor-type]')){
    const id=panel.dataset.id, start=panel.offsetLeft, w=panel.offsetWidth;
    const b={id,start,end:start+w,type:panel.dataset.visitorType,kind:panel.dataset.visitorKind,appeal:Number(panel.dataset.visitorAppeal)||0,points:[],queue:[]};
    const n=Math.max(1,Math.floor(w/(C.pointSpacing*scale)));
    for(let lane=0;lane<C.lanes;lane++)for(let i=0;i<n;i++){
      const jitter=Math.sin(Number(id)*17+lane*11+i*23)*.23;
      b.points.push({key:id+':'+lane+':'+i,x:start+w*(i+.5+jitter)/n,y:laneY(lane)});
    }
    if (b.type === 'stand') {
      // One row per group, centered on the counter and stretching back across the path.
      const spacing = (laneY(C.lanes - 1) - laneY(0)) / (C.queueSize - 1);
      for (let i = 0; i < C.queueSize; i++) b.queue.push({ x: start + w / 2, y: laneY(0) + i * spacing });
    }
    nextBuildings.push(b);
  }
  buildings=nextBuildings;
  const current=new Map(buildings.map(b=>[b.id,b]));
  for(const v of visitors){
    const old=previous.get(v.queue||v.point?.key.split(':')[0])||[...previous.values()].find(b=>v.x>=b.start&&v.x<=b.end);
    const b=old&&current.get(old.id);
    if(old&&b&&(old.start!==b.start||old.end!==b.end))v.x=b.start+(v.x-old.start)/(old.end-old.start)*(b.end-b.start);
    else if(!old&&oldWidth&&oldScale!==scale)v.x*=scale/oldScale;
    if(v.point){const p=b?.points.find(p=>p.key===v.point.key);if(p)v.point=p;else continueWalk(v);}
    if(v.queue&&!current.has(v.queue))continueWalk(v);
  }
  syncVisitors(zoo);
  if (!frame) frame = requestAnimationFrame(loop);
}

export function syncVisitors(zoo) {
  if (!track?.isConnected) return;
  const jump = Math.abs(zoo.time - clock) > 2500;
  clock = zoo.time;
  const active = new Map(zoo.gate.groups.map(group => [group.id, group]));
  for (let i=visitors.length-1;i>=0;i--) {
    const v = visitors[i];
    if (jump || !active.has(v.id)) {
      release(v);
      visitors.splice(i,1);
      nodes.get(v.id)?.remove();
      nodes.delete(v.id);
    } else active.delete(v.id);
  }
  for (const group of active.values()) {
    const fraction = Math.max(0,(clock-group.start)/(group.until-group.start));
    const visitor = spawn(24*scale + (width-48*scale)*fraction, group);
    for (const b of buildings) if (b.end < visitor.x) visitor.seen.add(b.id);
    visitors.push(visitor);
  }
  draw();
}
