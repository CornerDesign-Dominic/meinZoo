const assert=require('node:assert/strict');
const sharp=require('sharp');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const seen=new Set();
async function check(prefix,wet){
  const count=wet?6:8,cols=count/2;
  const name=prefix+(wet?'swim-':'')+'animation.webp';
  const file=join(__dirname,'../../../species-drafts/beaver/ge-04c/images',name);
  const {width,height,channels}=await sharp(file).metadata();
  assert.deepEqual([width,height,channels],[192*cols,288,4]);
  const frames=[],bounds=[];
  for(let i=0;i<count;i++){
    const d=await sharp(file).extract({left:i%cols*192,top:Math.floor(i/cols)*144,width:192,height:144}).raw().toBuffer();
    let x0=192,y0=144,x1=0,y1=0;
    for(let j=0;j<d.length;j+=4){
      if(!d[j+3]){d.fill(0,j,j+3);continue}
      const x=j/4%192,y=Math.floor(j/768);
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
    }
    assert(x0>0&&x1<191&&y0>0&&y1===137,name+' '+i);
    bounds.push([x1-x0+1,y1-y0+1]);
    const id=createHash('sha256').update(d).digest('hex');
    assert(!seen.has(id),name+' duplicate '+i);
    seen.add(id);
    frames.push(d);
  }
  for(const frame of frames.slice(0,4)){
    const end=768*(wet?132:123);
    assert(frame.subarray(0,end).equals(frames[wet?0:4].subarray(0,end)),name);
  }
  if(wet)assert(bounds[4][1]>bounds[5][1]&&bounds[5][1]>bounds[0][1]);
  return bounds;
}
(async()=>{
  for(const prefix of ['','beaver-w-','beaver-cub-'])for(const wet of [false,true]){
    const a=await check(prefix,wet),b=await check(prefix+'albino-',wet);
    for(let i=0;i<a.length;i++)for(let j=0;j<2;j++)assert(Math.abs(a[i][j]/b[i][j]-1)<=.05,prefix+' '+i);
  }
  assert.equal(seen.size,84);
  const {previewFrame}=await import('./motion.js');
  const get=p=>previewFrame('beaver',p);
  for(const action of ['stand','sit','lie','sleep','gnaw','groom','float']){
    const frames=new Set();
    for(let i=0;i<500;i++)frames.add(get({action,pose:1,travelSeconds:i/100,waiting:5-i/100,
      swim:action==='float'?{phase:'float',depth:3}:null}));
    assert.equal(frames.size,1);
  }
  for(const depth of [0,1,2,3])for(let i=0;i<100;i++){
    const frame=get({pose:0,travelSeconds:i/100,swim:{phase:'swim',depth}});
    assert.equal(frame,[0,4,5,0][depth]||Math.floor(i/25));
  }
  console.log('84 unique images, 7 still states, 4 depth stages OK');
})();
