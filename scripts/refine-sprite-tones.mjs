// One-time, reproducible HD color calibration against the v208 source atlas.
// Usage: node scripts/refine-sprite-tones.mjs <v208 source directory> <destination directory>
// Never apply the grade repeatedly to already graded images. This changes RGB
// only; the precise original alpha and native 192x144 frame grids are retained.
import {spawnSync} from 'node:child_process';
import {readdirSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [source,dest]=process.argv.slice(2).map(s=>resolve(s));
if(!source||!dest||source===dest)throw new Error('Separate original and destination roots required');
const profiles={
 ibex:{normal:{edge:.40,pivot:135,shift:-3,contrast:.13,saturation:1.04},albino:{edge:.34,pivot:120,shift:2,contrast:.10,saturation:1}},
 tiger:{normal:{edge:.36,pivot:180,shift:-4,contrast:.16,saturation:1.05},albino:{edge:.34,pivot:120,shift:2,contrast:.10,saturation:1}},
 deer:{normal:{edge:.34,pivot:160,shift:-4,contrast:.10,saturation:1.03},albino:{edge:.30,pivot:120,shift:2,contrast:.10,saturation:1}},
 koala:{normal:{edge:-.16,shift:5,contrast:.10,saturation:1},albino:{edge:.23,shift:4,contrast:.10,saturation:1}},
 beaver:{albino:{edge:.30,shift:-2,contrast:.10,saturation:1}},
 wombat:{normal:{brightness:1.25,edge:0,shift:0,contrast:0,saturation:1}},
};
const W=768,H=1440,Fw=192,Fh=144,env={...process.env,MAGICK_THREAD_LIMIT:'1'};
function mag(args, input){
 const r=spawnSync('magick',args,{input,maxBuffer:12e6,env});
 if(r.status!==0)throw new Error(r.stderr.toString());
 return r.stdout;
}
function decode(file){const b=mag([file,'-depth','8','rgba:-']);if(b.length!==W*H*4)throw Error('wrong atlas '+file);return b;}
function encode(file,bytes,width,height){
 mkdirSync(dirname(file),{recursive:true});
 mag(['-size',width+'x'+height,'-depth','8','rgba:-','-define','webp:lossless=true','-define','webp:method=6','-define','webp:exact=true',file],bytes);
}
function grade(input,p){
 const result=Buffer.from(input),dist=new Float32Array(Fw*Fh);
 const sqrt2=Math.SQRT2;
 for(let r=0;r<10;r++)for(let c=0;c<4;c++){
  const off=(x,y)=>((r*Fh+y)*W+c*Fw+x)*4;
  // Interior distance (small soft band, no addition to the silhouette).
  for(let y=0;y<Fh;y++)for(let x=0;x<Fw;x++)dist[y*Fw+x]=(input[off(x,y)+3]>=128?32:0);
  for(let y=0;y<Fh;y++)for(let x=0;x<Fw;x++){
   const j=y*Fw+x;if(!dist[j])continue;
   if(x)dist[j]=Math.min(dist[j],dist[j-1]+1);
   if(y){dist[j]=Math.min(dist[j],dist[j-Fw]+1);
    if(x)dist[j]=Math.min(dist[j],dist[j-Fw-1]+sqrt2);
    if(x<Fw-1)dist[j]=Math.min(dist[j],dist[j-Fw+1]+sqrt2);}
  }
  for(let y=Fh-1;y>=0;y--)for(let x=Fw-1;x>=0;x--){
   const j=y*Fw+x;if(!dist[j])continue;
   if(x<Fw-1)dist[j]=Math.min(dist[j],dist[j+1]+1);
   if(y<Fh-1){dist[j]=Math.min(dist[j],dist[j+Fw]+1);
    if(x)dist[j]=Math.min(dist[j],dist[j+Fw-1]+sqrt2);
    if(x<Fw-1)dist[j]=Math.min(dist[j],dist[j+Fw+1]+sqrt2);}
  }
  for(let y=0;y<Fh;y++)for(let x=0;x<Fw;x++){
   const i=off(x,y);if(!input[i+3])continue;
   const l=.2126*input[i]+.7152*input[i+1]+.0722*input[i+2];
   const pivot=p.pivot?Math.max(-1,Math.min(1,(p.pivot-l)/45)):1;
   const edge=p.edge*pivot*Math.exp(-Math.max(0,dist[y*Fw+x]-1)/2.8);
   const shift=p.shift+p.contrast*(l-140);
   for(let z=0;z<3;z++){
    const base=(l+(input[i+z]-l)*p.saturation)*(p.brightness??1)+shift;
    // Light natural edges get restrained highlights, never a white outline.
    const v=edge<0?base+Math.min(-base*edge,20,Math.max(0,255-base)*.48):base*(1-edge);
    result[i+z]=Math.round(Math.max(0,Math.min(255,v)));
   }
  }
 }
 return result;
}
const checks=[];
for(const [kind,map] of Object.entries(profiles)){
 if(process.argv.length>4&&!process.argv.slice(4).includes(kind))continue;
 const folder=join('species',kind,'images');
 for(const name of readdirSync(join(source,folder)).filter(f=>/(^|-)animation\.webp$/.test(f))){
  const p=map[name.includes('albino')?'albino':'normal'];if(!p)continue;
  const src=join(source,folder,name),target=join(dest,folder,name),base=decode(src);
  const bytes=grade(base,p);encode(target,bytes,W,H);
  const check=decode(target);for(let i=3;i<base.length;i+=4)if(check[i]!==base[i])throw Error('alpha change '+target);
  checks.push({path:join(folder,name),before:readFileSync(src).length,after:readFileSync(target).length,sha:createHash('sha256').update(readFileSync(target)).digest('hex')});
  if(name==='animation.webp'){
   const tile=Buffer.alloc(Fw*Fh*4);
   for(let y=0;y<Fh;y++)check.copy(tile,y*Fw*4,((5*Fh+y)*W)*4,((5*Fh+y)*W+Fw)*4);
   encode(join(dest,folder,'pose-0.webp'),tile,Fw,Fh);
  }
  console.log(kind,name,'alpha unchanged',checks.at(-1).after);
 }
}
writeFileSync('/tmp/meinzoo-tone-export.json',JSON.stringify(checks,null,2));
