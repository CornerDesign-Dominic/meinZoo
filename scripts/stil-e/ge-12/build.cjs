// Technical sprite-sheet extraction and registration for the GE-12 preview.
const sharp=require('sharp');
const {join}=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=join(__dirname,'../../../species-drafts/ibex/ge-12');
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
async function terrain(){
  const src=await sharp(join(base,'habitat.webp')).resize(960,640).raw().toBuffer();
  const dest=Buffer.alloc(src.length);
  const tent=(x,w)=>Math.max(0,1-Math.abs(x)/w);
  // Register the lower grass shelf, toe and glass to existing waypoints.
  for(let y=0;y<629;y++)for(let x=0;x<960;x++){
    const u=x/9.6,v=y/6.4;
    const dx=4.3*tent(u-44,21)*tent(v-47.5,16);
    const dy=-1.55*tent(u-54,9)*tent(v-51.8,4)+1.85*tent(v-55.8,6)*tent(u-58,25)
      -1.6*tent(u-48,12)*tent(v-35.6,7)+1.7*tent(v-81.3,18);
    const idx=4*(Math.min(639,Math.round(y*640/629+dy*6.4))*960+Math.round(x-dx*9.6)),o=4*(y*960+x);
    if(src[idx+3]<(y<335?246:160))continue;
    for(let k=0;k<3;k++)dest[o+k]=Math.min(255,Math.round(src[idx+k]/8)*8);
    dest[o+3]=255;
  }
  await save(from(dest,960,640),'habitat');
}
const walk=require('./gait.cjs');
async function render(src,width,height){
  const crop=await src.resize(width,height,{fit:'fill'}).raw().toBuffer();
  const d=Buffer.alloc(96*72*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const j=4*(y*width+x);
    if(crop[j+3]<120)continue;
    const k=4*((y+69-height)*96+x+Math.floor((96-width)/2));
    crop.copy(d,k,j,j+3);d[k+3]=255;
  }
  return d;
}
async function atlas(age,albino,cell,poses){
  const suffix=albino?'-albino':'',label=['male','female','cub'][age]+suffix;
  const name=['','ibex-w-','ibex-cub-'][age]+(albino?'albino-':'')+'animation';
  const sw=[124,112,90][age],sh=[120,104,86][age];
  const master=await from(cell.pixels,cell.width,cell.height).resize(sw*3,sh*3,{fit:'fill'}).extend({left:288-sw*1.5,right:288-sw*1.5,top:411-sh*3,bottom:21,background:'#0000'}).png().toBuffer();
  await sharp(master).webp({lossless:true}).toFile(join(base,label+'.webp'));
  const neutral=await sharp(master).resize(96,72).raw().toBuffer();
  for(let j=3;j<neutral.length;j+=4){
    if(neutral[j]<120)neutral.fill(0,j-3,j+1);else neutral[j]=255;
  }
  const frames=[0,1,2,3].map(beat=>walk(neutral,age,albino,beat));
  frames.push(neutral);
  // Same registered size for normal and albino, with extra reach in flight.
  const dimensions=[[[61,49],[69,35],[74,51]],[[55,39],[62,26],[69,44]],[[45,31],[51,21],[56,36]]][age];
  for(const [i,c] of poses.entries())frames.push(await render(from(c.pixels,c.width,c.height),...dimensions[i]));
  const tiles=[];
  for(const [i,d] of frames.entries()){
    const input=await from(d,96,72).resize(192,144,{kernel:'nearest'}).png().toBuffer();
    tiles.push({input,left:i%4*192,top:Math.floor(i/4)*144});
    if(i===4){
      await save(sharp(input),label);
      if(!age&&!albino)await save(sharp(input),'pose-0');
    }
  }
  await save(sharp({create:{width:768,height:288,channels:4,background:'#0000'}}).composite(tiles),name);
}
(async()=>{
  await terrain();
  const portraits=await cells('portraits',4);
  for(const [i,c] of portraits.entries()){
    const name=(i%4<2?'m':'w')+'-'+['juvenile','adult','senior'][i>>2]+(i%2?'-albino':'');
    const size=i<4?159:181;
    const sprite=await from(c.pixels,c.width,c.height).resize(size,size,{fit:'contain',background:'#0000'}).png().toBuffer();
    const left=Math.floor((192-size)/2);
    await save(sharp(sprite).extend({left,right:192-size-left,top:187-size,bottom:5,background:'#0000'}),name);
    if(name==='m-adult')fs.copyFileSync(join(out,name+'.webp'),join(out,'wiki.webp'));
  }
  const forms=await cells('bodies',2);
  const poses=await Promise.all(['lie','sleep','leap'].map(name=>cells(name,2)));
  for(const [i,c] of forms.entries())await atlas(i>>1,i%2,c,poses.map(sheet=>sheet[i]));
})();
