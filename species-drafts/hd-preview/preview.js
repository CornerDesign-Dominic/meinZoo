// Isolated preview: no storage writes, no real game account.
import {newGame} from '../../game.js';
import {habitatLayouts,animations} from '../../habitat-layouts.js';
import {pixelScene} from '../../pixel-zoo.js';
import {attachHabitatResidents,habitatDepthScale,climbVisual} from '../../habitat-motion.js';
import {animalAnimationFrame,animalFrameFacing,usesSwimAtlas} from '../../animal-animation.js';
import {speciesImage} from '../../species-images.js';
import {species,enclosurePlans} from '../../species-data.js';
import {variants,previewPopulation,previewAnimals} from './population.js';

const zoo=newGame(0);let kind='tiger';let layout,cfg,animals;
const panel=document.getElementById('bearpanel'), detail=document.getElementById('detail'),wrap=document.getElementById('walkway');
const chooser=document.getElementById('species-choice'),population=document.getElementById('population-choice'),size=document.getElementById('size-choice');
let mode='pair',populationInfo='';
const scenario=document.getElementById('scenario-choice');
const scenarioOptions=()=>[['live','Bewegungsablauf'],['sleep','Schlafpose'],['lie','Liegepose'],...Object.keys(cfg.actionFrames??{}).filter(a=>['graze','gnaw','drink'].includes(a)).map(a=>[a,{graze:'Fressen',gnaw:'Nagen',drink:'Trinken'}[a]]),...(kind==='tiger'?['Seite','Schräg vorne','Hinten','Schräg hinten','Vorne'].map((a,i)=>['walk'+i,a]):[]),...(kind==='koala'?[['vertical','Senkrechter Pfosten'],['diagonal','Schräge Rampe'],['beam','Querbalken']]:[]),...(kind==='beaver'?[['water0','Ufer · trocken'],['water1','Flaches Wasser'],['water2','Mittlere Tiefe'],['water3','Tiefes Wasser']]:[])];
function mobileFactor(){return kind==='wombat'?1.25:['ibex','badger','koala'].includes(kind)?1.10:1;}
function mobile(){return wrap.classList.contains('mobile')||matchMedia('(max-width:600px), (max-height:600px) and (pointer:coarse)').matches;}
function isStand(){return mode==='variants'||document.getElementById('poses').getAttribute('aria-pressed')==='true';}
// Production and preview use the same CSS factor and reciprocal sprite compensation.
function approvedSize(){
  panel.style.removeProperty('--habitat-scale');
  return Math.round(Number(getComputedStyle(panel).getPropertyValue('--habitat-scale').trim()||1)*100);
}
function applySize(){
  if(!layout)return;
  // Measure the old reference (100%) and cap previews at the natural 3:2 height.
  panel.style.setProperty('--habitat-scale','1');
  const base=panel.getBoundingClientRect().width;
  if(!base)return;
  const ceiling=Math.floor((panel.getBoundingClientRect().height*1.5/base)*100/5)*5;
  size.max=String(Math.max(100,Math.min(kind==='wombat'?150:125,ceiling)));
  if(Number(size.value)>Number(size.max))size.value=size.max;
  panel.style.setProperty('--habitat-scale',String(Number(size.value)/100));
  const habitat=panel.querySelector('.pixel-habitat');
  if(habitat)habitat.style.setProperty('--resident-display-scale',mobile()?mobileFactor():1);
  document.getElementById('size-value').textContent=size.value+' %';
}
function inspectionPosition(value){
  const pos={x:52,y:74,pose:1,action:value,waiting:3,pauseDuration:6,walkRow:0,facing:1,walkDistance:0};
  if(value.startsWith('walk'))Object.assign(pos,{pose:0,walkRow:Number(value.slice(4))});
  if(['vertical','diagonal','beam'].includes(value)){
    const [from,to]={vertical:['leftTrunkLow','leftTrunkHigh'],diagonal:['rampMiddle','branchMiddle'],beam:['branchLeft','branchMiddle']}[value];
    const [x,y]=layout.nodes[from],[tx,ty]=layout.nodes[to];
    Object.assign(pos,{x:(x+tx)/2,y:(y+ty)/2,depthY:56,pose:0,climb:.5,...climbVisual(tx-x,(ty-y)*2/3)});
  }
  if(value.startsWith('water')){
    const depth=Number(value.slice(5)),name=['leftWaterAccess','waterWestGate','waterSouth','waterMid'][depth];
    const [x,y]=layout.nodes[name];
    Object.assign(pos,{x,y,pose:0,swim:{phase:'float',depth,elapsed:0}});
  }
  return pos;
}
function paintInspection(container,value){
  const el=container.querySelector('.pixel-resident'),p=inspectionPosition(value);
  const frame=animalAnimationFrame(kind,p),sprite=el.querySelector('.pixel-animal');
  const swim=usesSwimAtlas(p);
  for(const [prop,v] of Object.entries({'--x':p.x+'%','--y':p.y+'%','--depth-scale':habitatDepthScale(p.depthY??p.y),'--animal-column':frame%4,'--animal-row':Math.floor(frame/4),'--facing':p.climbFacing??animalFrameFacing(frame,p.facing,swim),'--climb-angle':(p.climbAngle??0)+'deg'}))el.style.setProperty(prop,v);
  if(swim)sprite.style.setProperty('--animal-atlas','url('+sprite.dataset.swimAtlas+')');
  el.style.zIndex=Math.round((p.depthY??p.y)*10);el.dataset.animalFrame=frame;
}
function setScene(stand=false){
  const inspect=scenario.value!=='live'&&scenario.value!=='';
  panel.innerHTML=pixelScene(kind,inspect?animals.slice(0,1):animals,zoo);
  if(inspect){
    paintInspection(panel,scenario.value);
    detail.innerHTML=pixelScene(kind,animals.slice(0,1),zoo);
    paintInspection(detail,scenario.value);
  } else {
    detail.innerHTML=pixelScene(kind,animals,zoo);
    detail.querySelector('[data-habitat-kind]').removeAttribute('data-habitat-kind');
  }
  if(stand&&!inspect){
    for(const [i,el] of [...panel.querySelectorAll('.pixel-resident')].entries()){
      // The six-variant reference is a visual group, not a valid simulation population.
      const cols=animals.length===1?1:animals.length===2?2:3;
      const x=cols===1?50:cols===2?[34,66][i%2]:[19,50,80][i%3], y=i<cols?74:61;
      el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');
      el.style.setProperty('--depth-scale',habitatDepthScale(y));el.style.setProperty('--animal-column',0);el.style.setProperty('--animal-row',5);
      el.style.setProperty('--facing',1);el.style.zIndex=Math.round(y*10);
    }
  }
  applySize();
  document.getElementById('scenario-choice').title=inspect?'Ein Tier in der ausgewählten festen Prüfsituation.':'Normale laufende Simulation.';
  document.getElementById('population-info').textContent=inspect?'Prüfsituation: ein Tier; Besetzung im Bewegungsablauf bleibt unverändert.':populationInfo;
  attachHabitatResidents(stand||inspect?document.createElement('div'):document);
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
document.getElementById('reset-size').onclick=()=>{size.value=String(approvedSize());applySize();};
window.addEventListener('resize',applySize);
chooser.innerHTML=Object.entries(species).map(([id,a])=>'<option value="'+id+'">'+a.name+'</option>').join('');
chooser.value=kind;
function refresh(){
  const previousKind=layout?kind:null,previousSize=size.value;
  kind=chooser.value;layout=habitatLayouts[kind];cfg=animations[kind];
  const previous=scenario.value;scenario.innerHTML=scenarioOptions().map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');if(scenarioOptions().some(([v])=>v===previous))scenario.value=previous;
  const plan=enclosurePlans[kind], group=species[kind].adultGroup;
  population.innerHTML=[['single','1 Tier'],['pair','Zuchtpaar · 2 Tiere'],['start','Startgehege voll · '+plan.min],['max','Maximalbelegung · '+plan.max],['variants','Alle 6 Grafikvarianten (Stand)']].map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('');
  population.value=mode;
  panel.className='pixel-panel pixel-'+kind;
  const approved=approvedSize();
  // Ensure the native slider accepts the release size even when switching from a smaller maximum.
  size.max='150';
  size.value=previousKind===kind?previousSize:String(approved);
  document.getElementById('reset-size').textContent='Freigabe · '+approved+' %';
  animals=previewAnimals(kind,mode);
  const roster=previewPopulation(kind,mode);
  const young=roster.filter(v=>v[2]).length;
  populationInfo=mode==='variants'?'Grafikvergleich, keine zulässige Haltungskonfiguration.':animals.length+' Tiere in der Vorschau · '+(animals.length-young)+' Erwachsene, '+young+' Jungtiere · Start: '+plan.min+' Plätze, max.: '+plan.max+' Plätze · max. '+group.m[1]+' Männchen und '+group.w[1]+' Weibchen (erwachsen).';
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
population.onchange=()=>{mode=population.value;document.getElementById('poses').setAttribute('aria-pressed',String(mode==='variants'));refresh();};
chooser.onchange=()=>{scenario.value='live';refresh();};
scenario.onchange=()=>setScene(isStand());
refresh();
