import { arrival } from './tours.js';
export const visitorConfig = Object.freeze({lanes:4,referenceHeight:75});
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
const groupIsStanding = group => group.state === 'watch';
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
  return {
    id, x, y: laneY(lane), lane,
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
function position(v) {
  const g=v.group;
  const route=g.route??[];
  const index=(g.cursor??0)-1;
  const id=route[index];
  const exit = index+1 >= route.length && g.extensions ? exitSegment(g,clock,width,panelWidths) : null;
  if (exit?.start != null) {
    v.x = exit.left + (exit.right-exit.left)*Math.min(1,(clock-exit.start)/(exit.end-exit.start));
    v.state='walk';
    v.direction='right';
    v.y=laneY(v.lane);
    return;
  }
  const start=index<0?g.start:arrival(g,index);
  const end=index+1<route.length?arrival(g,index+1):exit?.end??g.until;
  const wait=g.waits?.[index];
  const pause=wait?.duration??(g.stops?.[id]?Math.min(9000,(end-start)*.55):0);
  const left=panels.get(id)??width*(index+1)/(route.length+1);
  const right=exit?.right??panels.get(route[index+1])??width*(index+2)/(route.length+1);
  const fraction=Math.min(1,Math.max(0,(clock-start-pause)/(end-start-pause)));
  v.x=left+(right-left)*fraction;
  if(wait && clock<start+pause) {
    const ahead=Math.max(0,Math.ceil((start+pause-clock)/wait.service)-1);
    v.x-=ahead*32*scale;
  }
  v.state=pause && clock<start+pause?'watch':'walk';
  v.direction=right>=left?'right':'up';
  v.y=v.state==='watch' ? .18+v.lane*.055:laneY(v.lane);
}

function draw() {
  if (!layer || !track?.isConnected) return;
  const left = scroll.scrollLeft - 120 * scale;
  const right = scroll.scrollLeft + scroll.clientWidth + 120 * scale;
  const visible = new Set();
  for (const v of visitors) {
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
  clock+=dt*1000;
  for (const v of visitors) {
    const nextBlend = v.state === 'walk' || v.state === 'leave-stand' ? 0 : 1;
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
  draw();
}
