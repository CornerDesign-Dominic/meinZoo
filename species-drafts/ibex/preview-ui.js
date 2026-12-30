export function startIbexPreview({layout, createHabitatMotion, animalAnimationFrame, animalFrameFacing, habitatDepthScale, image}) {
  const $ = id => document.getElementById(id);
  const scene=$('scene'), animalLayer=$('animals'), svg=$('routes');
  $('backdrop').src=$('glass').src=image('habitat');
  scene.style.setProperty('--glass-top',layout.glassTop+'%');
  scene.style.setProperty('--resident-width',layout.residentWidth+'%');
  const svgEl=(tag,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const px = ([x,y])=>[x*9.6,y*6.4];
  const climbing=(a,b)=>layout.climbEdges.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
  function line(a,b,jump=false,spur=false) {
    const [x1,y1]=px(a),[x2,y2]=px(b), c=jump?'#f4c744':'#247a50';
    svg.append(svgEl('line',{x1,y1,x2,y2,stroke:'#fff','stroke-width':6,'stroke-linecap':'round',opacity:.8}));
    svg.append(svgEl('line',{x1,y1,x2,y2,stroke:c,'stroke-width':3,'stroke-linecap':'round',...(jump?{'stroke-dasharray':'9 6'}:spur?{'stroke-dasharray':'3 5'}:{})}));
  }
  for(const [a,b] of layout.connections)line(layout.nodes[a],layout.nodes[b],climbing(a,b));
  for(const [x,y] of Object.values(layout.nodes).map(px))svg.append(svgEl('circle',{cx:x,cy:y,r:3.8,fill:'#fff',stroke:'#247a50','stroke-width':1.5}));
  for(const p of Object.values(layout.places)){line(layout.nodes[p.access],p.point,false,true);const [x,y]=px(p.point);svg.append(svgEl('circle',{cx:x,cy:y,r:6,fill:'#356247',stroke:'#fff','stroke-width':2.5}));}
  let coat=false, paused=false, motion, residents=[], variants=[], mode='group', lastTime=0;
  let speed=1;
  function spriteURL(k){return image((k==='m'?'':k==='w'?'ibex-w-':'ibex-cub-')+(coat?'albino-':'')+'animation');}
  function build(modeName) {
    mode=modeName;
    variants=mode==='climb'?['m']:['m','w','cub','w','cub'];
    motion=createHabitatMotion('ibex',variants.length);
    animalLayer.replaceChildren();
    residents=variants.map((kind,index)=>{
      const el=document.createElement('div');el.className='resident';el.dataset.variant=kind;
      el.style.setProperty('--age-scale',kind==='cub'?.64:1);
      const sprite=document.createElement('div');sprite.className='sprite';sprite.style.setProperty('--animal-atlas','url("'+spriteURL(kind)+'")');
      el.append(sprite);animalLayer.append(el);motion.animals[index].juvenile=kind==='cub';return {el,sprite};
    });
    if(mode==='climb') {
      const a=motion.animals[0], [x,y]=layout.nodes.back;
      Object.assign(a,{x,y,node:'back',lastPlace:'meadow',place:'lookout',waiting:0,leg:null,route:['climbFoot','toe','lowerGrass','middleTop','middleLeftShelf','upperShelf','lookout'],pose:0,climb:null,lift:0,walkDistance:0});
      $('status').textContent='Klettertest · Bock läuft zum oberen Aussichtspunkt';
    } else $('status').textContent='5 Tiere · freie Bewegung und Kletterwege';
    draw();
  }
  function draw(){
    for(const [i,{el}] of residents.entries()){
      const a=motion.animals[i],tile=animalAnimationFrame('ibex',a),facing=animalFrameFacing(tile,a.facing);
      el.style.setProperty('--x',a.x+'%');el.style.setProperty('--y',a.y-(a.lift??0)+'%');
      el.style.setProperty('--depth-scale',habitatDepthScale(a.y));el.style.setProperty('--facing',facing);
      el.style.setProperty('--animal-column',tile%4);el.style.setProperty('--animal-row',Math.floor(tile/4));
      el.style.zIndex=Math.round(a.y*10);el.dataset.frame=tile;el.dataset.climbing=String(a.climb != null);
    }
    if(mode==='climb'&&motion.animals[0].node==='lookout')$('status').textContent='Klettertest · Aussichtspunkt erreicht';
  }
  const setCoat=value=>{
    coat=value;$('normal').setAttribute('aria-pressed',String(!coat));$('albino').setAttribute('aria-pressed',String(coat));
    residents.forEach(({sprite},i)=>sprite.style.setProperty('--animal-atlas','url("'+spriteURL(variants[i])+'")'));
  };
  $('normal').onclick=()=>setCoat(false);$('albino').onclick=()=>setCoat(true);
  $('climbTest').onclick=()=>{build('climb');paused=false;$('pause').setAttribute('aria-pressed','false');$('pause').textContent='Pause'};
  $('reset').onclick=()=>build('group');
  $('pause').onclick=()=>{paused=!paused;$('pause').setAttribute('aria-pressed',String(paused));$('pause').textContent=paused?'Weiter':'Pause'};
  $('showRoutes').onchange=e=>svg.toggleAttribute('hidden',!e.target.checked);
  $('speed').onchange=e=>speed=Number(e.target.value);
  build('group');
  function tick(now){let dt=lastTime?Math.min(.075,(now-lastTime)/1000)*speed:0;lastTime=now;if(!paused){while(dt>0){const t=Math.min(dt,.1);motion.update(t);dt-=t;}draw();}requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
}
