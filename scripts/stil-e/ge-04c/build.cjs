// Technical sprite-sheet extraction and registration for the GE-04c preview.
const sharp=require('sharp');
const {join}=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=join(__dirname,'../../../species-drafts/beaver/ge-04c');
const out=join(base,'images');
fs.mkdirSync(out,{recursive:true});
const save=(img,name)=>img.webp({lossless:true}).toFile(join(out,name+'.webp'));

// Separate touching bounding boxes by connected alpha silhouettes, not rectangular cuts.
async function cells(sheet,columns){
  const {data,info:{width:w,height:h}}=await sharp(join(base,sheet+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const mask=new Uint8Array(w*h),cells=[];
  for(let i=0;i<mask.length;i++)mask[i]=data[4*i+3]>114?1:0;
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    const queue=[i];mask[i]=0;
    let left=w,right=0,top=h,bottom=0;
    for(const n of queue){
      const x=n%w,y=Math.floor(n/w);
      left=Math.min(x,left);right=Math.max(x,right);top=Math.min(top,y);bottom=Math.max(bottom,y);
      for(const m of [n-1,n+1,n-w,n+w,n-w-1,n-w+1,n+w-1,n+w+1]){
        if(mask[m]){mask[m]=0;queue.push(m)}
      }
    }
    if(queue.length<10000)continue;
    const width=right-left+1,height=bottom-top+1;
    const pixels=Buffer.alloc(width*height*4);
    for(const n of queue){
      const pos=4*((Math.floor(n/w)-top)*width+n%w-left);
      data.copy(pixels,pos,n*4,n*4+3); pixels[pos+3]=255;
    }
    const index=Math.floor((left+right)*columns/(2*w))+columns*Math.floor((top+bottom)*3/(2*h));
    assert(!cells[index]);
    cells[index]={pixels,width,height};
  }
  assert.equal(cells.filter(Boolean).length,columns*3);
  return cells;
}
const raw=(width,height)=>({raw:{width,height,channels:4}});
const from=(d,w,h)=>sharp(d,raw(w,h));
const W=64,H=48,floor=46;
const at=(x,y)=>(y*W+x)*4;
const blank=()=>Buffer.alloc(W*H*4);

async function fit(c,w,h){
  const p=await from(c.pixels,c.width,c.height).resize(w,h,{fit:'fill'}).sharpen({sigma:.65}).raw().toBuffer();
  const result=blank();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x),k=at(Math.floor((W-w)/2)+x,floor-h+y);
    if(p[i+3]<120)continue;
    p.copy(result,k,i,i+3);result[k+3]=255;
  }
  return result;
}

// Short alternating contacts. The paddle, face and upper body never bob.
function step(src,age,pale,beat){
  const d=Buffer.from(src),young=age===2;
  const [cut,left,roots]=young?[44,24,[28,32,37,41]]:[42,21,[25,32,40,47]];
  const colors=(pale?['754d46','966859','bc8972','eccbb1']:['371a16','532c23','72402a','9a4921']).map(hex=>Buffer.from(hex+'ff','hex'));
  for(let y=cut;y<H;y++)d.fill(0,at(left,y),at(0,y+1));
  for(const leg of [1,3,0,2]){
    const phase=(beat+[0,2,3,1][leg])%4;
    const dx=[1,0,-1,0][phase]*(young?2:3);
    const end=floor-1-(phase===3?1:0);
    const r=young?1:2;
    const root=roots[leg],far=leg%2;
    for(let y=cut-1;y<=end;y++){
      const cx=root+Math.round(dx*(y-cut+1)/(end-cut+1));
      for(let x=-r;x<=r+(y>=end-1?1:0);x++){
        const edge=x===-r||x===r+(y>=end-1?1:0)||y===end;
        colors[edge?0:(y===end-1?2:3)-far].copy(d,at(cx+x,y));
      }
    }
  }
  return d;
}

// Sink the same body at the shore. In deep water only the wake changes.
function water(src,w,h,depth,phase=0){
  const d=blank(),sink=Math.round(h*[0,.16,.29,.405][depth]);
  for(let y=sink;y<floor;y++)src.copy(d,at(0,y),at(0,y-sink),at(0,y-sink+1));
  let left=W,right=0;
  for(let y=floor-3;y<floor;y++)for(let x=0;x<W;x++)if(d[at(x,y)+3]){
    left=Math.min(left,x);right=Math.max(right,x);
  }
  const span=right-left+1;
  for(let i=0;i<3;i++){
    const x0=left+Math.round(span*[0,.39,.78][i])-phase;
    for(let j=0;j<Math.ceil(w*.12);j++){
      const x=x0+j,y=floor-1-(i%2);
      if(x>0&&x<W-1)d.set(j===0?[78,183,181,255]:[179,235,215,255],at(x,y));
    }
  }
  return d;
}
async function pack(frames,name){
  const cols=frames.length/2;
  const pixels=Buffer.alloc(W*H*4*frames.length);
  for(const [i,d] of frames.entries())for(let y=0;y<H;y++){
    const dst=((Math.floor(i/cols)*H+y)*cols+i%cols)*W*4;
    d.copy(pixels,dst,at(0,y),at(0,y+1));
  }
  await save(from(pixels,W*cols,H*2).resize(W*cols*3,H*6,{kernel:'nearest'}),name);
}
(async()=>{
  const [bodies,sit,lie,sleep]=await Promise.all(['../ge-03/bodies','sit','lie','sleep'].map(n=>cells(n,2)));
  for(const [i,body] of bodies.entries()){
    const age=i>>1,pale=i%2;
    const key=['','beaver-w-','beaver-cub-'][age]+(pale?'albino-':'');
    const [w,h]=[[54,27],[53,23],[35,15]][age];
    const stand=await fit(body,w,h);
    const steps=[0,1,2,3].map(beat=>step(stand,age,pale,beat));
    await pack([...steps,stand,await fit(sit[i],Math.round(w*.84),Math.round(h*1.17)),
      await fit(lie[i],w,Math.round(h*.80)),await fit(sleep[i],Math.round(w*.73),Math.round(h*.95))],key+'animation');
    await pack([...[0,1,2,3].map(n=>water(stand,w,h,3,n)),
      water(stand,w,h,1),water(stand,w,h,2)],key+'swim-animation');
  }
})();
