import { tourGeometry, walkSegment } from './tours.js';
import { laneY, ease, fenceOffset, queuePoint, planLine, throughLane } from './visitor-motion.js';
export const visitorConfig = Object.freeze({lanes:5,referenceHeight:75});
const C = visitorConfig;
// The shared 4×4 atlas contains side, rear three-quarter, front three-quarter and rear idle rows.
const spriteRows = { right: 0, up: 1, down: 2, standing: 3 };
const spritePositions = ['0%', '33.3333%', '66.6667%', '100%'];
const random = (a,b) => a + Math.random()*(b-a);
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
const groupIsStanding = group => group.state === 'watch' || group.state === 'queue';
const visitors = [];
let width = 0, scale = 1, layer = null, track = null, scroll = null;
let last = 0, frame = 0, pathHeight = 1;
const nodes = new Map();
const motion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function spawn(x, {id, size}) {
  const options = formationOptions.filter(({ types }) => types.length === size);
  let roll = random(0, options.reduce((total, option) => total + option.weight, 0));
  const formation = options.find(option => (roll -= option.weight) < 0);
  const members = [];
  for (const [index, type] of formation.types.entries()) {
    const role = type === 'adult' ? pick(['woman', 'man']) : type === 'child' ? pick(['childA', 'childB']) : type;
    const look = pick(looks[role].filter(key => members.every(member => member.look !== key)));

    members.push({
      look, shift: index - (formation.types.length - 1) / 2,
      phase: Math.random(), stride: role.startsWith('child') ? random(.76, .95) : random(.92, 1.12),
    });
  }
  const lane = randomLane();
  // One adult orders at the counter; the others stay alongside the buyer.
  const buyer=Math.floor(members.length/2);
  if (members[buyer].look.startsWith('child') && !members[0].look.startsWith('child')) {
    [members[buyer].look,members[0].look]=[members[0].look,members[buyer].look];
  }
  return {
    id, x, y: laneY(lane), lane, buyer, nearby:0,
    state: 'walk', direction: 'right', formation: formation.name, members, standingBlend: 0,
  };
}

const panels=new Map();
const panelWidths=new Map();

// Das bisherige Wegende bleibt beim Anbau an derselben Stelle. Auch bei
// mehreren Käufen läuft die Gruppe jeden zusätzlichen Abschnitt einzeln.
export function exitSegment(group, clock, width, panelWidths) {
  let end = group.until, right = width;
  for (let i=(group.extensions?.length ?? 0)-1; i>=0; i--) {
    const {id,duration} = group.extensions[i];
    const start = end - duration, left = right - (panelWidths.get(id) ?? 0);
    if (clock >= start) return {end, right, start, left};
    end = start;
    right = left;
  }
  return {end, right};
}
let clock=0;
let anchors=[], lines=[];
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;

// Keep the simulation independent of viewport size. Interpolate between
// measured panel centers, including partial segments after rearrangement.
function worldX(position) {
  let lo=0, hi=anchors.length-1;
  while (hi-lo>1) {
    const mid=(lo+hi)>>1;
    if (anchors[mid].at<=position) lo=mid;
    else hi=mid;
  }
  const a=anchors[lo], b=anchors[hi];
  return mix(a.x,b.x,clamp((position-a.at)/(b.at-a.at)));
}

function preparePaths(zoo) {
  const geometry=tourGeometry(zoo);
  anchors=[{at:0,x:0}];
  for (const [id,at] of geometry.centers) {
    if (panels.has(id)) anchors.push({at,x:panels.get(id)});
  }
  anchors.push({at:1,x:width});
  anchors.sort((a,b)=>a.at-b.at);

  const stands=new Map(zoo.stands.map(s=>[s.id,{stand:s,people:[]}]));
  for (const v of visitors) {
    const g=v.group;
    const s=v.segment=walkSegment(g,clock,geometry);
    const prev=g.route?.[s.index], next=g.route?.[s.index+1];
    v.from=worldX(s.from)+fenceOffset(g,prev,panelWidths.get(prev)??0);
    v.to=Math.max(v.from, worldX(s.to)+fenceOffset(g,next,panelWidths.get(next)??0));
    v.watchNext=Boolean(g.stops?.[next]);
    v.join=v.atCounter=null;
    if (s.wait) stands.get(prev)?.people.push({v,time:s.start,current:true});
    const shop=stands.get(next);
    if (shop && g.wants?.[shop.stand.kind] && !g.purchased?.[shop.stand.kind]) {
      shop.people.push({v,time:s.end,current:false});
    }
  }

  lines=[];
  for (const {stand,people} of stands.values()) {
    const center=panels.get(stand.id);
    if (!people.length || center==null) continue;
    const entries=planLine(stand,people,clock,panelWidths.get(stand.id),scale);
    let left=Infinity, right=-Infinity;
    for (const entry of entries) {
      if (entry.time>clock+3000 || entry.finish<=clock) continue;
      const counter=center+entry.counter;
      const tail=counter+queuePoint(entry,clock,scale).dx;
      left=Math.min(left,tail-(entry.size+1)*16*scale);
      right=Math.max(right,counter+45*scale);
    }
    if (left<right) lines.push({left,right});
  }

  // Shift both ends of a walk before interpolation. A right-hand buyer
  // otherwise spends the first part of the purchase still walking over.
  for (const v of visitors) {
    if (v.atCounter) v.from+=v.atCounter.counter;
    if (v.join) v.to+=v.join.counter;
    v.to=Math.max(v.from,v.to);
  }
}

function position(v) {
  const {start,depart,end}=v.segment;
  const fraction=clamp((clock-depart)/Math.max(1,end-depart));
  const raw=mix(v.from,v.to,fraction);
  let x=raw, y=throughLane(v.lane,v.id,x,lines,scale);
  let state=y>laneY(v.lane)+.01?'bypass':'walk';
  let nearby=0;
  // Adjacent small carts must leave room for both turning movements.
  const approach=Math.max(1,Math.min(92*scale,(v.to-v.from)*.48));
  if (depart>start && raw-v.from<approach) {
    const leaving=ease((raw-v.from)/approach);
    if (v.atCounter) {
      const spot=queuePoint(v.atCounter,clock,scale);
      x+=spot.dx*(1-leaving);
      y=mix(spot.y,y,leaving);
      nearby=1-leaving;
      state=clock>=depart?'leave':spot.moving?'advance':'queue';
    } else {
      y=mix(.11+.024*v.lane,y,leaving);
      state=clock>=depart?'leave':'watch';
    }
  }
  if (v.join && clock>=depart) {
    const spot=queuePoint(v.join,clock,scale);
    const stop=v.to+spot.dx;
    const blend=ease(1-(stop-raw)/approach);
    if (blend>0) {
      x=Math.max(v.from,Math.min(x,stop));
      y=mix(y,spot.y,blend);
      nearby=blend;
      state=raw<stop?'approach':spot.moving?'advance':'queue';
    }
  } else if (v.watchNext && v.to-raw<approach && clock>=depart) {
    y=mix(y,.11+.024*v.lane,ease(1-(v.to-raw)/approach));
    state='approach';
  }

  // A change in the queue forecast must never drag a family backwards
  // or make a passer-by jump lanes. A resumed tab snaps to simulation time.
  const elapsed=clock-v.sample;
  const continuous=elapsed>=-100 && elapsed<2100 && v.worldWidth===width;
  if (continuous) {
    const dt=Math.max(0,elapsed)/1000;
    x=Math.max(v.x,Math.min(x,v.x+dt*Math.max(44*scale,(v.to-v.from)*1250/Math.max(1,end-depart))));
    y=v.y+Math.max(-.55*dt,Math.min(.55*dt,y-v.y));
    if (state==='queue' && (x>v.x+.01 || Math.abs(y-v.y)>.001)) state='advance';
  }
  v.direction=state==='leave'?'down':state==='approach'||state==='advance'?'up':
    state==='bypass'&&y>v.y?'down':'right';
  v.x=x;v.y=y;v.state=state;v.nearby=nearby;
  v.sample=clock;v.worldWidth=width;
}

function draw() {
  if (!layer || !track?.isConnected) return;
  const left = scroll.scrollLeft - 120 * scale;
  const right = scroll.scrollLeft + scroll.clientWidth + 120 * scale;
  const visible = new Set();
  for (const v of visitors) {
    // At 100 enclosures, avoid animating distant groups. Use the entire
    // current segment as a guard so a scrolling camera never loses a queue.
    if (v.to < left || v.from > right) continue;
    position(v);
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
      const coin=v.group.coins?.[index];
      if(coin && clock-coin.time<1800) {
        if(node.dataset.gift!==String(coin.time)) {
          node.dataset.gift=coin.time;
          const badge=document.createElement('b');
          badge.className='visitor-gift';
          badge.textContent='+'+coin.value;
          node.replaceChildren(badge);
        }
      } else if(node.firstChild) node.replaceChildren();
      const step = standing ? 0 : Math.floor(member.phase * 4);
      const position = spritePositions[step] + ' ' + spritePositions[row];
      if (node.style.backgroundPosition !== position) node.style.backgroundPosition = position;
      const buyer=index===v.buyer && v.nearby>.5;
      if (node.hasAttribute('data-buyer')!==buyer) node.toggleAttribute('data-buyer',buyer);
      const x = mix(member.shift*(25+10*v.standingBlend),(index-v.buyer)*24,v.nearby)*scale;
      const y = mix(member.shift*4*(1-v.standingBlend),buyer?0:8,v.nearby)*scale;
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
  clock+=dt*1000;
  for (const v of visitors) {
    if (!nodes.has(v.id)) continue;
    const nextBlend = v.state==='watch' ? 1 : 0;
    const step = Math.min(Math.abs(nextBlend - v.standingBlend), dt * 3);
    v.standingBlend += Math.sign(nextBlend - v.standingBlend) * step;
    if (groupIsStanding(v)) continue;
    for (const member of v.members) member.phase = (member.phase + dt / member.stride) % 1;
  }
  draw();
}


export function attachVisitors(root,zoo) {
  const next=root.querySelector('.pixel-track');
  if(track!==next) nodes.clear();
  track=next;
  if(!track) return;
  scroll=root.querySelector('.pixel-scroll');
  layer=track.querySelector('.visitor-layer');
  if(!layer)return;
  pathHeight=track.querySelector('.pixel-path').offsetHeight||1;
  scale=(parseFloat(getComputedStyle(layer).fontSize)||C.referenceHeight)/C.referenceHeight;
  width=track.clientWidth;
  panels.clear();
  panelWidths.clear();
  for(const panel of track.querySelectorAll('[data-visitor-type]')) {
    panelWidths.set(Number(panel.dataset.id),panel.offsetWidth);
    panels.set(Number(panel.dataset.id),panel.offsetLeft+panel.offsetWidth/2);
  }
  syncVisitors(zoo);
  if(!frame) frame=requestAnimationFrame(loop);
}

export function syncVisitors(zoo) {
  if(!track?.isConnected || !layer) return;
  clock=zoo.time;
  const prior=new Map(visitors.map(v=>[v.id,v]));
  visitors.length=0;
  for(const group of zoo.gate.groups) {
    const v=prior.get(group.id)??spawn(0,group);
    v.group=group;
    visitors.push(v);
  }
  preparePaths(zoo);
  draw();
}
