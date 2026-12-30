// Isoliertes QA-Dokument: verwendet echte Spielrenderer/-bewegung und
// Besucheratlas ohne aktive Artenregistrierung, Account oder Save-Änderung.
import {habitatLayouts,animations} from '../../habitat-layouts.js';
import {imageVersions} from '../../image-versions.js';
import {species,genetics,DAY} from '../../game.js';
import {prepareHabitatLayout,attachHabitatResidents} from '../../habitat-motion.js';
import {pixelScene} from '../../pixel-zoo.js';
const qs=(selector)=>document.querySelector(selector);
const read=async(kind,file)=>{
 const r=await fetch('./species/'+kind+'/'+file+'.json');
 if(!r.ok)throw Error(r.status+' '+file);
 return r.json();
};
for(const kind of ['beaver','deer']){
 const [data,anim,layout]=await Promise.all(['data','animation','habitat'].map(f=>read(kind,f)));
 species[kind]=data.animal;genetics[kind]=data.genetics;
 animations[kind]=anim;habitatLayouts[kind]=prepareHabitatLayout(layout);imageVersions[kind]='draft-v2';
}
function render(kind,coat){
 const albino=coat==='albino';
 const residents=[
  {id:kind+'-m',kind,sex:'m',born:-5*DAY,name:'Männchen',albino,seniorAge:14},
  {id:kind+'-w',kind,sex:'w',born:-5*DAY,name:'Weibchen',albino,seniorAge:14},
  {id:kind+'-j',kind,sex:'m',born:0,name:'Jungtier',albino,seniorAge:14}
 ];
 const panel= (k,name,html)=>'<div class="pixel-panel pixel-'+k+'">'+html+'<span class="pixel-plaque">'+name+'</span></div>';
 // The atlas variable is expanded within the root style.css stylesheet. A
 // document-relative URL there resolves at the production root, not here.
 // Absolutize every draft species asset path before inserting the renderer's
 // markup (all coat, sex and age atlas variants plus habitat).
 const assetRoot=new URL('./species/',import.meta.url).href;
 const scene=pixelScene(kind,residents,{time:0},false,false).replaceAll('./species/',assetRoot);
 const preview=qs('#preview');
 preview.innerHTML='<div class="pixel-backdrop"></div><div class="pixel-midground"></div><div class="pixel-scroll" tabindex="0"><div class="pixel-track"><div class="pixel-panels">'+
  panel(kind,species[kind].name+(albino?' · Albino':''),scene)+
  '</div><div class="pixel-path"></div><div class="visitor-layer"><div class="sim-visitor-group" id="visitor" style="left:37%;top:43%"><span class="sim-visitor" data-look="man-blue" style="background-position:0 66.6667%;transform:translate(-50%,-100%)"></span><span class="sim-visitor" data-look="child-berry" style="background-position:0 66.6667%;transform:translate(31%,-100%)"></span></div></div></div></div>';
 attachHabitatResidents(preview);
 const resident=qs('.pixel-resident'),person=qs('.sim-visitor'),panelEl=qs('.pixel-panel');
 qs('#metrics').textContent='Nur Vorschau, kein Spielstand · Erwachsene Besucherrahmen '+Math.round(person.getBoundingClientRect().height)+' px · Gehegebreite '+Math.round(panelEl.getBoundingClientRect().width)+' px · Tier-Sprite-Rahmen '+Math.round(resident.getBoundingClientRect().width)+' px';
 document.querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('active',b.dataset.kind===kind&&b.dataset.coat===coat));
}
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>render(b.dataset.kind,b.dataset.coat)));
render('beaver','normal');
