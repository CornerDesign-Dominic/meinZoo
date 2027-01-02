const sharp=require('sharp');
const fs=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const assets=join(__dirname,'../../../species-drafts/ibex/ge-12/images');
const seen=new Set();
function visible(buf){for(let i=0;i<buf.length;i+=4)if(!buf[i+3])buf.fill(0,i,i+3)}

async function check(file,label){
  const bytes=fs.readFileSync(join(assets,file+'.webp'));
  assert(bytes.includes(Buffer.from('VP8L')));
  const {width,height,channels}=await sharp(bytes).metadata();
  assert.deepEqual([width,height,channels],[768,288,4]);
  const stand=await sharp(join(assets,label+'.webp')).raw().toBuffer();
  visible(stand);
  const bounds=[];
  for(let n=0;n<8;n++){
    const frame=await sharp(bytes).extract({left:n%4*192,top:Math.floor(n/4)*144,width:192,height:144}).raw().toBuffer();
    visible(frame);
    let l=192,r=0,t=144,b=0;
    for(let i=0;i<frame.length;i+=4)if(frame[i+3]){
      const x=i/4%192,y=Math.floor(i/768);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    assert(l>0&&r<191&&t>0&&b<143&&b>=135&&r-l>25,file+' '+n+' '+[l,r,t,b]);
    bounds.push([r-l+1,b-t+1]);
    const hash=createHash('sha256').update(frame).digest('hex');
    assert(!seen.has(hash),file+' duplicate '+n);
    seen.add(hash);
    if(n===4)assert(frame.equals(stand));
    if(n<4)assert(frame.subarray(0,104*768).equals(stand.subarray(0,104*768)),file+' changed torso');
  }
  for(const size of bounds.slice(0,4))assert.equal(size[1],bounds[4][1]);
  return bounds;
}
(async()=>{
  for(const [prefix,label] of [['','male'],['ibex-w-','female'],['ibex-cub-','cub']]){
    const a=await check(prefix+'animation',label),b=await check(prefix+'albino-animation',label+'-albino');
    for(let i=0;i<8;i++)for(let d=0;d<2;d++)assert(Math.abs(a[i][d]/b[i][d]-1)<.05);
    console.log(label,'OK');
  }
  assert.equal(seen.size,48);
  console.log('48 unique images, matching standing and walking bodies');
})();
