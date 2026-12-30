// Isolated preview: no storage writes, no real game account.
import {newGame,DAY} from '../../game.js';
import {habitatLayouts,animations} from '../../habitat-layouts.js';
import {pixelScene} from '../../pixel-zoo.js';
import {attachHabitatResidents,habitatDepthScale} from '../../habitat-motion.js';
import {speciesImage} from '../../species-images.js';
const zoo=newGame(0), layout=habitatLayouts.bear, cfg=animations.bear;
const variants=[
  ['Männchen','m',false,false],['Weibchen','w',false,false],['Jungtier','w',true,false],
  ['Männchen · Albino','m',false,true],['Weibchen · Albino','w',false,true],['Jungtier · Albino','w',true,true],
];
const animals=variants.map(([name,sex,young,albino],i)=>({id:i+1,name,kind:'bear',sex,albino,born:young?-DAY:-7*DAY,genes:{life:50,size:50,charisma:50,fertility:50}}));
const panel=document.getElementById('bearpanel'), detail=document.getElementById('detail'),wrap=document.getElementById('walkway');
function setScene(stand=false){
  panel.innerHTML=pixelScene('bear',animals,zoo);
  if(stand){
    for(const [i,el] of [...panel.querySelectorAll('.pixel-resident')].entries()){
      const x=[19,50,80][i%3], y=i<3?74:61;
      el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');
      el.style.setProperty('--depth-scale',habitatDepthScale(y));el.style.setProperty('--animal-column',0);el.style.setProperty('--animal-row',5);
      el.style.setProperty('--facing',1);el.style.zIndex=Math.round(y*10);
    }
    // Remove this scene from animation registration without changing its rendering class.
    panel.querySelector('[data-habitat-kind]').removeAttribute('data-habitat-kind');
    attachHabitatResidents(document);
  }else attachHabitatResidents(document);
}
detail.innerHTML=pixelScene('bear',animals,zoo);
// The separate detail view is static so one preview does not advance the same motion twice.
detail.querySelector('[data-habitat-kind]').removeAttribute('data-habitat-kind');
setScene();
for(const [id,mobile] of [['desktop',false],['mobile',true]])document.getElementById(id).onclick=()=>{
  wrap.classList.toggle('mobile',mobile);
  document.getElementById('desktop').setAttribute('aria-pressed',String(!mobile));
  document.getElementById('mobile').setAttribute('aria-pressed',String(mobile));
};
document.getElementById('poses').onclick=event=>{
  const on=event.currentTarget.getAttribute('aria-pressed')!=='true';
  event.currentTarget.setAttribute('aria-pressed',String(on));setScene(on);
};
const list=document.getElementById('standings');
list.innerHTML='<div class="figure"><div class="frame"><div class="human"></div></div><p>Erwachsener Besucher</p></div>'+
variants.map(([label,sex,young,albino])=>{
  const atlas=(young?cfg.juvenile+'-':sex==='w'?cfg.female+'-':'')+(albino?'albino-':'')+'animation';
  const scale=young?cfg.juvenileScale:sex==='w'?cfg.femaleScale:1;
  const width=720*layout.residentWidth/100*habitatDepthScale(75)*scale;
  return '<div class="figure"><div class="frame"><div class="sprite" style="--frame-width:'+width+'px;--atlas:url('+speciesImage('bear',atlas)+')"></div></div><p>'+label+'</p></div>';
}).join('');
