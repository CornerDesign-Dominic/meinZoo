import {habitatLayouts} from './habitat-layouts.js';
import {habitatPlace,habitatDepthScale,createHabitatMotion} from './habitat-motion.js';
import {animalAnimationFrame,animalFrameFacing} from './animal-animation.js';
const $=id=>document.getElementById(id);
let kind='wolf',mode='stand',routes=false,request=0,scene,motion,residents,last;
const labels=['Männchen normal','Weibchen normal','Jungtier normal','Männchen Albino','Weibchen Albino','Jungtier Albino'];
function atlasNames(id){return['animation.webp',id+'-w-animation.webp',id+'-cub-animation.webp','albino-animation.webp',id+'-w-albino-animation.webp',id+'-cub-albino-animation.webp']}
function point(x,y){return {x,y,facing:1,pose:1,action:'stand',waiting:1,pauseDuration:1}}
function readyPositions(){
 // Six illustrative stand-pose variants; five is actual game capacity.
 return [point(24,62),point(50,62),point(75,62),point(24,77),point(50,77),point(75,77)].map(p=>({...p,y: Math.min(p.y,habitatLayouts[kind].glassTop-3.5)}));
}
function paint(p,el,forcedFrame){
 const frame=forcedFrame??animalAnimationFrame(kind,p),facing=animalFrameFacing(frame,p.facing);
 Object.entries({'--x':p.x+'%','--y':(p.y-(p.lift||0))+'%','--depth-scale':habitatDepthScale(p.y),'--facing':facing,'--animal-column':frame%4,'--animal-row':Math.floor(frame/4),'--age-scale':1}).forEach(([k,v])=>el.style.setProperty(k,v));
 el.style.zIndex=Math.round(p.y*10);el.dataset.animalFrame=frame;
}
function makeRoutes(h){
 const svgNS='http://www.w3.org/2000/svg',svg=document.createElementNS(svgNS,'svg');svg.setAttribute('class','route-net');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');
 for(const [a,b] of h.connections){const l=document.createElementNS(svgNS,'line'),p=h.nodes[a],q=h.nodes[b];for(const [k,v] of Object.entries({x1:p[0],x2:q[0],y1:p[1],y2:q[1],stroke:h.climbEdges?.some(([x,y])=>x===a&&y===b||x===b&&y===a)?'#f2a135':'#e4faff','stroke-width':.45}))l.setAttribute(k,v);svg.append(l)}
 for(const p of Object.values(h.places)){const c=document.createElementNS(svgNS,'circle');c.setAttribute('cx',p.point[0]);c.setAttribute('cy',p.point[1]);c.setAttribute('r',1.2);c.setAttribute('fill','#ead45b');svg.append(c)}
 return svg;
}
function render(){
 cancelAnimationFrame(request);last=undefined;const h=habitatLayouts[kind],ids=mode==='motion'?[0,1,2,3,5]:[0,1,2,3,4,5];const src='../species/'+kind+'/images/habitat.webp';
 $('panels').innerHTML='<div class="pixel-panel pixel-'+kind+'"><span class="pixel-art pixel-habitat" data-habitat-kind="'+kind+'" style="--glass-top:'+h.glassTop+'%;--resident-width:'+h.residentWidth+'%"><img class="pixel-painting habitat-background" src="'+src+'" alt=""><img class="pixel-painting habitat-glass" src="'+src+'" alt=""></span></div>';
 scene=$('panels').querySelector('.pixel-habitat');scene.append(makeRoutes(h));scene.classList.toggle('show-routes',routes);
 residents=ids.map(i=>{const el=document.createElement('span');el.className='pixel-resident';el.dataset.variant=labels[i];el.innerHTML='<span class="pixel-sprite pixel-animal" aria-hidden="true"></span><span class="preview-label">'+labels[i]+'</span>';const absoluteAtlas=new URL('../species/'+kind+'/images/'+atlasNames(kind)[i],import.meta.url).href;el.firstChild.style.setProperty('--animal-atlas','url("'+absoluteAtlas+'")');scene.append(el);return el});
 if(mode==='motion'){motion=createHabitatMotion(kind,5);motion.animals.forEach((a,i)=>a.juvenile=ids[i]===2||ids[i]===5);request=requestAnimationFrame(tick)}
 else {readyPositions().forEach((p,i)=>paint(p,residents[i],mode==='pose'?i%3===2?27:25:20))}
 $('spec').textContent=(kind==='wolf'?'Wolf':'Eurasischer Luchs')+' · '+h.residentWidth+'% Rahmenbreite · 96×72 px · '+(mode==='motion'?'Spielkapazität 5':'6 Varianten im Vergleich');
 for(const i of ['wolf','lynx'])$(i).setAttribute('aria-pressed',String(i===kind));for(const i of ['stand','motion','pose'])$(i).setAttribute('aria-pressed',String(i===mode));$('routes').setAttribute('aria-pressed',String(routes));
}
function tick(t){const seconds=last===undefined?0:Math.min(.1,(t-last)/1000);last=t;motion.update(seconds);motion.animals.forEach((a,i)=>paint(a,residents[i]));request=requestAnimationFrame(tick)}
for(const i of ['wolf','lynx'])$(i).onclick=()=>{kind=i;render()};for(const i of ['stand','motion','pose'])$(i).onclick=()=>{mode=i;render()};$('routes').onclick=()=>{routes=!routes;scene.classList.toggle('show-routes',routes);$('routes').setAttribute('aria-pressed',String(routes))};render();
