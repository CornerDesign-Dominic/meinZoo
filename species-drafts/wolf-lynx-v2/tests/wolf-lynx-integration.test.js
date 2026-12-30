// Run after copying the two complete art folders into a TEST COPY of
// the game, and placing this script in that copy's tests/ directory.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {species,genetics,growth,enclosurePlans,newGame,buy,buildEnclosure,assign,canAssign,
  advance,loadGame,DAY,MONTH,enclosureUpgradePrice,upgradeEnclosure,
  stats,breeding,releaseReward,releaseCost,releaseTokens,lifeStage} from '../game.js';
import {speciesUpdates} from '../species-data.js';
import {findSpecies} from '../species-catalog.js';
import {speciesImage} from '../species-images.js';
import {wikiPage,wikiTabKeys,wikiResults} from '../wiki-page.js';
import {pixelPortrait,pixelScene} from '../pixel-zoo.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';
const specs={wolf:{name:'Wolf',latin:'Canis lupus',price:120,adult:{m:2,w:2},base:8,litter:[2,3],gestation:63,interval:12,area:240,cost:15000,appeal:32,feed:14,reward:40,release:800,senior:[9,12],mortality:13,fertility:[20,50],analysis:1250,growth:{means:[105,145],sigma:8,tail:165,half:2}},lynx:{name:'Eurasischer Luchs',latin:'Lynx lynx',price:180,adult:{m:2.5,w:2},base:11,litter:[1,2],gestation:70,interval:14,area:210,cost:18000,appeal:39,feed:16,reward:54,release:1000,senior:[13,17],mortality:18,fertility:[15,45],analysis:2000,growth:{means:[85,115],sigma:6,tail:130,half:1.5}}};
function pair(kind){const zoo=newGame(0);zoo.cash=100000;zoo.tokens=10000;assert.ok(buy(zoo,kind,'m',0));const pen=buildEnclosure(zoo,zoo.animals[0].id);assert.ok(pen);assert.ok(buy(zoo,kind,'w',0));assert.ok(assign(zoo,zoo.animals[1].id,pen.id));for(const a of zoo.animals)a.genes.fertility=50;return {zoo,pen,male:zoo.animals[0],female:zoo.animals[1]}}
for(const [kind,s] of Object.entries(specs)){
test(kind+' V5 schema, purchases, husbandry limits and reload',()=>{
 const a=species[kind];assert.equal(a.name,s.name);assert.equal(a.climate,'forest');assert.equal(a.price,s.price);assert.deepEqual(a.adult,s.adult);assert.deepEqual(a.adultGroup,{m:[1,1],w:[1,1]});assert.deepEqual(a.reproduction,{attempts:1,base:s.base,litter:s.litter,gestation:Math.round(s.gestation*DAY/365),birthInterval:s.interval*MONTH});
 assert.deepEqual(enclosurePlans[kind],{min:3,max:5,area:s.area,fence:'steel',basePrice:s.cost});assert.deepEqual(genetics[kind],{senior:s.senior,mortality:s.mortality,fertility:s.fertility,analysis:s.analysis});assert.deepEqual(growth[kind],s.growth);
 assert.equal(a.appeal,s.appeal);assert.equal(a.feed,s.feed);assert.equal(a.adultReward,s.reward);
 const {zoo,pen,male}=pair(kind);assert.equal(zoo.tokens,10000-2*s.price);assert.equal(zoo.cash,100000-s.cost);assert.equal(breeding(zoo,pen).rate,s.base/100);assert.equal(stats(zoo).feed,s.feed*2);
 assert.ok(upgradeEnclosure(zoo,pen.id));assert.ok(upgradeEnclosure(zoo,pen.id));assert.equal(pen.capacity,5);
 assert.ok(buy(zoo,kind,'m',0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);assert.ok(buy(zoo,kind,'w',0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);
 assert.equal(releaseCost(kind,'Erwachsen'),s.release);assert.equal(releaseTokens(kind,'Erwachsen'),s.reward);assert.equal(releaseReward(zoo,male).tokens,0);
 assert.ok(loadGame(structuredClone(zoo),0).animals.every(a=>a.kind===kind));assert.ok(speciesUpdates.basis.includes(kind));assert.equal(holdingKind(holdingSpeciesRoute(kind)),kind);assert.equal(findSpecies(s.latin)[0][0],kind);
});
test(kind+' gestation, litter size and cooldown',t=>{
 const {zoo,pen,female}=pair(kind);t.mock.method(Math,'random',()=>0);
 advance(zoo,MONTH-1);assert.equal(female.pregnancy,undefined);advance(zoo,1);assert.ok(female.pregnancy);assert.equal(female.pregnancy.due,MONTH+species[kind].reproduction.gestation);assert.deepEqual(female.pregnancy.litter,s.litter);
 const due=female.pregnancy.due;advance(zoo,due-zoo.time-1);assert.equal(zoo.animals.length,2);Math.random.mock.mockImplementation(()=>.999);advance(zoo,1);assert.equal(zoo.animals.length,2+s.litter[1]);assert.ok(zoo.animals.filter(a=>a.bred).every(a=>a.born===due&&lifeStage(zoo,a)==='Jungtier'));assert.equal(female.recoveryUntil,MONTH+s.interval*MONTH);
});
test(kind+' all portrait and atlas variants, deferred scene and wiki paths',()=>{
 const {zoo,male}=pair(kind);
 for(const sex of ['m','w'])for(const albino of [false,true])for(const [born,stage] of [[0,'juvenile'],[-4*DAY,'adult'],[-19*DAY,'senior']]){
  const a={...male,sex,albino,born};const portrait=pixelPortrait(zoo,a,{compact:true}),scene=pixelScene(kind,[a],zoo,true,true);
  const variant=stage==='juvenile'?kind+'-cub-':sex==='w'?kind+'-w-':'';assert.ok(portrait.includes(speciesImage(kind,sex+'-'+stage+(albino?'-albino':''))));assert.ok(scene.includes(speciesImage(kind,variant+(albino?'albino-':'')+'animation')));
  for(const [url] of (portrait+scene).matchAll(/\.\/species\/[^"')]+/g))assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
 }
 assert.match(wikiResults({query:s.name}),new RegExp('data-wiki-kind="'+kind+'"'));
 for(const tab of wikiTabKeys){const html=wikiPage({kind,tab},zoo);assert.match(html,new RegExp(s.name));assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)}
});
test(kind+' all 21 image assets cached on demand and available offline',async()=>{
 const handlers={},cache=new Map(),hits=[];let online=true,preloaded;
 runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{self:{location:{origin:'https://test.invalid'},navigator:{get onLine(){return online}},skipWaiting(){},addEventListener:(k,fn)=>handlers[k]=fn},URL,caches:{open:async()=>({addAll:async files=>{preloaded=files},match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},fetch:async req=>{assert.ok(online,'Network request in offline mode');hits.push(req.url);return new Response('asset',{headers:{'content-type':'image/webp'}})}});
 let wait;handlers.install({waitUntil:p=>wait=p});await wait;assert.ok(preloaded.includes('./species-data.js'));
 const names=['habitat','wiki','pose-0',...['',kind+'-w-',kind+'-cub-'].flatMap(p=>['','albino-'].map(c=>p+c+'animation')),...['m','w'].flatMap(s=>['juvenile','adult','senior'].flatMap(a=>['','-albino'].map(c=>s+'-'+a+c)))];
 async function get(name){assert.ok(existsSync(new URL('../'+speciesImage(kind,name),import.meta.url)));let result;handlers.fetch({request:{method:'GET',url:new URL(speciesImage(kind,name),'https://test.invalid/').href},respondWith:p=>result=p});assert.equal((await result).status,200)}
 for(const name of names)await get(name);online=false;for(const name of names)await get(name);assert.equal(hits.length,names.length);
});
}
