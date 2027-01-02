const sharp=require('sharp');
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const root=join(__dirname,'../../../species-drafts/beaver');
const assets=join(root,'ge-04/images');
async function check(file){
  const bytes=fs.readFileSync(join(assets,file));
  assert(bytes.includes(Buffer.from('VP8L')));
  const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[768,1440,4]);
  const heights=[],frames=new Set(),bounds=[];
  for(let n=0;n<40;n++){
    const frame=Buffer.alloc(192*144*4);
    let l=192,r=0,t=144,b=0;
    for(let y=0;y<144;y++){
      const index=((Math.floor(n/4)*144+y)*768+n%4*192)*4;
      data.copy(frame,y*768,index,index+768);
      for(let x=0;x<192;x++)if(data[index+x*4+3]){
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
      }
    }
    assert(l>0&&r<191&&t>0&&b<143&&b>=135&&r-l>25,file+' '+n+' '+[l,r,t,b]);
    bounds.push([r-l+1,b-t+1]);heights.push(b-t+1);
    frames.add(frame.toString('base64'));
    if(!file.includes('swim')&&n===20){
      const body=(file.startsWith('beaver-w')?'female':file.startsWith('beaver-cub')?'cub':'male')+(file.includes('albino')?'-albino':'');
      const ref=await sharp(join(root,'ge-03/images',body+'.webp')).raw().toBuffer();
      // Lossless WebP may change RGB under a fully transparent pixel.
      for(const img of [frame,ref])for(let i=0;i<img.length;i+=4)if(!img[i+3])img.fill(0,i,i+3);
      assert(frame.equals(ref),file+' stand');
    }
  }
  assert.equal(frames.size,40,file);
  if(!file.includes('swim')){
    for(const n of [20,32,33,34,35])assert(Math.abs(heights[n]/heights[20]-1)<=.08);
    for(let n=0;n<20;n+=4){
      const h=heights.slice(n,n+4).sort((a,b)=>a-b);
      assert(Math.abs((h[1]+h[2])/(2*heights[20])-1)<=.08,file+' '+n);
    }
  }else for(let i=20;i<40;i+=4)for(let k=i+1;k<i+4;k++)assert(heights[k]<heights[k-1],file+' '+k);
  return bounds;
}
(async()=>{
  const files=fs.readdirSync(assets).filter(s=>s.endsWith('.webp'));
  assert.equal(files.length,12);
  for(const name of files.filter(n=>!n.includes('albino'))){
    const alt=name.replace(/(swim-)?animation/,'albino-$&');
    const a=await check(name),b=await check(alt);
    for(let i=0;i<40;i++)for(let d=0;d<2;d++)assert(Math.abs(a[i][d]/b[i][d]-1)<.05);
    console.log(name,alt,'OK');
  }
})();
