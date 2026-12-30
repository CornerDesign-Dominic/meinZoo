export function startBadgerPreview({layout, createHabitatMotion, animalAnimationFrame, animalFrameFacing, habitatDepthScale, image}) {
  const $=id=>document.getElementById(id);
  const scene=$('scene'), animalLayer=$('animals'), svg=$('routes');
  $('backdrop').src=$('glass').src=image('habitat');
  scene.style.setProperty('--glass-top',layout.glassTop+'%');
  scene.style.setProperty('--resident-width',layout.residentWidth+'%');
  const svgEl=(tag,attrs)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    return el;
  };
  const px=([x,y])=>[x*9.6,y*6.4];
  const color={route:'#26744d',rest:'#315d47',dig:'#ab602c',sniff:'#2c6e9a'};
  function line(a,b,spur=false) {
    const [x1,y1]=px(a),[x2,y2]=px(b),common={x1,y1,x2,y2,'stroke-linecap':'round'};
    svg.append(svgEl('line',{...common,stroke:'#fff','stroke-width':6,opacity:.8}));
    svg.append(svgEl('line',{...common,stroke:color.route,'stroke-width':3,...(spur?{'stroke-dasharray':'4 5'}:{})}));
  }
  for(const [a,b] of layout.connections)line(layout.nodes[a],layout.nodes[b]);
  for(const [key,p] of Object.entries(layout.nodes)){
    const [cx,cy]=px(p),act=layout.nodeActions[key]?.action;
    const c=svgEl('circle',{cx,cy,r:act?7:4,fill:act?color[act]:'#fff',stroke:act?'#fff':color.route,'stroke-width':act?2.5:1.5});
    if(act){const t=svgEl('title',{});t.textContent=act==='dig'?'Grabstelle':'Schnupperstelle';c.append(t);}
    svg.append(c);
  }
  for(const p of Object.values(layout.places)){
    line(layout.nodes[p.access],p.point,true);
    const [cx,cy]=px(p.point);
    svg.append(svgEl('circle',{cx,cy,r:6,fill:color.rest,stroke:'#fff','stroke-width':2.5}));
  }
  let coat='mixed',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,mode='group',motion;
  let residents=[],variants=[],lastTime=0,speed=1;
  let demoSeen=false;
  function spriteURL(kind,index) {
    const albino=coat==='albino'||coat==='mixed'&&index%2===1;
    return image((kind==='m'?'':kind==='w'?'badger-w-':'badger-cub-')+(albino?'albino-':'')+'animation');
  }
  function applyCoat(){
    for(const k of ['mixed','normal','albino'])$(k).setAttribute('aria-pressed',String(k===coat));
    residents.forEach(({sprite},i)=>sprite.style.setProperty('--animal-atlas','url("'+spriteURL(variants[i],i)+'")'));
  }
  function setPaused(p){
    paused=p;$('pause').setAttribute('aria-pressed',String(p));$('pause').textContent=p?'Weiter':'Pause';
  }
  function build(nextMode='group') {
    mode=nextMode;demoSeen=false;
    const demo=mode!=='group';
    variants=demo?[$('variant').value]:['m','w','w','cub','cub'];
    motion=createHabitatMotion('badger',variants.length,demo?()=>.2:Math.random);
    animalLayer.replaceChildren();
    residents=variants.map((kind,index)=>{
      const el=document.createElement('div');el.className='resident';el.dataset.variant=kind;
      const sprite=document.createElement('div');sprite.className='sprite';
      el.append(sprite);animalLayer.append(el);motion.animals[index].juvenile=kind==='cub';return {el,sprite};
    });
    if(demo){
      const start=mode==='dig'?'denApproach':'rightRear';
      const target=mode==='dig'?'digSett':'sniffLog';
      const [x,y]=layout.nodes[start];
      Object.assign(motion.animals[0],{x,y,node:start,place:null,lastPlace:null,waiting:0,route:[target],leg:null,walkDistance:0,action:null,pose:0,excursions:1,play:null,lift:0});
      $('status').textContent=mode==='dig'?'Dachs läuft zur Grabstelle':'Dachs läuft zur Schnupperstelle';
    }else $('status').textContent='5 Tiere · freie Bewegung';
    applyCoat();draw();
  }
  function draw(){
    for(const [i,{el}] of residents.entries()){
      const a=motion.animals[i],tile=animalAnimationFrame('badger',a);
      el.style.setProperty('--x',a.x+'%');el.style.setProperty('--y',a.y+'%');
      el.style.setProperty('--depth-scale',habitatDepthScale(a.y));
      el.style.setProperty('--facing',animalFrameFacing(tile,a.facing));
      el.style.setProperty('--animal-column',tile%4);el.style.setProperty('--animal-row',Math.floor(tile/4));
      el.style.zIndex=Math.round(a.y*10);el.dataset.frame=tile;el.dataset.action=a.waiting>0?a.action??'':'walk';
    }
    const a=motion.animals[0];
    if(mode!=='group'){
      if(a.action===mode&&a.waiting>0){
        demoSeen=true;$('status').textContent=mode==='dig'?'Dachs gräbt · Vorderpfoten im Wechsel':'Dachs schnuppert · Nase am Boden';
      }else if(demoSeen)$('status').textContent=mode==='dig'?'Grabaktion beendet':'Schnupperaktion beendet';
    }
  }
  for(const k of ['mixed','normal','albino'])$(k).onclick=()=>{coat=k;applyCoat()};
  $('digTest').onclick=()=>{build('dig');setPaused(false)};
  $('sniffTest').onclick=()=>{build('sniff');setPaused(false)};
  $('reset').onclick=()=>build('group');
  $('variant').onchange=()=>{if(mode!=='group')build(mode)};
  $('pause').onclick=()=>setPaused(!paused);
  $('showRoutes').onchange=e=>svg.toggleAttribute('hidden',!e.target.checked);
  $('speed').onchange=e=>speed=Number(e.target.value);
  $('zoom').onclick=()=>{const active=scene.classList.toggle('zoom');$('zoom').setAttribute('aria-pressed',String(active));$('zoom').textContent=active?'Übersicht':'Detailansicht'};
  setPaused(paused);build();
  function tick(now){
    let dt=lastTime?Math.min(.075,(now-lastTime)/1000)*speed:0;lastTime=now;
    if(!paused){while(dt>0){const t=Math.min(dt,.1);motion.update(t);dt-=t}draw()}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
