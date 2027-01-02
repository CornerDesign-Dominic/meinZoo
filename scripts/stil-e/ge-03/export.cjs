// Technical sprite-sheet extraction and registration for the static GE-03 preview.
const sharp=require('sharp');
const {join}=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=join(__dirname,'../../../species-drafts/beaver/ge-03');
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
function fit({pixels,width,height},w,h,length,ground){
  const target=Math.round(length*height/width);
  const left=Math.floor((w-length)/2);
  return sharp(pixels,{raw:{width,height,channels:4}})
    .resize(length,target,{fit:'fill',kernel:'nearest'})
    .extend({top:ground-target,bottom:h-ground,left,right:w-length-left,background:'#00000000'});
}
async function terrain(){
  const raw={width:960,height:640,channels:4};
  const source=await sharp(join(base,'habitat.webp')).resize(960,640).raw().toBuffer();
  const target=Buffer.alloc(source.length);
  const clamp=x=>Math.max(0,Math.min(1,x));
  // Map the two painted shore crossings to the water lips; keep grass and rocks stable.
  for(let x=0;x<960;x++){
    const shore=8*clamp(1-Math.abs(x-547)/100)-6*clamp(1-Math.abs(x-720)/98);
    for(let y=0;y<640;y++){
      const offset=shore*clamp(1-Math.abs(y-428)/56)+4*clamp(1-Math.abs(y-534)/44);
      const n=((y-Math.round(offset))*960+x)*4,i=(y*960+x)*4;
      if(source[n+3]<128)continue;
      source.copy(target,i,n,n+3);target[i+3]=255;
    }
  }
  const {nodes,waterNodes}=require('../../../species/beaver/habitat.json');
  function water(x,y){
    const i=4*(y*960+x);
    return target[i+2]>target[i] && target[i+1]>target[i];
  }
  for(const [key,[x,y]] of Object.entries(nodes)){
    const col=Math.round(x*9.6),row=Math.round(y*6.4);
    if(key.endsWith('Lip')){
      assert(water(col,row-3)&&!water(col,row+3),key);
    }else assert.equal(water(col,row),waterNodes.includes(key),key);
  }
  await save(sharp(target,{raw}),'habitat');
}
(async()=>{
  await terrain();
  const bodies=await cells('bodies',2);
  for(const [i,cell] of bodies.entries()){
    const age=i>>1,name=['male','female','cub'][age]+(i%2?'-albino':'');
    const width=[161,159,105][age];
    await save(fit(cell,192,144,width,140),name);
    console.log(name,width,Math.round(width*cell.height/cell.width));
  }
  const portraits=await cells('portraits',4);
  for(const [i,cell] of portraits.entries()){
    const name=(i%2?'w':'m')+'-'+['juvenile','adult','senior'][i>>2]+(i%4>=2?'-albino':'');
    const length=Math.floor([163,182,182][i>>2]*Math.min(1,cell.width/cell.height));
    await save(fit(cell,192,192,length,187),name);
  }
})();
