async () => {
  const habitat=document.querySelector('.pixel-beaver .pixel-habitat');
  const {width,height}=habitat.getBoundingClientRect();
  const round=n=>Math.round(n*10)/10;
  const report={width:round(width),height:round(height),visiblePercent:round(39000/width)};
  // Measure non-transparent pixels, normalizing all animals to y=70%.
  async function measure(path,cellWidth,indices){
    const img=new Image();
    img.src=path;
    await img.decode();
    const canvas=document.createElement('canvas');
    const w=canvas.width=img.width/4;
    const h=canvas.height=img.height/(indices.length===1?4:10);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    return indices.map(i=>{
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(img,-(i%4)*w,-Math.floor(i/4)*h);
      const data=ctx.getImageData(0,0,w,h).data;
      let left=w,right=-1,top=h,bottom=-1;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(!data[(y*w+x)*4+3])continue;
        left=Math.min(left,x);right=Math.max(right,x);
        top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      if(right<0)throw Error('Empty frame '+path);
      return [round((right-left+1)*cellWidth/w),round((bottom-top+1)*cellWidth/w)];
    });
  }
  const {habitatDepthScale}=await import('/habitat-motion.js');
  const sizes={};
  for(const a of habitat.querySelectorAll('.pixel-animal')){
    const r=a.parentElement;
    const path=a.dataset.landAtlas;
    const scale=+r.style.getPropertyValue('--depth-scale');
    sizes[path]=await measure(path,r.getBoundingClientRect().width/scale*habitatDepthScale(70),[0,1,2,3,20,27]);
  }
  for(const node of document.querySelectorAll('.sim-visitor')){
    const path=getComputedStyle(node).backgroundImage.split('"')[1];
    sizes[new URL(path).pathname]=await measure(path,parseFloat(getComputedStyle(node).width),[0]);
  }
  return {...report,sizes};
}
