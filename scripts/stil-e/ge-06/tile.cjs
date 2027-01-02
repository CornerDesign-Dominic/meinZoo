// Pack one exact repeating period of each panorama, cutting through matching
// colour clusters in the overlap rather than superimposing two tree crowns.
const sharp=require('sharp');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const out=join(__dirname,'art');
const src=process.argv[2]||out;
const save=(img,name)=>img.webp({lossless:true,effort:6}).toFile(join(out,name+'.webp'));

async function tile(name,width,height,overlap){
  const w=width+overlap;
  const pixels=await sharp(join(out,name+'-source.webp')).resize(w,height,{fit:'fill',kernel:'nearest'})
    .ensureAlpha().raw().toBuffer();
  const result=Buffer.alloc(width*height*4);
  const score=new Float64Array(height*overlap);
  const parent=new Int32Array(score.length);
  for(let y=0;y<height;y++)for(let x=0;x<overlap;x++){
    const i=y*overlap+x,a=(y*w+x)*4,b=a+width*4;
    let cost=Math.abs(pixels[a+3]-pixels[b+3])*5;
    if(pixels[a+3]||pixels[b+3])for(let c=0;c<3;c++)cost+=Math.abs(pixels[a+c]-pixels[b+c]);
    if(y){
      let best=Infinity;
      for(let d=-1;d<=1;d++)if(x+d>=0&&x+d<overlap){
        const prev=score[i-overlap+d]+Math.abs(d)*4;
        if(prev<best){best=prev;parent[i]=x+d}
      }
      cost+=best;
    }
    score[i]=cost;
  }
  let cut=0;
  const last=score.subarray((height-1)*overlap);
  for(let i=1;i<overlap;i++)if(last[i]<last[cut])cut=i;
  // Put the wrap at a continuous interior column, far from the cut.
  for(let y=height-1;y>=0;y--){
    for(let x=0;x<width;x++){
      const a=4*(y*w+x+(x<cut?width:0)),b=4*(y*width+(x+width/2)%width);
      pixels.copy(result,b,a,a+4);
    }
    cut=parent[y*overlap+cut];
  }
  await save(sharp(result,{raw:{width,height,channels:4}}),name);
}
async function check(name){
  const {data,info:{width:w,height:h}}=await sharp(join(out,name+'.webp')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Compare the actual wrapping column to all interior steps, including alpha.
  const steps=[];
  for(let x=0;x<w;x++){
    let sum=0;
    for(let y=0;y<h;y++){
      const a=(y*w+x)*4,b=(y*w+(x+1)%w)*4;
      for(let c=0;c<4;c++)sum+=Math.abs(data[a+c]-data[b+c]);
      if(name!=='trees'||y===h-1)assert.equal(data[a+3],255);
    }
    steps.push(sum/(h*4));
  }
  const edge=steps.at(-1),limit=steps.sort((a,b)=>a-b)[Math.floor(w*.95)];
  console.log(name,w,h,edge.toFixed(2),limit.toFixed(2));
  assert(edge<=limit);
}
(async()=>{
  if(process.argv[2])for(const [name,w,h] of [['sky',1024,352],['trees',896,288],['trail',384,104],['flowers',384,128],['plot',384,256]]){
    const original=sharp(join(src,name+'.png')).ensureAlpha();
    const p=await original.resize(w,h,{fit:'fill'}).raw().toBuffer();
    for(let i=0;i<p.length;i+=4){
      if(p[i+3]<128)p.fill(0,i,i+4);
      else p[i+3]=255;
    }
    await save(await sharp(p,{raw:{width:w,height:h,channels:4}}).png({palette:true,colours:96,dither:0})
      .toBuffer().then(buf=>sharp(buf)),name==='plot'?name:name+'-source');
  }
  await tile('sky',900,352,124);
  await tile('trees',774,288,122);
  await tile('trail',320,104,64);
  await save(sharp(join(out,'flowers-source.webp')).trim({threshold:8}),'flowers');
  for(const name of ['sky','trees','trail'])await check(name);
})();
