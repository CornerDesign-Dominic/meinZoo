import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {species,genetics,growth,enclosurePlans,newGame,buy,buildEnclosure,assign,canAssign,
  advance,resumeZoo,loadGame,DAY,MONTH,remainingPurchases,enclosureUpgradePrice,upgradeEnclosure,
  stats,breeding,releaseReward,release,releaseCost,releaseTokens,lifeStage,analyzeAnimal,
  setBreedingAutomation,animalAppeal,seniorAge,rollLengthMm,sizeBonus,configureRelease,releaseDefaults} from '../game.js';
import {speciesUpdates} from '../species-data.js';
import {findSpecies} from '../species-catalog.js';
import {speciesImage} from '../species-images.js';
import {wikiPage,wikiTabKeys,wikiResults} from '../wiki-page.js';
import {pixelPortrait,pixelScene} from '../pixel-zoo.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';
const kind='badger';
function pair(){
  const zoo=newGame(0);
  assert.ok(buy(zoo,kind,'m',0));
  const pen=buildEnclosure(zoo,zoo.animals[0].id);
  assert.ok(pen);assert.ok(buy(zoo,kind,'w',0));assert.ok(assign(zoo,zoo.animals[1].id,pen.id));
  for(const a of zoo.animals)a.genes.fertility=50;
  return {zoo,pen,male:zoo.animals[0],female:zoo.animals[1]};
}
test('Badger matches Notion V5 and is available across all active species registrations',()=>{
  const a=species[kind];assert.deepEqual(Object.keys(species).sort(),['badger','bear','beaver','deer','ibex','koala','lynx','tiger','wolf','wombat']);
  assert.equal(a.name,'Dachs');assert.equal(a.climate,'forest');assert.equal(a.price,32);
  assert.deepEqual(a.adultGroup,{m:[1,1],w:[1,2]});assert.deepEqual(a.adult,{m:1.5,w:1.5});
  assert.deepEqual(a.reproduction,{attempts:1,base:14,litter:[1,2],gestation:Math.round(180*DAY/365),birthInterval:12*MONTH});
  assert.equal(a.appeal,15);assert.equal(a.feed,6);assert.equal(a.adultReward,12);
  assert.deepEqual(enclosurePlans[kind],{min:3,max:5,area:110,fence:'mesh',basePrice:4500});
  assert.deepEqual(genetics[kind],{senior:[8,11],mortality:12,fertility:[30,60],analysis:350});
  assert.deepEqual(growth[kind],{means:[65,85],sigma:4,tail:95,half:1});
  assert.ok(speciesUpdates.basis.includes(kind));assert.equal(holdingKind(holdingSpeciesRoute(kind)),kind);
  assert.equal(findSpecies('Meles meles')[0][0],kind);
});
test('starter pair consumes 64 TM, builds at 4500 ZG, expands at correct cost, respects purchase and group limits',()=>{
  const {zoo,pen}=pair();
  assert.equal(zoo.tokens,0);assert.equal(zoo.cash,3500);assert.equal(remainingPurchases(zoo,kind,0),2);
  assert.equal(breeding(zoo,pen).rate,.14);assert.equal(stats(zoo).feed,12);
  assert.equal(enclosureUpgradePrice(zoo,pen),1125);assert.ok(upgradeEnclosure(zoo,pen.id));
  assert.equal(enclosureUpgradePrice(zoo,pen),1575);assert.ok(upgradeEnclosure(zoo,pen.id));
  assert.equal(zoo.cash,800);assert.equal(pen.capacity,5);assert.equal(enclosureUpgradePrice(zoo,pen),null);
  zoo.tokens=64;assert.ok(buy(zoo,kind,'w',0));assert.ok(assign(zoo,zoo.animals.at(-1).id,pen.id));
  assert.ok(buy(zoo,kind,'m',0));assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);
  assert.equal(remainingPurchases(zoo,kind,0),0);
  assert.ok(loadGame(structuredClone(zoo),0).animals.every(a=>a.kind===kind));
});
test('pregnancy starts on monthly attempt, delivers within [1,2] exactly on due date, recovery lasts 12 months from conception',t=>{
  let {zoo,pen,female}=pair();
  t.mock.method(Math,'random',()=>0);
  advance(zoo,MONTH-1);assert.equal(female.pregnancy,undefined);
  advance(zoo,1);assert.equal(female.pregnancy.due,MONTH+species[kind].reproduction.gestation);
  assert.deepEqual(female.pregnancy.litter,[1,2]);
  const due=female.pregnancy.due;
  zoo=loadGame(structuredClone(zoo),0);female=zoo.animals[1];pen=zoo.pens[0];
  advance(zoo,due-zoo.time-1);assert.equal(zoo.animals.length,2);
  Math.random.mock.mockImplementation(()=>.999);
  advance(zoo,1);assert.equal(zoo.animals.length,4);
  const cubs=zoo.animals.filter(a=>a.bred);
  assert.ok(cubs.every(a=>a.born===due&&lifeStage(zoo,a)==='Jungtier'));
  assert.equal(cubs.filter(a=>a.pen===pen.id).length,1);
  assert.equal(cubs.filter(a=>a.pen===null).length,1);
  assert.equal(female.recoveryUntil,MONTH+12*MONTH);assert.equal(breeding(zoo,pen).rate,0);
});
test('breeding disabled and automatic release work; stage payouts and gene lab cost match V5',t=>{
  const {zoo,pen,male,female}=pair();
  t.mock.method(Math,'random',()=>0);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));advance(zoo,MONTH);assert.ok(!female.pregnancy);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));advance(zoo,MONTH);assert.ok(female.pregnancy);
  assert.ok(configureRelease(zoo,pen.id,{...releaseDefaults,newborn:true,normal:100},0));
  const tokens=zoo.tokens;resumeZoo(zoo,female.pregnancy.due);
  assert.equal(zoo.animals.length,2);assert.equal(zoo.tokens,tokens+6);
  for(const [stage,cost,reward] of [['Jungtier',150,6],['Erwachsen',300,12],['Senior',60,2]]){
    assert.equal(releaseCost(kind,stage),cost);assert.equal(releaseTokens(kind,stage),reward);
    const a=structuredClone(male);a.bred=true;a.born=zoo.time-(stage==='Jungtier'?0:stage==='Senior'?11:2)*DAY;
    const z=structuredClone(zoo);z.animals[0]=a;
    assert.deepEqual(releaseReward(z,a),{cost,tokens:reward});
    assert.ok(release(z,a.id));assert.equal(z.tokens,zoo.tokens+reward);
  }
  assert.equal(releaseReward(zoo,male).tokens,0);
  Object.assign(male,{bred:true,carrier:true,traitKnown:false});
  assert.equal(analyzeAnimal(zoo,male.id),false);
  zoo.research.unlocked=true;const cash=zoo.cash;assert.ok(analyzeAnimal(zoo,male.id));
  assert.equal(zoo.cash,cash-350);assert.equal(analyzeAnimal(zoo,male.id),false);
  assert.equal(seniorAge({kind,genes:0}),8);assert.equal(seniorAge({kind,genes:100}),11);
  assert.equal(rollLengthMm({kind,genes:0},()=>0),650);assert.equal(rollLengthMm({kind,genes:100},()=>0),850);
  assert.equal(sizeBonus({kind,lengthMm:1050}),15);
  assert.equal(animalAppeal({kind,genes:25,lengthMm:750}),15);
  assert.equal(animalAppeal({kind,genes:25,lengthMm:750,albino:true}),22.5);
});
test('all portraits, atlas variants, deferred interactive UI and wiki paths resolve correctly',()=>{
  const {zoo,male}=pair();
  for(const sex of ['m','w'])for(const albino of [false,true])for(const [born,stage] of [[0,'juvenile'],[-3*DAY,'adult'],[-12*DAY,'senior']]){
    const a={...male,sex,albino,born};
    const portrait=pixelPortrait(zoo,a,{compact:true}),scene=pixelScene(kind,[a],zoo,true,true);
    const variant=stage==='juvenile'?'badger-cub-':sex==='w'?'badger-w-':'';
    assert.ok(portrait.includes(speciesImage(kind,sex+'-'+stage+(albino?'-albino':''))));
    assert.ok(scene.includes(speciesImage(kind,variant+(albino?'albino-':'')+'animation')));
    assert.match(scene,/--age-scale:1;/);assert.match(scene,/--resident-width:6\.4%/);
    assert.match(scene,/data-open="animal"/);assert.match(scene,/data-atlas=/);
    for(const [url] of (portrait+scene).matchAll(/\.\/species\/[^"')]+/g))
      assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
  }
  assert.match(wikiResults({query:'Dachs'}),/data-wiki-kind="badger"/);
  for(const tab of wikiTabKeys){const html=wikiPage({kind,tab},zoo);assert.match(html,/Dachs/);assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/)}
});
test('PWA caches all badger images on demand and serves them offline with versioned urls',async()=>{
  const handlers={},cache=new Map(),hits=[];let online=true,preloaded;
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
    self:{location:{origin:'https://test.invalid'},navigator:{get onLine(){return online}},skipWaiting(){},addEventListener:(k,fn)=>handlers[k]=fn},
    URL,caches:{open:async()=>({addAll:async files=>{preloaded=files},match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},
    fetch:async req=>{assert.ok(online,'Network request in offline mode');hits.push(req.url);return new Response('asset',{headers:{'content-type':'image/webp'}})}
  });
  let wait;handlers.install({waitUntil:p=>wait=p});await wait;
  assert.ok(preloaded.includes('./species-data.js'));assert.ok(!preloaded.some(p=>p.includes('/species/badger/')));
  const names=['habitat','wiki','pose-0',...['','badger-w-','badger-cub-'].flatMap(p=>['','albino-'].map(c=>p+c+'animation')),
    ...['m','w'].flatMap(s=>['juvenile','adult','senior'].flatMap(a=>['','-albino'].map(c=>s+'-'+a+c)))];
  async function get(name){
    let result;handlers.fetch({request:{method:'GET',url:new URL(speciesImage(kind,name),'https://test.invalid/').href},respondWith:p=>result=p});
    assert.equal((await result).status,200);
  }
  for(const name of names)await get(name);online=false;for(const name of names)await get(name);
  assert.equal(hits.length,names.length);
});
