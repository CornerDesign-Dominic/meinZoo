import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {habitatLayouts,animations} from '../habitat-layouts.js';
import {animalAnimationFrame,animalSwimDepthStage,usesSwimAtlas} from '../animal-animation.js';
import {createHabitatMotion,climbVisual,habitatDepthScale,habitatPlace} from '../habitat-motion.js';
import {enclosurePlans} from '../species-data.js';
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
test('All ten species hold a single pose without breathing loops; at most three one-way transition frames',()=>{
 for(const kind of Object.keys(animations)){
  for(const [action,target] of [['sleep',27],['lie',25],['sit',23],...Object.keys(animations[kind].actionFrames??{}).filter(a=>['graze','gnaw','drink'].includes(a)).map(a=>[a,animations[kind].actionFrames[a].frames[0]])]){
   for(const duration of [0.6,2,80])for(let row=0;row<5;row++){
    const seq=[];
    for(let i=0;i<=600;i++){
     const elapsed=duration*i/600;
     const f=animalAnimationFrame(kind,{pose:2,action,waiting:duration-elapsed,pauseDuration:duration,walkRow:row});
     if(seq.at(-1)!==f)seq.push(f);
     if(i>=200&&i<=400)assert.equal(f,target,kind+' '+action+' stable');
    }
    assert.ok(seq.length<=7,kind+' '+action+' '+seq);
    assert.ok(!seq.includes(29),kind+' breathing inactive');
    assert.equal(seq.filter(f=>f===target).length,1);
   }
  }
  for(let i=0;i<habitatLayouts[kind].placeOrder.length;i++){
   const p=habitatPlace(kind,i);
   if(p.action==='sleep')assert.equal(animalAnimationFrame(kind,p),p.treeRest?29:27);
  }
 }
});
test('Koala climbing angle follows beam and diagonal in both directions, stable scale at height',()=>{
 for(const [dx,dy] of [[0,-12],[4,-9],[8,-9],[10,0],[12,-1],[-5,-10]]){
  const a=climbVisual(dx,dy),b=climbVisual(-dx,-dy);
  assert.equal(a.climbSurface,b.climbSurface);assert.ok(Math.abs(a.climbAngle-b.climbAngle)<1e-8);
  assert.ok(Math.abs(a.climbAngle)<=90);
 }
 const h=habitatLayouts.koala, surfaces=new Set(), seen=new Set();
 for(const count of [1,enclosurePlans.koala.max])for(let seed=1;seed<=5;seed++){
  const m=createHabitatMotion('koala',count,rng(seed));
  for(let i=0;i<18000;i++){
   m.update(.1);
   for(const a of m.animals){
    if(a.climb==null)continue;
    const {x,y,toX,toY,depthFrom,depthTo}=a.leg;
    const v=climbVisual(toX-x,(toY-y)*2/3);
    assert.equal(a.climbSurface,v.climbSurface);assert.equal(a.climbAngle,v.climbAngle);assert.equal(a.lift||0,0);
    if(depthFrom===depthTo)assert.equal(habitatDepthScale(a.depthY),habitatDepthScale(depthFrom));
    surfaces.add(a.climbSurface);
    if(v.climbSurface==='grip'&&Math.abs(v.climbAngle)>20)surfaces.add('diagonal');
    seen.add([a.node,a.leg.end].sort().join(':'));
   }
  }
 }
 assert.deepEqual([...surfaces].sort(),['beam','diagonal','grip']);
 assert.ok(h.climbEdges.every(edge=>seen.has([...edge].sort().join(':'))));
});
test('Three wet stages and dry lip switch to the correct atlas; a resting swimmer does not flicker',()=>{
 for(let row=0;row<5;row++)for(const depth of [0,1,2,3]){
  const p={pose:0,facing:1,walkDistance:0,walkRow:row,swim:{phase:'float',depth,elapsed:0}};
  const f=animalAnimationFrame('beaver',p);
  assert.equal(animalSwimDepthStage(p),depth);
  assert.equal(usesSwimAtlas(p),depth>0);
  for(let elapsed=0;elapsed<5;elapsed+=.05){
   p.swim.elapsed=elapsed;assert.equal(animalAnimationFrame('beaver',p),f);
  }
  if(depth>0)assert.equal(f,[20,24,32,28,36][row]+depth);
 }
});
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
function atlasBounds(file){
 const r=spawnSync(decoder,[file,'-alpha','extract','-depth','8','gray:-'],{maxBuffer:2e6});
 assert.equal(r.status,0);assert.equal(r.stdout.length,768*1440);
 return Array.from({length:40},(_,i)=>{
  let minX=192,minY=144,maxX=-1,maxY=-1;
  for(let y=0;y<144;y++)for(let x=0;x<192;x++){
   if(r.stdout[(Math.floor(i/4)*144+y)*768+(i%4)*192+x]<128)continue;
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  return {h:maxY-minY+1,w:maxX-minX+1,bottom:maxY};
 });
}
const med=a=>{a=[...a].sort((a,b)=>a-b);return(a[1]+a[2])/2};
test('Tiger all six atlases: directional walking median height within 8%; standing within 8%; no foot-anchor jump',{skip:!decoder},()=>{
 const dir=new URL('../species/tiger/images/',import.meta.url);
 const files=readdirSync(dir).filter(n=>n.endsWith('animation.webp'));assert.equal(files.length,6);
 for(const name of files){
  const f=atlasBounds(new URL(name,dir).pathname);
  const base=med(f.slice(0,4).map(b=>b.h));
  for(let row=0;row<5;row++){
   const q=f.slice(row*4,row*4+4);
   assert.ok(Math.abs(med(q.map(b=>b.h))/base-1)<=.08,name+' row '+row);
   assert.ok(Math.max(...q.map(b=>b.bottom))-Math.min(...q.map(b=>b.bottom))<=3,name+' anchor in gait');
  }
  for(const i of [32,33,34,35])assert.ok(Math.abs(f[i].h/f[20].h-1)<=.08,name+' stand '+i);
 }
});
test('All ten habitats retain minimum and maximum population motion without double reservations',()=>{
 for(const kind of Object.keys(habitatLayouts)){
  const h=habitatLayouts[kind];
  for(const count of [enclosurePlans[kind].min,enclosurePlans[kind].max])for(let seed=1;seed<=3;seed++){
   const m=createHabitatMotion(kind,count,rng(seed));
   m.animals.forEach((a,i)=>a.juvenile=i>=2);
   for(let i=0;i<6000;i++){
    m.update(.1);
    const reserved=m.animals.map(a=>a.place).filter(Boolean);
    assert.equal(reserved.length,new Set(reserved).size);
    for(const a of m.animals){
     const f=animalAnimationFrame(kind,a);
     assert.ok(Number.isInteger(f)&&f>=0&&f<40);
     assert.ok(a.x>=5&&a.x<=95&&a.y>=0&&a.y<h.glassTop+.1,kind+' position');
    }
   }
  }
 }
});
