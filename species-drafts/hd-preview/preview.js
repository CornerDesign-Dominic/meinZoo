// Isolated preview: no storage writes, no real game account.
import {newGame} from '../../game.js';
import {habitatLayouts,animations} from '../../habitat-layouts.js';
import {pixelScene} from '../../pixel-zoo.js';
import {attachHabitatResidents,habitatDepthScale} from '../../habitat-motion.js';
import {speciesImage} from '../../species-images.js';
import {species,enclosurePlans} from '../../species-data.js';
import {variants,previewPopulation,previewAnimals,compensatedResidentWidth} from './population.js';

const zoo=newGame(0);let kind='tiger';let layout,cfg,animals;
const panel=document.getElementById('bearpanel'), detail=document.getElementById('detail'),wrap=document.getElementById('walkway');
const chooser=document.getElementById('species-choice'),population=document.getElementById('population-choice'),size=document.getElementById('size-choice');
let mode='pair';
function mobileFactor(){return kind==='wombat'?1.25:['ibex','badger','koala'].includes(kind)?1.10:1;}
function mobile(){return wrap.classList.contains('mobile')||matchMedia('(max-width:600px), (max-height:600px) and (pointer:coarse)').matches;}
function isStand(){return mode==='variants'||document.getElementById('poses').getAttribute('aria-pressed')==='true';}
function applySize(){
  panel.style.removeProperty('width');panel.style.removeProperty('--habitat-width');
  const base=panel.getBoundingClientRect().width;
  if(!base||!layout)return;
  // Keep the 3:2 picture inside the available scene height rather than cropping its top.
  const ceiling=Math.floor((panel.getBoundingClientRect().height*1.5/base)*100/5)*5;
  size.max=String(Math.max(100,Math.min(kind==='wombat'?150:125,ceiling)));
  if(Number(size.value)>Number(size.max))size.value=size.max;
  const ratio=Number(size.value)/100;
  const width=base*ratio;
  panel.style.width=width+'px';
  if(kind==='wombat')panel.style.setProperty('--habitat-width',width+'px');
  const habitat=panel.querySelector('.pixel-habitat');
  if(habitat){
    habitat.style.setProperty('--resident-width',compensatedResidentWidth(layout.residentWidth,ratio)+'%');
    habitat.style.setProperty('--resident-display-scale',mobile()?mobileFactor():1);
  }
  document.getElementById('size-value').textContent=size.value+' %';
}
function setScene(stand=false){
  panel.innerHTML=pixelScene(kind,animals,zoo);
  if(stand){
    for(const [i,el] of [...panel.querySelectorAll('.pixel-resident')].entries()){
      // The six-variant reference is a visual group, not a valid simulation population.
      const cols=animals.length===1?1:animals.length===2?2:3;
      const x=cols===1?50:cols===2?[34,66][i%2]:[19,50,80][i%3], y=i<cols?74:61;
      el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');
      el.style.setProperty('--depth-scale',habitatDepthScale(y));el.style.setProperty('--animal-column',0);el.style.setProperty('--animal-row',5);
      el.style.setProperty('--facing',1);el.style.zIndex=Math.round(y*10);
    }
    panel.querySelector('[data-habitat-kind]').removeAttribute('data-habitat-kind');
  }
  applySize();
  attachHabitatResidents(document);
}
for(const [id,mobileView] of [['desktop',false],['mobile',true]])document.getElementById(id).onclick=()=>{
  wrap.classList.toggle('mobile',mobileView);
  document.getElementById('desktop').setAttribute('aria-pressed',String(!mobileView));
  document.getElementById('mobile').setAttribute('aria-pressed',String(mobileView));
  applySize();
};
document.getElementById('poses').onclick=event=>{
  const on=event.currentTarget.getAttribute('aria-pressed')!=='true';
  event.currentTarget.setAttribute('aria-pressed',String(on));
  if(!on&&mode==='variants'){mode='pair';population.value=mode;refresh();}
  else setScene(isStand());
};
size.oninput=applySize;
document.getElementById('reset-size').onclick=()=>{size.value='100';applySize();};
window.addEventListener('resize',applySize);
chooser.innerHTML=Object.entries(species).map(([id,a])=>'<option value="'+id+'">'+a.name+'</option>').join('');
chooser.value=kind;
function refresh(){
  kind=chooser.value;layout=habitatLayouts[kind];cfg=animations[kind];
  const plan=enclosurePlans[kind], group=species[kind].adultGroup;
  population.innerHTML=[['single','1 Tier'],['pair','Zuchtpaar · 2 Tiere'],['start','Startgehege voll · '+plan.min],['max','Maximalbelegung · '+plan.max],['variants','Alle 6 Grafikvarianten (Stand)']].map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');
  population.value=mode;
  panel.className='pixel-panel pixel-'+kind;
  animals=previewAnimals(kind,mode);
  const roster=previewPopulation(kind,mode);
  const young=roster.filter(v=>v[2]).length;
  document.getElementById('population-info').textContent=mode==='variants'?'Grafikvergleich, keine zulässige Haltungskonfiguration.':animals.length+' Tiere in der Vorschau · '+(animals.length-young)+' Erwachsene, '+young+' Jungtiere · Start: '+plan.min+' Plätze, max.: '+plan.max+' Plätze · max. '+group.m[1]+' Männchen und '+group.w[1]+' Weibchen (erwachsen).';
  detail.innerHTML=pixelScene(kind,animals,zoo);
  detail.querySelector('[data-habitat-kind]').removeAttribute('data-habitat-kind');
  setScene(isStand());
  const list=document.getElementById('standings');
  list.innerHTML='<div class="figure"><div class="frame"><div class="human"></div></div><p>Erwachsener Besucher</p></div>'+
  variants.map(([label,sex,young,albino])=>{
    const prefix=young?cfg.juvenile:sex==='w'?cfg.female:null;
    const atlas=(prefix?prefix+'-':'')+(albino?'albino-':'')+'animation';
    const scale=young?(cfg.juvenileScale??.64):sex==='w'?(cfg.femaleScale??1):1;
    const panelWidth=kind==='wombat'?351:723*.82*(kind==='bear'?1.30:1.17);
    const width=panelWidth*layout.residentWidth/100*habitatDepthScale(75)*scale*mobileFactor();
    return '<div class="figure"><div class="frame"><div class="sprite" style="--frame-width:'+width+'px;--atlas:url('+speciesImage(kind,atlas)+')"></div></div><p>'+label+'</p></div>';
  }).join('');
}
population.onchange=()=>{mode=population.value;if(mode==='variants')document.getElementById('poses').setAttribute('aria-pressed','true');refresh();};
chooser.onchange=()=>{size.value='100';refresh();};
refresh();
