import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {habitatLayouts} from '../habitat-layouts.js';
import {habitatDepthScale} from '../habitat-motion.js';
const at=(kind,name)=>fileURLToPath(new URL('../species/'+kind+'/'+name,import.meta.url));
test('Wombat/tiger mobile factors are independent of their animal data and no filter affects their silhouettes',()=>{
 const w=readFileSync(at('wombat','style.css'),'utf8'),t=readFileSync(at('tiger','style.css'),'utf8');
 assert.match(w,/--resident-display-scale:\s*1\.25/);
 assert.doesNotMatch(t,/--resident-display-scale\s*:/);
 assert.doesNotMatch(w+t,/filter\s*:\s*(brightness|blur|drop-shadow|contrast)\(/);
 assert.equal(habitatLayouts.wombat.residentWidth,13.4);
 assert.equal(habitatLayouts.tiger.residentWidth,22.2);
});
const decoder=['magick','convert'].find(cmd=>spawnSync(cmd,['-version']).status===0);
function atlas(kind,name){
 const r=spawnSync(decoder,[at(kind,'images/'+name),'-alpha','extract','-depth','8','gray:-'],{maxBuffer:2e6});
 assert.equal(r.status,0,r.stderr.toString());assert.equal(r.stdout.length,768*1440);return r.stdout;
}
function bounds(data,i){
 const r=Math.floor(i/4),c=i%4;let x0=192,y0=144,x1=0,y1=0;
 for(let y=0;y<144;y++)for(let x=0;x<192;x++)if(data[(r*144+y)*768+c*192+x]>=128){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}
 return {w:x1-x0+1,h:y1-y0+1,bottom:y1};
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
test('Wolf male coat variants match the lateral gait and neutral stance at the same anchor',{skip:!decoder},()=>{
 const a=atlas('wolf','animation.webp'),b=atlas('wolf','albino-animation.webp');
 for(const key of ['w','h']){
  const n=mean([0,1,2,3].map(i=>bounds(a,i)[key])),al=mean([0,1,2,3].map(i=>bounds(b,i)[key]));
  assert.ok(Math.abs(al/n-1)<.05,key+' gait '+al+'/'+n);
  assert.ok(Math.abs(bounds(b,20)[key]/bounds(a,20)[key]-1)<.05,key+' stand');
 }
 for(let i=0;i<40;i++)assert.ok(Math.abs(bounds(a,i).bottom-bounds(b,i).bottom)<=2,'frame '+i);
});
test('Badger male albino stand is aligned with normal coat instead of inflated',{skip:!decoder},()=>{
 const n=bounds(atlas('badger','animation.webp'),20),al=bounds(atlas('badger','albino-animation.webp'),20);
 for(const key of ['w','h'])assert.ok(Math.abs(al[key]/n[key]-1)<.05,key);
 assert.ok(Math.abs(al.bottom-n.bottom)<=2);
});
test('390x844 PWA model has plausible and approved Wombat and tiger silhouettes',{skip:!decoder},()=>{
 const cases=[['wombat',351,1.25,47,50,30,34],['tiger',723*.82*1.17,1,102,107,72,76]];
 for(const [kind,panel,mob,minW,maxW,minH,maxH] of cases){
  const n=bounds(atlas(kind,'animation.webp'),20),factor=panel*habitatLayouts[kind].residentWidth/100*habitatDepthScale(75)*mob/192;
  assert.ok(n.w*factor>=minW&&n.w*factor<=maxW,kind+' width');
  assert.ok(n.h*factor>=minH&&n.h*factor<=maxH,kind+' height');
 }
});
