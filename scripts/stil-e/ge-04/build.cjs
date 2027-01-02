const sharp=require('sharp');
const {join}=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=join(__dirname,'../../../species-drafts/beaver/ge-04');
const out=join(base,'images');
fs.mkdirSync(out,{recursive:true});
const save=(img,name)=>img.webp({lossless:true}).toFile(join(out,name+'.webp'));
const W=192,H=144,ground=140;
const clamp=t=>Math.max(0,Math.min(1,t));
const empty=()=>Buffer.alloc(W*H*4);
const raw={width:W,height:H,channels:4};
const at=(x,y)=>(y*W+x)*4;
const palette=[[68,40,36],[109,69,55],[159,110,85],[199,151,115],[228,189,148],[247,219,179],[255,239,205],[255,249,228]];
function coat(p,albino){
  if(!albino)return;
  for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    if(!p[i+3]||b>r||g>r)continue;
    const t=Math.min(6.99,Math.max(0,(r*.58+g*.32+b*.1-23)/23));
    const k=Math.floor(t);
    for(let c=0;c<3;c++)p[i+c]=Math.round(palette[k][c]*(1-t+k)+palette[k+1][c]*(t-k));
    if(r-g<29 && r<120){p[i]=Math.min(233,p[i]+25);p[i+2]=Math.min(218,p[i+2]+13)}
  }
}
async function extract(sheet,water){
  const ans=[];
  for(let i=0;i<(water?10:12);i++){
    const col=i%(water?2:4),row=Math.floor(i/(water?2:4));
    const y=water?[0,240,435,625,817,1024]:[0,341,682,1024],width=water?768:384;
    const rect={left:width*col,top:y[row],width,height:y[row+1]-y[row]};
    const img=await sharp(join(base,sheet+'.webp')).extract(rect).png().toBuffer();
    ans.push(await sharp(img).trim({threshold:8,background:'#00000000'}).png().toBuffer());
  }
  return ans;
}
async function frame(src,w,h,albino){
  const p=await sharp(src).resize(w,h,{fit:'fill',kernel:'mitchell'}).ensureAlpha().raw().toBuffer();
  const result=empty();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x),j=at(Math.floor((W-w)/2)+x,ground-h+y);
    if(p[i+3]<120)continue;
    p.copy(result,j,i,i+3);result[j+3]=255;
  }
  coat(result,albino);
  return result;
}
// At each contact, advance the planted paw backwards relative to the moving torso.
// Opposite pairs use half-cycle offsets. The paddle sweeps independently.
function sideBounds(row,w,v,cuts){
  if(row!==0)return cuts;
  // Diagonal contours at the inner ankles, measured on the three GE-03 poses.
  if(w===105)return [.32,.505,.61,.785-v*.3];
  return [.31,.51-v*.32,.63-v*.3,.79-v*.34];
}
function stride(src,row,w,h,phase){
  const dst=empty(),left=Math.floor((W-w)/2);
  // Feet have separate support/swing phases. Push whole strips forward so a
  // bending leg never samples another paw or leaves a seam at the belly.
  const cuts=[[.31,.48,.60,.75],[.30,.52,.65,.82],[.28,.72],[.41,.7],[.50]][row];
  const order=[[4,0,2,2,0],[4,0,2,2,0],[0,4,2],[4,0,2],[0,2]][row];
  const reach=[8,6,0,5,0][row],amplitude=[1,.5,1,.5];
  for(let y=ground-h;y<ground;y++){
    const v=(ground-y)/h;
    const weight=clamp((.29-v)/.21);
    for(let x=0;x<W;x++){
      const i=at(x,y);
      if(!src[i+3])continue;
      const u=(x-left)/w;
      const bounds=sideBounds(row,w,v,cuts);
      const group=order[bounds.filter(c=>u>=c).length];
      let dx=0,dy=0;
      if(group===4){
        const tail=clamp((.49-v)*3)*clamp((row===2?.55-v:.43-u)*4);
        if(row===2)dx=[0,3,0,-3][phase]*tail;
        else dy=-[1,2,3,2][phase]*tail;
      }else if(v<.29){
        const step=(phase+group)%4;
        dx=weight*reach*[1,-1,-.8,.8][step];
        dy=-weight*Math.min(6,h*.09)*[0,0,1,.65][step];
      }else{
        dy=-clamp((v-.29)*3)*amplitude[phase]*[0,2,0,2][phase];
      }
      const xx=x+Math.round(dx),yy=y+Math.round(dy);
      const n=at(xx,yy);
      src.copy(dst,n,i,i+4);
      if(y>0 && src[i-W*4+3] && (dy||dx)){
        for(const offset of [-1,0,1]){
          if(dst[n-W*4+offset*4+3] && !dst[n-W*4+3])src.copy(dst,n-W*4,i,i+4);
        }
      }
    }
  }
  // Remove isolated edge fragments smaller than one visible display pixel.
  for(let y=ground-Math.ceil(h*.4);y<ground;y++)for(let x=1;x<W-1;x++){
    const i=at(x,y);
    if(dst[i+3]&&!dst[i-1]&&!dst[i+7])dst.fill(0,i,i+4);
  }
  return dst;
}
function waterline(src,depth,phase,dir,w,h){
  const dst=empty(),sink=Math.round(h*[.025,.16,.38,0][depth]);
  const roll=phase<0?0:[0,-1,0,1][phase];
  for(let y=0;y<ground;y++)for(let x=0;x<W;x++){
    const top=clamp((ground-y)/Math.max(1,h)*1.6);
    const X=x-Math.round(roll*top*(dir===2||dir===4?2:1));
    const Y=y-sink+Math.round(roll*top);
    if(Y<0||X<0||X>=W)continue;
    const a=at(X,Y);
    if(src[a+3])src.copy(dst,at(x,y),a,a+4);
  }
  const motion=phase<0?0:phase+1;
  for(let i=0;i<6;i++){
    const sign=i%2?1:-1,length=Math.round(w*(.045+.02*((i+motion)%3)));
    const start=Math.round(96+sign*w*(.21+.047*((motion+i)%5))-length/2);
    const y=ground-1-(i%3)*2;
    for(let x=start;x<start+length;x++)dst.set(i<2?[207,245,209,221]:[100,205,192,185],at(x,y));
  }
  return dst;
}
async function pack(cells,name){
  assert.equal(cells.length,40);
  const pixels=Buffer.alloc(W*H*40*4);
  cells.forEach((frame,i)=>{
    for(let y=0;y<H;y++)frame.copy(pixels,4*((Math.floor(i/4)*H+y)*W*4+i%4*W),y*W*4,(y+1)*W*4);
  });
  await save(sharp(pixels,{raw:{width:W*4,height:H*10,channels:4}}),name);
}
async function build(kind,albino,poses,swim){
  const [name,w,h,prefix]=[['male',161,80,''],['female',159,70,'beaver-w-'],['cub',105,46,'beaver-cub-']][kind];
  const key=prefix+(albino?'albino-':'');
  const side=await sharp(join(base,'../ge-03/images',name+(albino?'-albino':'')+'.webp')).raw().toBuffer();
  const directions=[side],widths=[w,...[.84,.49,.76,.51].map(v=>Math.round(w*v))];
  for(const [j,id] of [0,2,3,1].entries())directions.push(await frame(poses[id],widths[j+1],h,albino));
  const land=[],wet=[];
  for(let d=0;d<5;d++){
    const src=directions[d],width=widths[d];
    const sw=Math.round(w*[.68,.56,.48,.56,.49][d]),sh=Math.round(h*.51);
    const head=await frame(swim[d*2+(kind===2?1:0)],sw,sh,albino);
    for(let f=0;f<4;f++){
      land[d*4+f]=stride(src,d,width,h,f);
      wet[d*4+f]=waterline(head,3,f,d,sw,sh);
    }
    const start=[20,24,32,28,36][d];
    for(let depth=0;depth<3;depth++)wet[start+depth]=waterline(src,depth,-1,d,width,h);
    wet[start+3]=waterline(head,3,-1,d,sw,sh);
  }
  land[20]=side;
  // Tile, key drawing, width and height in units of the approved side pose.
  for(const [index,id,x,y] of [
    [21,5,.71,1.26],[22,4,.72,1.19],[23,4,.68,1.32],[24,8,.99,.86],
    [25,7,1,.77],[26,6,.83,.94],[27,6,.79,.90],[28,11,1.07,1.09],
    [29,7,.98,.79],[30,5,.73,1.23],[31,4,.73,1.16],
    [36,10,.94,1.14],[37,9,.99,.95],[38,0,.84,1.04],[39,1,.52,1.05]
  ])land[index]=await frame(poses[id],Math.round(w*x),Math.round(h*y),albino);
  // Paw raised to whiskers when grooming. Preserve silhouette and ground anchor.
  const paw=land[31],cx=Math.round(96+w*.178),cy=ground-Math.round(h*.71);
  for(let j=0;j<Math.round(h*.21);j++)for(let i=-6;i<=6;i++){
    const index=at(cx+i-Math.round(j*.45),cy+j);
    if(!paw[index+3])continue;
    const edge=Math.abs(i)>4||j<2;
    paw.set(albino?(edge?[126,76,59,255]:[223,161,134,255]):(edge?[61,31,19,255]:[119,57,31,255]),index);
  }
  for(let d=1;d<5;d++)land[31+d]=directions[d];
  await pack(land,key+'animation');
  await pack(wet,key+'swim-animation');
}
(async()=>{
  const adult=await extract('adult'),baby=await extract('cub'),wet=await extract('water',true);
  for(let i=0;i<3;i++)for(const albino of [false,true])await build(i,albino,i===2?baby:adult,wet);
})();
