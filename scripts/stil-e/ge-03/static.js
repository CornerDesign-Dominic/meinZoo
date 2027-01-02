async () => {
  const {habitatLayouts}=await import('/habitat-layouts.js');
  const {habitatDepthScale}=await import('/habitat-motion.js');
  const root='/species-drafts/beaver/ge-03/images/';
  const h=document.querySelector('.pixel-beaver .pixel-habitat');
  const nodes=habitatLayouts.beaver.nodes;
  const residents=[...h.querySelectorAll('.pixel-resident')];
  const points=residents.length===1 ? ['frontCenter'] :
    ['grassCenter','rightBank','frontLeft','frontCenter','shore'];
  const pictures=residents.map(el=>{
    const a=fixture.animals.find(a=>a.id===Number(el.dataset.animalId));
    const key=el.hasAttribute('data-juvenile')?'cub':a.sex==='m'?'male':'female';
    const img=new Image();
    img.src=root+key+(a.albino?'-albino':'')+'.webp';
    return img;
  });
  const scene=new Image();
  scene.src=root+'habitat.webp';
  await Promise.all([scene,...pictures].map(i=>i.decode()));
  window.freeze=true;
  for(const img of h.querySelectorAll('.pixel-painting'))img.src=scene.src;
  const boxes=[];
  residents.forEach((el,i)=>{
    const [x,y]=nodes[points[i]];
    for(const [name,value] of Object.entries({x:x+'%',y:y+'%','depth-scale':habitatDepthScale(y),facing:x>55?-1:1})){
      el.style.setProperty('--'+name,value,'important');
    }
    el.style.zIndex=Math.round(y*10);
    const art=el.querySelector('.pixel-animal');
    art.style.backgroundImage='url('+pictures[i].src+')';
    art.style.backgroundSize='100% 100%';
    art.style.backgroundPosition='0 0';
    const box=art.getBoundingClientRect();
    const canvas=document.createElement('canvas');
    canvas.width=192;canvas.height=144;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(pictures[i],0,0);
    const data=ctx.getImageData(0,0,192,144).data;
    let left=192,right=0,top=144,bottom=0;
    for(let n=0;n<192*144;n++)if(data[4*n+3]){
      left=Math.min(left,n%192);right=Math.max(right,n%192);
      top=Math.min(top,Math.floor(n/192));bottom=Math.max(bottom,Math.floor(n/192));
    }
    const scale=box.width/192;
    const w=scale*(right+1-left),height=scale*(bottom+1-top);
    const area={left:box.x+(x>55?191-right:left)*scale,top:box.y+top*scale,w,height};
    if(bottom!==139 || y>=habitatLayouts.beaver.glassTop)throw Error('ground');
    if(boxes.some(b=>area.left<b.left+b.w&&b.left<area.left+w&&area.top<b.top+b.height&&b.top<area.top+height))throw Error('overlap');
    boxes.push(area);
  });
  return boxes.map(b=>[b.left,b.w,b.height].map(n=>Math.round(n*10)/10));
}
