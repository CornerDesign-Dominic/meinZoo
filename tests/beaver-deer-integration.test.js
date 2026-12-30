import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {species,genetics,growth,enclosurePlans,newGame,buy,buildEnclosure,assign,canAssign,
  advance,resumeZoo,loadGame,DAY,MONTH,remainingPurchases,enclosureUpgradePrice,upgradeEnclosure,
  stats,breeding,releaseReward,release,releaseCost,releaseTokens,lifeStage,analyzeAnimal,
  setBreedingAutomation,animalAppeal,seniorAge,rollLengthMm,sizeBonus,configureRelease,releaseDefaults} from '../game.js';
import {speciesUpdates} from '../species-data.js';
import {animations} from '../habitat-layouts.js';
import {findSpecies} from '../species-catalog.js';
import {speciesImage} from '../species-images.js';
import {wikiPage,wikiTabKeys,wikiResults} from '../wiki-page.js';
import {pixelPortrait,pixelScene} from '../pixel-zoo.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';

const specs={
 beaver:{name:'Biber',latin:'Castor fiber',price:80,group:{m:[1,1],w:[1,1]},adult:2.5,litter:[1,2],base:14,gestation:105,area:180,cost:9000,senior:[12,15],mortality:16,fertility:[25,55],analysis:750,growth:{means:[80,100],sigma:4,tail:110,half:1},reward:30,feed:9,appeal:22,release:[15,30,6],relsCost:[300,600,120]},
 deer:{name:'Rothirsch',latin:'Cervus elaphus',price:100,group:{m:[1,1],w:[1,2]},adult:2,litter:[1,1],base:15,gestation:235,area:220,cost:12000,senior:[14,18],mortality:19,fertility:[25,55],analysis:900,growth:{means:[175,215],sigma:8,tail:235,half:2},reward:36,feed:11,appeal:26,release:[18,36,7],relsCost:[350,700,140]}
};
function pair(kind) {
 const zoo=newGame(0);zoo.tokens=600;zoo.cash=100000;
 assert.ok(buy(zoo,kind,'m',0));
 const pen=buildEnclosure(zoo,zoo.animals[0].id); assert.ok(pen);
 assert.ok(buy(zoo,kind,'w',0));assert.ok(assign(zoo,zoo.animals[1].id,pen.id));
 for(const a of zoo.animals)a.genes.fertility=50;
 return {zoo,pen,male:zoo.animals[0],female:zoo.animals[1]};
}
for(const [kind,e] of Object.entries(specs)){
 if(!species[kind])continue;
 test(kind+': matches agreed Notion V5 rules',()=>{
  const a=species[kind];
  assert.equal(a.name,e.name);assert.equal(a.climate,'forest');assert.equal(a.price,e.price);
  assert.deepEqual(a.adultGroup,e.group);assert.deepEqual(a.adult,{m:e.adult,w:e.adult});
  assert.deepEqual(a.reproduction,{attempts:1,base:e.base,litter:e.litter,gestation:Math.round(e.gestation*DAY/365),birthInterval:12*MONTH});
  assert.equal(a.appeal,e.appeal);assert.equal(a.feed,e.feed);assert.equal(a.adultReward,e.reward);
  assert.deepEqual(enclosurePlans[kind],{min:3,max:5,area:e.area,fence:'mesh',basePrice:e.cost});
  assert.deepEqual(genetics[kind],{senior:e.senior,mortality:e.mortality,fertility:e.fertility,analysis:e.analysis});
  assert.deepEqual(growth[kind], e.growth);
  assert.ok(speciesUpdates.basis.includes(kind));assert.equal(holdingKind(holdingSpeciesRoute(kind)),kind);
  assert.equal(findSpecies(e.latin)[0][0],kind);
 });
 test(kind+': pair price, enclosure, upgrades, capacity, male/female limits and save migration',()=>{
  const {zoo,pen}=pair(kind);
  assert.equal(zoo.tokens,600-e.price*2);assert.equal(zoo.cash,100000-e.cost);
  assert.equal(breeding(zoo,pen).rate,e.base/100);assert.equal(stats(zoo).feed,e.feed*2);
  assert.ok(upgradeEnclosure(zoo,pen.id));assert.ok(upgradeEnclosure(zoo,pen.id));assert.equal(pen.capacity,5);
  assert.equal(enclosureUpgradePrice(zoo,pen),null);
  assert.ok(buy(zoo,kind,'w',0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),e.group.w[1]>1);
  if(e.group.w[1]>1)assert.ok(assign(zoo,zoo.animals.at(-1).id,pen.id));
  assert.ok(buy(zoo,kind,'m',0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);
  assert.ok(loadGame(structuredClone(zoo),0).animals.every(a=>a.kind===kind));
 });
 test(kind+': pregnancy only after monthly check; correct due/litter and recovery',t=>{
  let {zoo,pen,female}=pair(kind);
  t.mock.method(Math,'random',()=>0);
  advance(zoo,MONTH-1);assert.equal(female.pregnancy,undefined);
  advance(zoo,1);assert.equal(female.pregnancy.due,MONTH+species[kind].reproduction.gestation);
  assert.deepEqual(female.pregnancy.litter,e.litter);
  const due=female.pregnancy.due;
  zoo=loadGame(structuredClone(zoo),0);female=zoo.animals[1];pen=zoo.pens[0];
  advance(zoo,due-zoo.time-1);assert.equal(zoo.animals.length,2);
  Math.random.mock.mockImplementation(()=>.999);
  advance(zoo,1);assert.equal(zoo.animals.length,2+e.litter[1]);
  const cubs=zoo.animals.filter(a=>a.bred);
  assert.ok(cubs.every(a=>a.born===due&&lifeStage(zoo,a)==='Jungtier'));
  assert.equal(cubs.filter(a=>a.pen===pen.id).length,1);
  assert.equal(cubs.filter(a=>a.pen===null).length,e.litter[1]-1);
  assert.equal(female.recoveryUntil,MONTH+12*MONTH);assert.equal(breeding(zoo,pen).rate,0);
 });
 test(kind+': pause breeding and automatic release; exact V5 stage payouts',t=>{
  const {zoo,pen,male,female}=pair(kind);
  t.mock.method(Math,'random',()=>0);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));advance(zoo,MONTH);assert.ok(!female.pregnancy);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));advance(zoo,MONTH);assert.ok(female.pregnancy);
  assert.ok(configureRelease(zoo,pen.id,{...releaseDefaults,newborn:true,normal:100},0));
  const tokens=zoo.tokens;resumeZoo(zoo,female.pregnancy.due);
  assert.equal(zoo.animals.length,2);assert.equal(zoo.tokens,tokens+e.release[0]);
  ['Jungtier','Erwachsen','Senior'].forEach((stage,i)=>{
   assert.equal(releaseCost(kind,stage),e.relsCost[i]);assert.equal(releaseTokens(kind,stage),e.release[i]);
   const a=structuredClone(male);a.bred=true;a.born=zoo.time-(stage==='Jungtier'?0:stage==='Senior'?e.senior[1]:e.adult+1)*DAY;
   const z=structuredClone(zoo);z.animals[0]=a;
   assert.deepEqual(releaseReward(z,a),{cost:e.relsCost[i],tokens:e.release[i]});assert.ok(release(z,a.id));assert.equal(z.tokens,zoo.tokens+e.release[i]);
  });
  assert.equal(releaseReward(zoo,male).tokens,0);
  Object.assign(male,{bred:true,carrier:true,traitKnown:false});
  assert.equal(analyzeAnimal(zoo,male.id),false);zoo.research.unlocked=true;const cash=zoo.cash;
  assert.ok(analyzeAnimal(zoo,male.id));assert.equal(zoo.cash,cash-e.analysis);assert.equal(analyzeAnimal(zoo,male.id),false);
 });
 test(kind+': all 12 portraits and 6 atlases picked by stage, sex and coat; wiki, UI and image paths',()=>{
  const {zoo,male}=pair(kind);
  for(const sex of ['m','w'])for(const albino of [false,true])for(const [born,stage] of [[0,'juvenile'],[-(e.adult+1)*DAY,'adult'],[-(e.senior[1]+1)*DAY,'senior']]){
   const a={...male,sex,albino,born};const portrait=pixelPortrait(zoo,a,{compact:true}),scene=pixelScene(kind,[a],zoo,true,true);
   const variant=stage==='juvenile'?kind+'-cub-':sex==='w'?kind+'-w-':'';
   assert.ok(portrait.includes(speciesImage(kind,sex+'-'+stage+(albino?'-albino':''))));
   assert.ok(scene.includes(speciesImage(kind,variant+(albino?'albino-':'')+'animation')));
   assert.match(scene,/--age-scale:1;/);assert.match(scene,/data-open="animal"/);assert.match(scene,/data-atlas=/);
   for(const [url] of (portrait+scene).matchAll(/\.\/species\/[^"')]+/g))assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
  }
  assert.ok(wikiResults({query:e.name}).includes('data-wiki-kind="'+kind+'"'));
  for(const tab of wikiTabKeys){const html=wikiPage({kind,tab},zoo);assert.ok(html.includes(e.name));assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)}
 });
 test(kind+': PWA fetches all art with version and re-serves same URLs when offline',async()=>{
  const handlers={},cache=new Map(),hits=[];let online=true,preloaded;
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
   self:{location:{origin:'https://test.invalid'},navigator:{get onLine(){return online}},skipWaiting(){},addEventListener:(k,fn)=>handlers[k]=fn},
   URL,caches:{open:async()=>({addAll:async files=>{preloaded=files},match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},
   fetch:async req=>{assert.ok(online,'Network request in offline mode');hits.push(req.url);return new Response('asset',{headers:{'content-type':'image/webp'}})}
  });
  let wait;handlers.install({waitUntil:p=>wait=p});await wait;
  assert.ok(preloaded.includes('./species-data.js'));assert.ok(!preloaded.some(p=>p.includes('/species/'+kind+'/')));
  const names=['habitat','wiki','pose-0',...['',kind+'-w-',kind+'-cub-'].flatMap(p=>['','albino-'].flatMap(c=>animations[kind].swimming?[p+c+'animation',p+c+'swim-animation']:[p+c+'animation'])),
   ...['m','w'].flatMap(s=>['juvenile','adult','senior'].flatMap(a=>['','-albino'].map(c=>s+'-'+a+c)))];
  async function get(name){
   let result;handlers.fetch({request:{method:'GET',url:new URL(speciesImage(kind,name),'https://test.invalid/').href},respondWith:p=>result=p});
   assert.equal((await result).status,200);
  }
  for(const name of names)await get(name);online=false;for(const name of names)await get(name);assert.equal(hits.length,names.length);
 });
}
