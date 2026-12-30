import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {compileSpecies,readSpecies} from '../scripts/build-species.js';
import {species,genetics,growth,enclosurePlans,newGame,buy,buildEnclosure,assign,canAssign,
  advance,resumeZoo,loadGame,DAY,MONTH,remainingPurchases,enclosureUpgradePrice,upgradeEnclosure,
  stats,breeding,releaseReward,release,releaseCost,releaseTokens,lifeStage,analyzeAnimal,
  setBreedingAutomation,animalAppeal,seniorAge,rollLengthMm,sizeBonus,attemptCount,pregnancyRate,
  configureRelease,releaseDefaults,breedingBookPage} from '../game.js';
import {speciesUpdates} from '../species-data.js';
import {findSpecies} from '../species-catalog.js';
import {speciesImage} from '../species-images.js';
import {wikiPage,wikiTabKeys,wikiResults} from '../wiki-page.js';
import {pixelPortrait,pixelScene} from '../pixel-zoo.js';
import {holdingKind,holdingSpeciesRoute} from '../routes.js';

const kind='ibex';
const makePair=()=>{
  const zoo=newGame(0);
  assert.ok(buy(zoo,kind,'m',0));
  const pen=buildEnclosure(zoo,zoo.animals[0].id);
  assert.ok(pen);
  assert.ok(buy(zoo,kind,'w',0));
  assert.ok(assign(zoo,zoo.animals[1].id,pen.id));
  for (const animal of zoo.animals) animal.genes.fertility=50;
  return {zoo,pen,male:zoo.animals[0],female:zoo.animals[1]};
};

test('Notion V5 values, exact timings, species registration and active release catalog',()=>{
  const a=species.ibex;
  assert.equal(a.name,'Alpensteinbock');
  assert.equal(a.climate,'forest');
  assert.equal(a.price,24);
  assert.deepEqual(a.adultGroup,{m:[1,1],w:[1,2]});
  assert.deepEqual(a.adult,{m:1.5,w:2});
  assert.deepEqual(a.reproduction,{attempts:1,base:27,litter:[1,1],gestation:Math.round(170*DAY/365),birthInterval:12*MONTH});
  assert.equal(a.appeal,12);
  assert.equal(a.feed,6);
  assert.equal(a.adultReward,10);
  assert.deepEqual(enclosurePlans.ibex,{min:3,max:5,area:120,fence:'mesh',basePrice:3500});
  assert.deepEqual(genetics.ibex,{senior:[11,14],mortality:15,fertility:[30,60],analysis:250});
  assert.deepEqual(growth.ibex,{means:[105,135],sigma:6,tail:150,half:1.5});
  assert.deepEqual(Object.keys(species),['wombat','bear','ibex','badger','beaver','deer','wolf','lynx','koala','tiger']);
  assert.ok(speciesUpdates.basis.includes(kind));
  assert.equal(holdingKind(holdingSpeciesRoute(kind)),kind);
  assert.equal(findSpecies('Capra ibex')[0][0],kind);
  assert.equal(findSpecies('Alpensteinbock')[0][0],kind);
});

test('starter can buy a pair, build and upgrade to 5; no extra coins or duplicate enclosure',()=>{
  const {zoo,pen}=makePair();
  assert.equal(zoo.tokens,16);
  assert.equal(zoo.cash,4500);
  assert.equal(remainingPurchases(zoo,kind,0),2);
  assert.equal(breeding(zoo,pen).rate,.27);
  assert.equal(stats(zoo).feed,12);
  assert.equal(pen.capacity,3);
  assert.equal(pen.area,120);
  assert.equal(pen.fence,'mesh');
  assert.equal(enclosureUpgradePrice(zoo,pen),875);
  assert.ok(upgradeEnclosure(zoo,pen.id));
  assert.equal(enclosureUpgradePrice(zoo,pen),1225);
  assert.ok(upgradeEnclosure(zoo,pen.id));
  assert.equal(zoo.cash,2400);
  assert.equal(pen.capacity,5);
  assert.equal(enclosureUpgradePrice(zoo,pen),null);
  assert.equal(upgradeEnclosure(zoo,pen.id),false);
  assert.equal(buy(zoo,kind,'m',0),false);
  zoo.tokens=48;
  assert.ok(buy(zoo,kind,'w',0));
  assert.ok(assign(zoo,zoo.animals.at(-1).id,pen.id));
  assert.ok(buy(zoo,kind,'m',0));
  assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);
  assert.equal(buildEnclosure(zoo,zoo.animals.at(-1).id),null);
  zoo.tokens=100;
  assert.equal(remainingPurchases(zoo,kind,0),0);
  assert.equal(buy(zoo,kind,'w',0),false);
  assert.ok(buy(zoo,kind,'w',DAY));
  assert.equal(canAssign(zoo,zoo.animals.at(-1),pen),false);
  assert.equal(stats(zoo).feed,18);
});

test('purchase genes, maturity, genetic growth, senior and albino appeal',()=>{
  const {zoo,male,female}=makePair();
  assert.equal(-male.born/DAY,1.5);
  assert.equal(-female.born/DAY,2);
  for(const a of zoo.animals){
    assert.equal(lifeStage(zoo,a),'Erwachsen');
    assert.ok(a.lengthMm>0);
    assert.ok(!a.albino&&!a.carrier&&a.traitKnown);
  }
  for(const seed of [0,.5,.999999]){
    let z=newGame(0);
    const original=Math.random;
    try{Math.random=()=>seed;assert.ok(buy(z,kind,'m',0));}
    finally{Math.random=original;}
    assert.ok(z.animals[0].genes.fertility>=30&&z.animals[0].genes.fertility<=60);
  }
  assert.equal(seniorAge({kind,genes:0}),11);
  assert.equal(seniorAge({kind,genes:100}),14);
  assert.equal(rollLengthMm({kind,genes:0},()=>0),1050);
  assert.equal(rollLengthMm({kind,genes:100},()=>0),1350);
  assert.equal(sizeBonus({kind,lengthMm:1650}),15);
  assert.equal(animalAppeal({kind,genes:25,lengthMm:1200}),12);
  assert.equal(animalAppeal({kind,genes:25,lengthMm:1200,albino:true}),18);
  assert.equal(attemptCount({kind,genes:50},.99),1);
  assert.equal(attemptCount({kind,genes:100},.49),2);
  assert.equal(pregnancyRate(.27,{genes:50}),.27);
});

test('no immediate pregnancy; one baby exactly at due date; recovery and reload preserve timing',t=>{
  let {zoo,pen,male,female}=makePair();
  t.mock.method(Math,'random',()=>0);
  advance(zoo,MONTH-1);
  assert.equal(female.pregnancy,undefined);
  advance(zoo,1);
  assert.equal(female.pregnancy.due,MONTH+species.ibex.reproduction.gestation);
  assert.deepEqual(female.pregnancy.litter,[1,1]);
  const due=female.pregnancy.due;
  zoo=loadGame(structuredClone(zoo),0);
  female=zoo.animals[1];pen=zoo.pens[0];
  advance(zoo,due-zoo.time-1);
  assert.equal(zoo.animals.length,2);
  advance(zoo,1);
  assert.equal(zoo.animals.length,3);
  const baby=zoo.animals[2];
  assert.equal(baby.born,due);
  assert.equal(lifeStage(zoo,baby),'Jungtier');
  assert.equal(baby.kind,kind);
  assert.equal(stats(zoo).feed,15);
  assert.equal(female.recoveryUntil,MONTH+12*MONTH);
  assert.equal(breeding(zoo,pen).rate,0);
  advance(zoo,female.recoveryUntil-zoo.time-1);
  assert.ok(!female.pregnancy);
  assert.equal(zoo.animals.length,3);
  advance(zoo,1);
  assert.ok(female.pregnancy);
  assert.equal(zoo.animals.length,3);
});

test('pregnancy pause, failed attempts, overflow and auto-release use the same rules as other animals',t=>{
  const {zoo,pen,male,female}=makePair();
  t.mock.method(Math,'random',()=>.999);
  advance(zoo,MONTH);
  assert.ok(!female.pregnancy);
  Math.random.mock.mockImplementation(()=>0);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));
  advance(zoo,MONTH*2);
  assert.ok(!female.pregnancy);
  assert.ok(setBreedingAutomation(pen,'breedingPaused'));
  advance(zoo,MONTH);
  const due=female.pregnancy.due;
  assert.ok(configureRelease(zoo,pen.id,{...releaseDefaults,newborn:true,normal:100},0));
  const tokens=zoo.tokens;
  const report=resumeZoo(zoo,due);
  assert.equal(report.expenses,100);
  assert.equal(zoo.tokens,tokens+5);
  assert.equal(zoo.animals.length,2);
  assert.equal(breedingBookPage(zoo,kind).totals.released,1);
});

test('release costs and rewards by life stage, no purchased-animal coin exploit, gene analysis once',()=>{
  const {zoo,male}=makePair();
  for(const [stage,cost,tokens] of [['Jungtier',100,5],['Erwachsen',200,10],['Senior',40,2]]){
    assert.equal(releaseCost(kind,stage),cost);
    assert.equal(releaseTokens(kind,stage),tokens);
    const a=structuredClone(male);
    a.born=stage==='Jungtier'?0:stage==='Senior'?-14*DAY:-2*DAY;
    a.bred=true;
    const z=structuredClone(zoo);
    z.animals[0]=a;
    assert.deepEqual(releaseReward(z,a),{cost,tokens});
    const old=z.tokens, cash=z.cash;
    assert.ok(release(z,a.id));
    assert.equal(z.tokens,old+tokens);
    assert.equal(z.cash,cash-cost);
  }
  assert.equal(releaseReward(zoo,male).tokens,0);
  Object.assign(male,{bred:true,carrier:true,traitKnown:false});
  assert.equal(analyzeAnimal(zoo,male.id),false);
  zoo.research.unlocked=true;
  const cash=zoo.cash;
  assert.ok(analyzeAnimal(zoo,male.id));
  assert.equal(zoo.cash,cash-250);
  assert.equal(analyzeAnimal(zoo,male.id),false);
});

test('all 12 portraits and 6 atlases resolve; interactive scene and wiki markup use registered paths',()=>{
  const {zoo,male}=makePair();
  for(const sex of ['m','w'])for(const albino of [false,true])for(const [born,stage] of [[0,'juvenile'],[-3*DAY,'adult'],[-14*DAY,'senior']]){
    const a={...male,sex,albino,born};
    const portrait=pixelPortrait(zoo,a,{compact:true});
    const scene=pixelScene(kind,[a],zoo,true,true);
    const variant=stage==='juvenile'?'ibex-cub-':sex==='w'?'ibex-w-':'';
    const atlas=variant+(albino?'albino-':'')+'animation';
    assert.ok(portrait.includes(speciesImage(kind,sex+'-'+stage+(albino?'-albino':''))));
    assert.ok(scene.includes(speciesImage(kind,atlas)));
    const scale=stage==='juvenile'?.8:sex==='w'?.9:1;
    assert.ok(scene.includes('--age-scale:'+scale+';'));
    assert.ok(scene.includes('--resident-width:16.5%'));
    assert.match(scene,/data-open="animal"/);
    assert.match(scene,/data-atlas=/);
    for(const [url] of (portrait+scene).matchAll(/\.\/species\/[^"')]+/g))
      assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
  }
  assert.match(wikiResults({query:'Alpensteinbock'}),/data-wiki-kind="ibex"/);
  for(const tab of wikiTabKeys){
    const html=wikiPage({kind,tab},zoo);
    assert.match(html,/Alpensteinbock/);
    assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
  }
});

test('PWA lazy cache saves all ibex art, serves it offline, never preloads the entire species pack',async()=>{
  const handlers={},cache=new Map(),hits=[];
  let online=true,preloaded;
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
    self:{location:{origin:'https://test.invalid'},navigator:{get onLine(){return online}},skipWaiting(){},addEventListener:(k,fn)=>handlers[k]=fn},
    URL,caches:{open:async()=>({addAll:async files=>{preloaded=files},match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},
    fetch:async req=>{assert.ok(online,'Network request in offline mode');hits.push(req.url);return new Response('asset',{headers:{'content-type':'image/webp'}})}
  });
  let wait;
  handlers.install({waitUntil:p=>wait=p});
  await wait;
  assert.ok(preloaded.includes('./species-data.js'));
  assert.ok(preloaded.includes('./habitat-layouts.js'));
  assert.ok(!preloaded.some(p=>p.includes('/species/ibex/')));
  const names=['habitat','wiki','pose-0',...['','ibex-w-','ibex-cub-'].flatMap(p=>['','albino-'].map(c=>p+c+'animation')),
    ...['m','w'].flatMap(s=>['juvenile','adult','senior'].flatMap(a=>['','-albino'].map(c=>s+'-'+a+c)))];
  async function get(name){
    let result;
    handlers.fetch({request:{method:'GET',url:new URL(speciesImage(kind,name),'https://test.invalid/').href},respondWith:p=>result=p});
    assert.equal((await result).status,200);
  }
  for(const name of names)await get(name);
  online=false;
  for(const name of names)await get(name);
  assert.equal(hits.length,names.length);
});

test('invalid or duplicate climbing routes cannot be generated',()=>{
  const a=readSpecies().find(e=>e.id===kind);
  const copy=structuredClone(a);
  copy.habitat.climbEdges.push(['leftRear','upperShelf']);
  assert.throws(()=>compileSpecies([copy]),/Kletterverbindung/);
  const dup=structuredClone(a);
  dup.habitat.climbEdges.push([...dup.habitat.climbEdges[0]].reverse());
  assert.throws(()=>compileSpecies([dup]),/Kletterverbindung/);
});

test('full enclosure sends one new baby to holding and later maturity respects the independent caps',t=>{
  const {zoo,pen,male,female}=makePair();
  zoo.tokens=24;
  assert.ok(buy(zoo,kind,'w',0));
  assert.ok(assign(zoo,zoo.animals.at(-1).id,pen.id));
  female.pregnancy={due:0,father:structuredClone(male),litter:[1,1]};
  t.mock.method(Math,'random',()=>0);
  advance(zoo,0);
  assert.equal(zoo.animals.length,4);
  const baby=zoo.animals.at(-1);
  assert.equal(baby.pen,null);
  assert.equal(lifeStage(zoo,baby),'Jungtier');
  assert.ok(upgradeEnclosure(zoo,pen.id));
  assert.ok(assign(zoo,baby.id,pen.id));
  pen.breedingPaused=true;
  baby.sex='m';
  advance(zoo,1.5*DAY);
  assert.equal(lifeStage(zoo,baby),'Erwachsen');
  assert.equal(baby.pen,null);
});

test('actual habitat DOM attachment loads deferred assets and updates resident positions; reduced motion is static',async t=>{
  let callback,next=0;
  const preference={matches:false,addEventListener(){}};
  t.mock.method(Math,'random',()=>.4);
  const old=Object.fromEntries(['matchMedia','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,globalThis[k]]));
  Object.assign(globalThis,{
    matchMedia:()=>preference,
    requestAnimationFrame:fn=>{callback=fn;return ++next;},
    cancelAnimationFrame:()=>{callback=undefined;}
  });
  t.after(()=>Object.assign(globalThis,old));
  const {attachHabitatResidents}=await import('../habitat-motion.js?ibex-dom-test');
  const style=()=>({values:{},setProperty(k,v){this.values[k]=v;}});
  const residents=Array.from({length:5},(_,i)=>({dataset:{animalId:String(i+1)},style:style(),hasAttribute:k=>k==='data-juvenile'&&i===2}));
  const layers=Array.from({length:2},()=>({dataset:{habitatSrc:speciesImage(kind,'habitat')}}));
  const sprites=['animation','ibex-w-animation','ibex-cub-animation','albino-animation','ibex-w-albino-animation'].map(name=>({dataset:{atlas:speciesImage(kind,name)},style:style()}));
  const scene={dataset:{habitatKind:kind},querySelectorAll:s=>s==='[data-habitat-src]'?layers:s==='[data-atlas]'?sprites:residents};
  const root={querySelectorAll:()=>[scene]};
  attachHabitatResidents(root);
  for(const layer of layers)assert.ok(layer.src.includes('habitat.webp')&&!layer.dataset.habitatSrc);
  for(const sprite of sprites)assert.match(sprite.style.values['--animal-atlas'],/animation\.webp/);
  const start=residents.map(x=>x.style.values['--x']);
  const now=performance.now();
  for(let i=1;i<=2000;i++)callback(now+100*i);
  assert.notDeepEqual(residents.map(x=>x.style.values['--x']),start);
  for(const x of residents){
    assert.ok(Number.isInteger(x.dataset.animalFrame)&&x.dataset.animalFrame<40);
    assert.ok(Number.isFinite(parseFloat(x.style.values['--x'])));
    assert.ok(parseFloat(x.style.values['--y'])<81.3);
  }
  preference.matches=true;
  callback(now+200100);
  assert.ok(residents.every(r=>r.style.values['--x'].endsWith('%')));
});
