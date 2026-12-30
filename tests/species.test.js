import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { compileSpecies, generate, readSpecies } from '../scripts/build-species.js';
import { speciesImage } from '../species-images.js';
import { speciesUpdates } from '../species-data.js';
import { species, newGame, buy, buildEnclosure, loadGame, stats } from '../game.js';
import { pixelScene, pixelPortrait } from '../pixel-zoo.js';

const entries=readSpecies();
test('Artordner und Laufzeitdaten stimmen überein',()=>{
  assert.equal(generate(undefined,true),Object.keys(species).length);
  for(const entry of entries){
    for(const tag of entry.updates)assert.ok(speciesUpdates[tag].includes(entry.id));
    const zoo=newGame(0);
    zoo.cash=zoo.tokens=1000000;
    assert.ok(buy(zoo,entry.id,'m',0));
    const a=zoo.animals[0];
    const pen=buildEnclosure(zoo,a.id);
    assert.ok(pen);
    const restored=loadGame(JSON.parse(JSON.stringify(zoo)),0);
    assert.equal(stats(restored).reputation,stats(zoo).reputation);
    for(const sex of ['w','m'])for(const albino of [true,false])for(const born of [0,a.born,-1e12]){
      const animal={...a,sex,albino,born};
      const html=pixelPortrait(zoo,animal)+pixelScene(entry.id,[animal],zoo);
      const urls=[...html.matchAll(/\.\/species\/[^"')]+/g)];
      assert.equal(urls.length,entry.animation.swimming?7:5);
      for(const [url] of urls)assert.ok(existsSync(new URL('../'+url,import.meta.url)),url);
    }
  }
});

test('Fehlerhafte Art, Bild, Wege, Gene oder Kosten werden beim Erstellen abgelehnt',()=>{
  const entry=entries[0];
  assert.throws(()=>compileSpecies([entry,entry]),/doppelt/);
  for(const edit of [
    e=>delete e.images.animation, e=>delete e.images['w-senior-albino'],
    e=>e.habitat.connections.push(['no','way']), e=>e.habitat.placeOrder.pop(),
    e=>e.genetics.fertility=[50,150], e=>e.animal.reproduction.gestationDays=99999,
    e=>e.animal.price=-1, e=>e.updates=['wüste!'],e=>delete e.wiki.conservation
  ]){
    const copy=structuredClone(entry);
    edit(copy);
    assert.throws(()=>compileSpecies([copy]));
  }
});

test('128 Arten können mehreren thematischen Updates und demselben Klima angehören',()=>{
  const many=Array.from({length:128},(_,i)=>{
    const id='test-'+i;
    const source=entries[i%entries.length];
    return {...source,animal:{...source.animal,climate:i%2?'forest':'savanna'},folder:id,id,order:i,updates:['wasser','nachtrag-'+(i%4)]};
  });
  const result=compileSpecies(many);
  assert.equal(result.updates.wasser.length,128);
  assert.equal(result.updates['nachtrag-1'].length,32);
  assert.equal(Object.keys(result.layouts).length,128);
  assert.ok(new Set(Object.values(result.catalog).map(x=>x.animal.climate)).size>1);
});

test('Service Worker lädt nur benötigte Bilder und nutzt bei Wiederholung den Cache',async()=>{
  const handlers={},hits=[],cache=new Map();
  runInNewContext(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),{
    self:{location:{origin:'https://test.invalid'},navigator:{onLine:true},addEventListener:(k,fn)=>handlers[k]=fn},
    URL,caches:{open:async()=>({match:async r=>cache.get(r.url),put:async(r,v)=>cache.set(r.url,v)})},
    fetch:async req=>{hits.push(req.url);return new Response('sample',{headers:{'content-type':'image/webp'}})}
  });
  async function load(kind){
    let result;
    const url=new URL(speciesImage(kind,'pose-0'),'https://test.invalid/').href;
    handlers.fetch({request:{method:'GET',url},respondWith:p=>result=p});
    assert.equal((await result).status,200);
  }
  assert.equal(hits.length,0);
  await load('ibex'); await load('ibex'); await load('bear');
  assert.equal(hits.length,2);
});
