// Aus den Artordnern entstehen drei kompakte Module. Der Spielserver benötigt
// nur die Regeln, der Browser lädt keine einzelne JS-Datei pro Tierart.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { climates, fences, enclosureCapacity, DAY, MONTH } from '../species-rules.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const slug=/^[a-z][a-z0-9_-]{0,62}$/;
const positive=v=>Number.isFinite(v) && v>0;
const range=(values,min=0,max=Infinity)=>Array.isArray(values) && values.length===2 &&
  values.every(Number.isFinite) && min<=values[0] && values[0]<=values[1] && values[1]<=max;
const revision=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16);

// Lossless native HD frame grid is required for every resident animation.
export function checkHdSprite(bytes,file,label){
  const atlas=/(?:^|-)animation\.webp$/.test(file);
  if(!atlas&&file!=='pose-0.webp')return;
  let dims=null,lossless=false;
  for(let off=12;off+8<=bytes.length;){
    const tag=bytes.toString('ascii',off,off+4),size=bytes.readUInt32LE(off+4),start=off+8;
    if(start+size>bytes.length)break;
    if(tag==='VP8L'&&size>=5&&bytes[start]===0x2f){
      const bits=bytes.readUInt32LE(start+1);
      dims=[1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];lossless=true;
    }
    off=start+size+(size&1);
  }
  const expected=atlas?[768,1440]:[192,144];
  if(!lossless||!dims||dims[0]!==expected[0]||dims[1]!==expected[1])
    throw Error(label+': HD-Raster oder verlustfreies WebP fehlt: '+file);
}

export function readSpecies(dir=join(root,'species')) {
  return readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()).map(({name})=>{
    const folder=join(dir,name);
    const read=key=>JSON.parse(readFileSync(join(folder,key+'.json'),'utf8'));
    const images={};
    for(const file of readdirSync(join(folder,'images')).sort()){
      if(!file.endsWith('.webp'))continue;
      const bytes=readFileSync(join(folder,'images',file));
      if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||
        bytes.readUInt32LE(4)+8!==bytes.length)throw Error(name+': ungültiges WebP '+file);
      checkHdSprite(bytes,file,name);
      images[file.slice(0,-5)]=revision(bytes);
    }
    const css=join(folder,'style.css');
    return {...read('data'),folder:name,style:existsSync(css)?readFileSync(css,'utf8'):'',wiki:read('wiki'),habitat:read('habitat'),animation:read('animation'),images};
  });
}

export function compileSpecies(entries){
  const styles=[];
  const catalog={},layouts={},wildlife={},animations={},versions={},updates=new Map();
  if(!entries.length)throw Error('Keine Tierarten');
  for(const entry of [...entries].sort((a,b)=>a.order-b.order || a.id.localeCompare(b.id,'en'))){
    const {id,animal:a,enclosure,adultReleasePrice,growth,genetics,wiki,habitat:h,animation,images}=entry;
    function check(ok,label){if(!ok)throw Error(entry.folder+': '+label)}
    check(id===entry.folder && slug.test(id) && !(id in catalog),'ID fehlt, ungültig oder doppelt');
    check(Number.isSafeInteger(entry.order),'Sortierung');
    check(Array.isArray(entry.updates) && new Set(entry.updates).size===entry.updates.length,'Update-Zuordnung');
    for(const tag of entry.updates){
      check(typeof tag==='string' && slug.test(tag) && !(tag in Object.prototype),'Update-Name');
      if(!updates.has(tag))updates.set(tag,[]);
      updates.get(tag).push(id);
    }
    const fields=(obj,keys)=>keys.split(' ').every(k=>typeof obj?.[k]==='string' && obj[k].trim());
    check(fields(a,'name latin enclosureName region fact food') && Object.hasOwn(climates,a.climate),'Stammdaten/Klima');
    check(fields(wiki,'length weight lifespan diet range habitat activity mating maturity gestation litter social group behavior')
      && fields(wiki.conservation,'label statusIcon trend threats zooBreeding'),'Wiki');
    check([a.price,a.area,a.appeal,a.feed,a.adultReward,adultReleasePrice,
      enclosure.basePrice,enclosure.area,genetics.analysis,growth.sigma,growth.half,animation.stride].every(positive),'Kosten oder Artwerte');
    check(range(genetics.fertility,0,100) && range(genetics.senior) && genetics.mortality>=genetics.senior[1] &&
      range(growth.means) && growth.tail>growth.means[1] && range(a.bodyLength) && range(a.lifespan),'Genetik und Wachstum');
    for(const sex of ['m','w']){
      const group=a.adultGroup[sex];
      check(positive(a.adult[sex]) && a.adult[sex]<genetics.senior[0] && range(group,0,sex==='m'?2:6)
        && group.every(Number.isInteger) && group[1]>=1,'Haltungsgrenze '+sex);
    }
    const {gestationDays,birthIntervalMonths,attempts,base,litter}=a.reproduction;
    const r={attempts,base,litter};
    r.gestation=Math.round(gestationDays*DAY/365);
    r.birthInterval=birthIntervalMonths*MONTH;
    check(range(r.litter,1) && r.litter.every(Number.isInteger) && positive(r.attempts) &&
      positive(r.gestation) && positive(r.birthInterval) && r.birthInterval>=r.gestation &&
      Number.isFinite(r.base) && r.base>=0 && r.base<=100,'Fortpflanzung');
    const plan={...enclosureCapacity(a),...enclosure};
    check(Object.hasOwn(fences,plan.fence) && plan.min===3 && Number.isInteger(plan.max) &&
      plan.max>=5 && plan.max<=13,'Gehege');
    check(h.placeOrder.length===plan.max && new Set(h.placeOrder).size===plan.max,'Gehegeplätze');
    const node=n=>Object.hasOwn(h.nodes,n);
    const coords=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100);
    check(Object.values(h.nodes).every(coords) && h.playNodes.every(node) && range(h.speed)
      && positive(h.residentWidth) && positive(h.glassTop),'Gehegegeometrie');
    if(h.climbSpeed!==undefined)check(range(h.climbSpeed,.1,100),'Klettertempo');
    if(animation.actionFrames!==undefined)check(Object.values(animation.actionFrames).every(c=>
      Array.isArray(c.frames)&&c.frames.length>=2&&c.frames.every(f=>Number.isInteger(f)&&f>=20&&f<40)
      &&positive(c.seconds)&&c.seconds<=2),'Aktionsframes');
    if(h.nodeActions!==undefined)check(Object.entries(h.nodeActions).every(([n,a])=>
      node(n)&&Object.hasOwn(animation.actionFrames??{},a.action)&&Number.isFinite(a.chance)&&
      a.chance>=0&&a.chance<=1&&range(a.duration,.3,30)),'Aktionspunkte');
    if(h.playDurations!==undefined)check(Object.entries(h.playDurations).every(([k,v])=>h.playKinds.includes(k)&&positive(v)&&v<=3),'Spieldauer');
    if(h.waterNodes!==undefined||h.swimEdges!==undefined||animation.swimming!==undefined){
      const wet=new Set(h.waterNodes??[]);
      const edge=([x,y])=>JSON.stringify([x,y].sort());
      const links=new Set(h.connections.map(edge));
      const swims=new Set((h.swimEdges??[]).map(edge));
      check(Array.isArray(h.waterNodes)&&wet.size>0&&wet.size===h.waterNodes.length&&h.waterNodes.every(node)
        && Array.isArray(h.swimEdges)&&h.swimEdges.length===swims.size&&h.swimEdges.every(([x,y])=>links.has(edge([x,y]))&&(wet.has(x)||wet.has(y)))
        && h.connections.every(([x,y])=>swims.has(edge([x,y]))===(wet.has(x)||wet.has(y)))
        && range(h.swimSpeed,.1,100)&&Number.isFinite(h.swimChance)&&h.swimChance>=0&&h.swimChance<=1
        && positive(animation.swimming?.stride)&&animation.swimming?.frames===40,'Schwimmwege');
      const gates=new Set(h.swimEdges.filter(([x,y])=>wet.has(x)!==wet.has(y)).map(([x,y])=>wet.has(x)?y:x));
      check(gates.size>=2,'Schwimmeinstiege');
      check(h.waterDepth && Object.keys(h.waterDepth).length===wet.size
        && h.waterNodes.every(n=>Number.isInteger(h.waterDepth[n])&&h.waterDepth[n]>=0&&h.waterDepth[n]<=3)
        && h.swimEdges.filter(([x,y])=>wet.has(x)!==wet.has(y)).every(([x,y])=>h.waterDepth[wet.has(x)?x:y]===0)
        && [0,1,2,3].every(d=>Object.values(h.waterDepth).includes(d)),'Wassertiefen und trockene Uferübergänge');
      const connected=new Set([h.waterNodes[0]]);
      for(const n of connected)for(const [x,y] of h.swimEdges){
        if(n===x&&wet.has(y))connected.add(y);if(n===y&&wet.has(x))connected.add(x);
      }
      check(connected.size===wet.size,'Schwimmwege getrennt');
      check(h.playNodes.every(n=>!wet.has(n))&&Object.values(h.places).every(p=>!wet.has(p.access))&&Object.keys(h.nodeActions??{}).every(n=>!wet.has(n)),'Landplätze im Wasser');
    }
    const reachable=new Set([Object.keys(h.nodes)[0]]);
    for(const [x,y] of h.connections)check(node(x)&&node(y)&&x!==y,'Unbekannter Wegpunkt');
    if(h.climbEdges!==undefined){
      const key=([x,y])=>JSON.stringify([x,y].sort());
      const edges=new Set(h.connections.map(key));
      check(Array.isArray(h.climbEdges) && h.climbEdges.every(edge=>Array.isArray(edge)&&edge.length===2&&edges.has(key(edge)))
        && new Set(h.climbEdges.map(key)).size===h.climbEdges.length,'Ungültige Kletterverbindung');
    }
    for(const n of reachable)for(const [x,y] of h.connections){
      if(n===x)reachable.add(y);
      if(n===y)reachable.add(x);
    }
    check(reachable.size===Object.keys(h.nodes).length,'Getrennte Wege');
    for(const key of h.placeOrder){
      const p=h.places[key];
      check(p && coords(p.point) && node(p.access) && range(h.pauses[p.pose])
        && (p.action===undefined||['stand','sit','lie','sleep','sniff','groom','scratch'].includes(p.action)),'Platz '+key);
    }
    const need=name=>check(Boolean(images[name]),'Bild fehlt: '+name+'.webp');
    for(const name of ['wiki','pose-0','habitat',animation.portraitBackground??'habitat'])need(name);
    for(const coat of ['','-albino']){
      for(const sex of ['w','m'])for(const stage of ['adult','senior','juvenile'])need(sex+'-'+stage+coat);
      for(const variant of ['',animation.female,animation.juvenile]){
        if(variant===undefined)continue;
        check(!variant || slug.test(variant),'Animationsvariante');
        need((variant?variant+'-':'')+(coat?'albino-':'')+'animation');
        if(animation.swimming)need((variant?variant+'-':'')+(coat?'albino-':'')+'swim-animation');
      }
    }
    check(animation.pauseChance>=0 && animation.pauseChance<=1,'Pausenwahrscheinlichkeit');
    if(animation.juvenileScale!==undefined)check(positive(animation.juvenileScale)&&animation.juvenileScale<=1,'Jungtiergröße');
    if(animation.femaleScale!==undefined)check(positive(animation.femaleScale)&&animation.femaleScale<=2,'Weibchengröße');
    if(entry.style)styles.push(entry.style);
    catalog[id]={animal:{...a,reproduction:r},plan,
      adultReleasePrice,growth,genetics};
    layouts[id]=h;
    wildlife[id]=wiki;
    animations[id]=animation;
    versions[id]=revision(JSON.stringify(images));
  }
  return {styles:styles.join('\n'),catalog,updates:Object.fromEntries(updates),layouts,wildlife,animations,versions};
}

const header='// Automatisch erstellt mit npm run species. Quellen unter species/<id>/.\n';
function table(name,values){
  const rows=Object.entries(values).map(([k,v])=>'  '+JSON.stringify(k)+': '+JSON.stringify(v));
  return 'export const '+name+' = {\n'+rows.join(',\n')+'\n};\n';
}
export function generate(base=root,check=false){
  const {styles,catalog,updates,layouts,wildlife,animations,versions}=compileSpecies(readSpecies(join(base,'species')));
  const outputs={
    'species.css':'/* Automatisch erstellt mit npm run species. */\n'+styles,
    'species-data.js':header+table('registry',catalog)+table('speciesUpdates',updates)+`
const select=key=>Object.fromEntries(Object.entries(registry).map(([id,data])=>[id,data[key]]));
export const species=select('animal');
export const enclosurePlans=select('plan');
export const adultReleasePrices=select('adultReleasePrice');
export const growth=select('growth');
export const genetics=select('genetics');
`,
    'wildlife.js':header+table('wildlife',wildlife),
    'habitat-layouts.js':header+table('habitatLayouts',layouts)+table('animations',animations),
    'image-versions.js':header+table('imageVersions',versions)
  };
  const hash=revision(JSON.stringify(outputs));
  const sw=readFileSync(join(base,'sw.js'),'utf8');
  outputs['sw.js']=sw.replace(/^const cacheName = 'meinzoo-v(\d+)[^']*';/,"const cacheName = 'meinzoo-v$1-"+hash+"';");
  for(const [name,value] of Object.entries(outputs)){
    if(!check)writeFileSync(join(base,name),value);
    else if(readFileSync(join(base,name),'utf8')!==value)throw Error(name+' veraltet. npm run species ausführen.');
  }
  return Object.keys(catalog).length;
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(generate(root,process.argv.includes('--check'))+' Tierarten geprüft');
