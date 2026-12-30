import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {species,genetics,growth,enclosurePlans,newGame,buy,buildEnclosure,assign,canAssign,
  advance,resumeZoo,loadGame,DAY,MONTH,enclosureUpgradePrice,upgradeEnclosure,
  breeding,release,releaseTokens,lifeStage} from '../game.js';
import {speciesUpdates} from '../species-data.js';
import {findSpecies} from '../species-catalog.js';
import {speciesImage} from '../species-images.js';
import {wikiPage,wikiTabKeys,wikiResults} from '../wiki-page.js';
import {pixelPortrait,pixelScene} from '../pixel-zoo.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';
const specs={koala:{price:500,base:10,litter:[1,1],gestation:35,birthInterval:18,area:240,basePrice:35000,growth:[60,80],reward:180},
 tiger:{price:700,base:5,litter:[2,3],gestation:110,birthInterval:24,area:400,basePrice:45000,growth:[190,230],reward:220}};
function pair(kind){
 let zoo=newGame(0);zoo.cash=500000;zoo.tokens=10000;
 assert.ok(buy(zoo,kind,'m',0));const pen=buildEnclosure(zoo,zoo.animals.at(-1).id);assert.ok(pen);
 assert.ok(buy(zoo,kind,'w',0));assert.ok(assign(zoo,zoo.animals.at(-1).id,pen.id));
 for(const a of zoo.animals)a.genes.fertility=50;
 return {zoo,pen,male:zoo.animals[0],female:zoo.animals[1]};
}
for(const [kind,v] of Object.entries(specs)){
 test(kind+' Notion V5 rules, purchase, limit, upgrade, save/reload',()=>{
  const a=species[kind];assert.equal(a.price,v.price);assert.equal(a.climate,'forest');
  assert.deepEqual(a.adultGroup,{m:[1,1],w:[1,1]});
  assert.equal(a.adultReward,v.reward);
  assert.deepEqual(a.reproduction,{attempts:1,base:v.base,litter:v.litter,gestation:Math.round(v.gestation*DAY/365),birthInterval:v.birthInterval*MONTH});
  assert.equal(enclosurePlans[kind].area,v.area);assert.equal(enclosurePlans[kind].basePrice,v.basePrice);
  assert.deepEqual(growth[kind].means,v.growth);
  assert.ok(speciesUpdates.basis.includes(kind));
  assert.equal(findSpecies(a.latin)[0][0],kind);
  assert.equal(holdingKind(holdingSpeciesRoute(kind)),kind);
  const {zoo,pen}=pair(kind);assert.equal(zoo.tokens,10000-2*v.price);assert.equal(zoo.cash,500000-v.basePrice);
  assert.equal(breeding(zoo,pen).rate,v.base/100);
  assert.ok(upgradeEnclosure(zoo,pen.id));assert.ok(upgradeEnclosure(zoo,pen.id));assert.equal(pen.capacity,5);assert.equal(enclosureUpgradePrice(zoo,pen),null);
  for(const sex of ['m','w']){assert.ok(buy(zoo,kind,sex,0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false)}
  const saved=loadGame(structuredClone(zoo),0);
  assert.equal(saved.pens[0].capacity,5);assert.equal(saved.animals.length,4);assert.ok(saved.animals.every(a=>a.kind===kind));
 });
 test(kind+' gestation, litter, recovery, release TM',t=>{
  let {zoo,pen,female}=pair(kind);
  t.mock.method(Math,'random',()=>0);
  assert.ok(upgradeEnclosure(zoo,pen.id));assert.ok(upgradeEnclosure(zoo,pen.id));
  advance(zoo,MONTH-1);assert.equal(female.pregnancy,undefined);advance(zoo,1);
  assert.ok(female.pregnancy);const due=MONTH+species[kind].reproduction.gestation;
  assert.equal(female.pregnancy.due,due);assert.deepEqual(female.pregnancy.litter,v.litter);
  zoo=loadGame(structuredClone(zoo),0);female=zoo.animals[1];
  advance(zoo,due-zoo.time-1);assert.equal(zoo.animals.length,2);
  Math.random.mock.mockImplementation(()=>.999);advance(zoo,1);
  const babies=zoo.animals.filter(a=>a.bred);
  assert.equal(babies.length,v.litter[1]);assert.ok(babies.every(a=>a.born===due&&lifeStage(zoo,a)==='Jungtier'));
  assert.equal(female.recoveryUntil,MONTH+v.birthInterval*MONTH);
  let balance=zoo.tokens;
  for(const a of babies){assert.ok(release(zoo,a.id));balance+=releaseTokens(kind,'Jungtier')}
  assert.equal(zoo.tokens,balance);
 });
 test(kind+' all portrait and atlas variants, deferred scenes, and wiki tabs',()=>{
  const {zoo,male}=pair(kind);
  for(const sex of ['m','w'])for(const albino of [false,true])for(const [born,stage] of [[0,'juvenile'],[-5*DAY,'adult'],[-25*DAY,'senior']]){
   const a={...male,sex,albino,born};const portrait=pixelPortrait(zoo,a,{compact:true}),scene=pixelScene(kind,[a],zoo,true,true);
   const variant=stage==='juvenile'?kind+'-cub-':sex==='w'?kind+'-w-':'';
   assert.ok(portrait.includes(speciesImage(kind,sex+'-'+stage+(albino?'-albino':''))));
   assert.ok(scene.includes(speciesImage(kind,variant+(albino?'albino-':'')+'animation')));
   assert.match(scene,/data-open="animal"/);assert.match(scene,/data-atlas=/);
   for(const [url] of (portrait+scene).matchAll(/\.\/species\/[^"')]+/g))assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
  }
  assert.match(wikiResults({query:species[kind].name}),new RegExp('data-wiki-kind="'+kind+'"'));
  for(const tab of wikiTabKeys){const html=wikiPage({kind,tab},zoo);assert.ok(html.includes(species[kind].name));assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)}
 });
}
test('both species cache every versioned image on-demand and serve them offline',async()=>{
 const handlers={},cache=new Map(),hits=[];let online=true,preloaded;
 runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
  self:{location:{origin:'https://test.invalid'},navigator:{get onLine(){return online}},skipWaiting(){},addEventListener:(k,fn)=>handlers[k]=fn},
  URL,caches:{open:async()=>({addAll:async files=>{preloaded=files},match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},
  fetch:async req=>{assert.ok(online,'Network request in offline mode');hits.push(req.url);return new Response('asset',{headers:{'content-type':'image/webp'}})}
 });
 let wait;handlers.install({waitUntil:p=>wait=p});await wait;
 assert.ok(preloaded.includes('./species-data.js'));assert.ok(preloaded.includes('./assets/ui-status-en.webp'));
 const urls=Object.keys(specs).flatMap(kind=>['habitat','wiki','pose-0',...['',kind+'-w-',kind+'-cub-'].flatMap(p=>['','albino-'].map(c=>p+c+'animation')),
 ...['m','w'].flatMap(s=>['juvenile','adult','senior'].flatMap(a=>['','-albino'].map(c=>s+'-'+a+c)))].map(name=>speciesImage(kind,name)));
 async function get(url){let result;handlers.fetch({request:{method:'GET',url:new URL(url,'https://test.invalid/').href},respondWith:p=>result=p});assert.equal((await result).status,200)}
 for(const url of urls)await get(url);online=false;for(const url of urls)await get(url);assert.equal(hits.length,urls.length);
});
