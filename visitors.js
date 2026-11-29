// Purely visual simulation; does not modify the economic game state.
export const visitorConfig = Object.freeze({
  visitorsPerFigure: 10, lanes: 4, speedMin: 15, speedMax: 22, referenceHeight: 75,
  pointSpacing: 50, watchMin: 5, watchMax: 15, serviceMin: 3, serviceMax: 5,
  queueSize: 5, purchase: {drinks:.5, food:.25, merch:.1}
});
const C = visitorConfig;
// The shared 4×4 atlas contains side, rear three-quarter, front three-quarter and rear idle rows.
const spriteRows = { right: 0, up: 1, down: 2, standing: 3 };
const spritePositions = ['0%', '33.333333%', '66.666667%', '100%'];
const random = (a,b) => a + Math.random()*(b-a);
const laneY = lane => .22 + lane*.19;
const randomLane = () => Math.floor(Math.random()*C.lanes);
const visitors = [];
let buildings = [], width = 0, scale = 1, layer = null, track = null, scroll = null;
let target = 0, nextId = 0, last = 0, frame = 0, pathHeight = 1;
const nodes = new Map();
const reserved = new Map();
const queues = new Map();
const motion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function release(v) {
  if(v.point) reserved.delete(v.point.key);
  if(v.queue) {
    const q=queues.get(v.queue);
    if(q) q.members=q.members.filter(id=>id!==v.id);
  }
  v.point=null; v.queue=null;
}
function spawn(x) {
  const lane=randomLane();
  return {id:++nextId,x,y:laneY(lane),lane,speed:random(C.speedMin,C.speedMax),state:'walk',direction:'right',
    seen:new Set(),bought:new Set(),timer:0,point:null,queue:null,phase:random(0,1)};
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
function tick(dt) {
  for(const v of visitors) {
    if(v.state==='watch'){
      v.timer-=dt;if(v.timer<=0)continueWalk(v);
    }else if(v.state==='approach'){
      if(move(v,v.point.x,v.point.y,dt)){v.state='watch';v.timer=random(C.watchMin,C.watchMax);}
    }else if(v.state==='queue'){
      const b=buildings.find(b=>b.id===v.queue),q=queues.get(v.queue);
      const index=q?.members.indexOf(v.id)??-1;
      if(!b||index<0){continueWalk(v);continue;}
      v.arrived=move(v,b.queue[index].x,b.queue[index].y,dt);
    }else{
      const old=v.x;
      // Smooth lane changes without snapping; allow overlap rather than creating traffic jams.
      move(v,v.x+v.speed*scale*dt,laneY(v.lane),dt);
      for(const b of buildings){
        if(!v.seen.has(b.id)&&v.x>=b.start && old<=b.end){choose(v,b);if(v.state!=='walk')break;}
      }
      if(v.x>width+45*scale){
        const replacement=spawn(-random(30,90)*scale);
        release(v);Object.assign(v,replacement,{id:v.id});
      }
    }
  }
  for(const [id,q] of queues){
    if(!q.members.length){q.remaining=0;continue;}
    const v=visitors.find(v=>v.id===q.members[0]);
    if(!v||!v.arrived)continue;
    if(!q.remaining)q.remaining=random(C.serviceMin,C.serviceMax);
    q.remaining-=dt;
    if(q.remaining<=0){q.remaining=0;v.arrived=false;continueWalk(v);}
  }
}
function draw(){
  if(!layer||!track?.isConnected)return;
  const left=scroll.scrollLeft-120, right=left+scroll.clientWidth+240;
  const visible=new Set();
  for(const v of visitors){
    if(v.x<left||v.x>right)continue;
    visible.add(v.id);
    let node=nodes.get(v.id);
    if(!node){
      node=document.createElement('span');
      node.className='sim-visitor';
      nodes.set(v.id,node);layer.append(node);
    }
    const standing=v.state==='watch'||(v.state==='queue'&&v.arrived);
    const index=standing?0:Math.floor(v.phase*4)%4;
    const row = spriteRows[standing ? 'standing' : v.direction];
    const position = spritePositions[index] + ' ' + spritePositions[row];
    if (node.style.backgroundPosition !== position) node.style.backgroundPosition = position;
    node.style.transform='translate3d('+v.x+'px,'+(v.y*pathHeight)+'px,0) translate(-50%,-100%)';
    node.style.zIndex=String(1+Math.round(v.y*100));
  }
  for(const [id,node] of nodes)if(!visible.has(id)){node.remove();nodes.delete(id);}
}
function loop(now){
  frame=requestAnimationFrame(loop);
  const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
  if(document.hidden||motion||!track?.isConnected)return;
  tick(dt);
  for(const v of visitors)if(v.state!=='watch'&&!(v.state==='queue'&&v.arrived))v.phase=(v.phase+dt/1.05)%1;
  draw();
}
export function attachVisitors(root,guestCount){
  const next=root.querySelector('.pixel-track');
  if(!next){track=null;layer=null;nodes.clear();return;}
  track=next;scroll=root.querySelector('.pixel-scroll');layer=track.querySelector('.visitor-layer');
  if(!layer)return;
  for(const node of nodes.values())node.remove();
  nodes.clear();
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
    // A diagonal queue fits four walking lines and avoids backwards movement.
    for(let i=0;i<C.queueSize;i++)b.queue.push({x:start+w*(.64-i*.09),y:.22+i*.14});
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
  target=Math.max(0,Math.floor(guestCount/C.visitorsPerFigure));
  while(visitors.length>target)release(visitors.pop());
  const initial=visitors.length===0;
  while(visitors.length<target){
    const x=initial?width*(visitors.length+.5)/target:-random(30,120)*scale;
    const v=spawn(x);
    for(const b of buildings)if(b.end<x)v.seen.add(b.id);
    visitors.push(v);
  }
  if(!frame)frame=requestAnimationFrame(loop);
  draw();
}
