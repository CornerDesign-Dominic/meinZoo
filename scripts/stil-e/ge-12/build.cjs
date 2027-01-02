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
const tones=['382127','542f23','71412a','91502d','ad6637','c68247','e1a563','f6cf92','ffe7bb'];
const pale=['674237','865e51','a57b65','bd9881','dab89d','ebd0b1','f8e3c9','fff1d7','fff7e2'];
const rgb=list=>list.map(x=>Buffer.from(x,'hex'));
// Register both coats against the same footprint and hoof line.
const extents=new Map();
function register(d,i,age,albino,sh){
  let x0=96,x1=0,y0=72,y1=0;
  for(let y=0;y<72;y++)for(let x=0;x<96;x++)if(d[(y*96+x)*4+3]){
    x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
  }
  const w=x1-x0+1,h=y1-y0+1,key=age*40+i;
  if(!albino)extents.set(key,[w,(i<=20||i>=32&&i<=35)?Math.max(sh/2-1,Math.min(sh/2+1,h)):h]);
  const [width,height]=extents.get(key),dest=Buffer.alloc(d.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const j=4*((y0+Math.round(y*(h-1)/(height-1)))*96+x0+Math.round(x*(w-1)/(width-1)));
    d.copy(dest,4*((y+69-height)*96+x+Math.floor((96-width)/2)),j,j+4);
  }
  return dest;
}
async function atlas(age,albino,cell){
  const suffix=albino?'-albino':'',label=['male','female','cub'][age]+suffix;
  const name=['','ibex-w-','ibex-cub-'][age]+(albino?'albino-':'')+'animation';
  const sw=[124,112,90][age],sh=[120,104,86][age];
  const master=await from(cell.pixels,cell.width,cell.height).resize(sw*3,sh*3,{fit:'fill'}).extend({left:288-sw*1.5,right:288-sw*1.5,top:411-sh*3,bottom:21,background:'#0000'}).png().toBuffer();
  await sharp(master).webp({lossless:true}).toFile(join(base,label+'.webp'));
  const poses=await sharp(join(base,'../../../species/ibex/images',name+'.webp')).resize(384,720).raw().toBuffer();
  const colors=rgb(albino?pale:tones),tiles=[];
  for(let i=0;i<40;i++){
    const l=i%4*96,t=Math.floor(i/4)*72;
    const d=Buffer.alloc(96*72*4);
    if(i===20) (await sharp(master).resize(96,72).raw().toBuffer()).copy(d);
    else for(let y=0;y<72;y++)poses.copy(d,y*384,4*((y+t)*384+l),4*((y+t)*384+l+96));
    for(let j=0;j<d.length;j+=4){
      if(d[j+3]<120){d.fill(0,j,j+4);continue}
      const [r,g,b]=d.subarray(j,j+3);
      if(i!==20){
        const lum=.3*r+.55*g+.15*b;
        const tone=Math.max(0,Math.min(8,Math.floor((lum-(albino?95:61))/(albino?20:25))));
        colors[tone].copy(d,j);
        if(albino&&r-g>47&&r-b>36)Buffer.from('b45553','hex').copy(d,j);
      }
      d[j+3]=255;
    }
    const input=await from(register(d,i,age,albino,sh),96,72).resize(192,144,{kernel:'nearest'}).png().toBuffer();
    tiles.push({input,left:l*2,top:t*2});
    if(i===20){
      await save(sharp(input),label);
      if(!age&&!albino)await save(sharp(input),'pose-0');
    }
  }
  await save(sharp({create:{width:768,height:1440,channels:4,background:'#0000'}}).composite(tiles),name);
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
  for(const [i,c] of forms.entries())await atlas(i>>1,i%2,c);
})();
