// Lokaler Lasttest mit künstlichen Art-IDs und den vier bestehenden Datensätzen.
// Nur in einem temporären Projekt ausführen. Die echte Artenliste bleibt unverändert.
import { mkdtempSync, cpSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { generate } from './build-species.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'meinzoo-scale-'));
try {
  for(const name of readdirSync(root).filter(name=>/\.(js|css)$/.test(name) ||
    ['package.json','index.html','manifest.webmanifest','assets','species'].includes(name))){
    cpSync(join(root,name),join(dir,name),{recursive:true});
  }
  const sources=readdirSync(join(root,'species'),{withFileTypes:true}).filter(d=>d.isDirectory());
  const count=Math.max(128,sources.length+1);
  for(let i=sources.length;i<count;i++){
    const id='test-'+i;
    const dest=join(dir,'species',id);
    cpSync(join(dir,'species',sources[i%sources.length].name),dest,{recursive:true});
    const file=join(dest,'data.json');
    const data=JSON.parse(readFileSync(file,'utf8'));
    Object.assign(data,{id,order:i,updates:['wasser','test']});
    data.animal.name='Testart '+i;
    data.animal.enclosureName='Gehege '+i;
    writeFileSync(file,JSON.stringify(data));
  }
  assert.equal(generate(dir),count);
  const load=name=>import(pathToFileURL(join(dir,name+'.js')));
  const game=await load('game');
  const {findSpecies}=await load('species-catalog');
  const {holdingKind,holdingSpeciesRoute}=await load('routes');
  const {wikiPage,wikiTabKeys}=await load('wiki-page');
  const zoo=game.newGame(0);
  zoo.cash=zoo.tokens=1000000000;
  for(const id of Object.keys(game.species)){
    assert.equal(holdingKind(holdingSpeciesRoute(id)),id);
    assert.ok(game.buy(zoo,id,'m',0));
    const pen=game.buildEnclosure(zoo,zoo.animals.at(-1).id);
    assert.ok(pen);
    assert.ok(game.buy(zoo,id,'w',0));
    assert.ok(game.assign(zoo,zoo.animals.at(-1).id,pen.id));
    for(const tab of wikiTabKeys)assert.doesNotMatch(wikiPage({kind:id,tab},zoo),/undefined|NaN/);
  }
  assert.equal(findSpecies('Testart '+(count-1))[0][0],'test-'+(count-1));
  assert.equal(game.stats(zoo).occupied,count);
  game.resumeZoo(zoo,game.HOUR);
  const raw=JSON.stringify(zoo);
  const restored=game.loadGame(JSON.parse(raw),game.HOUR);
  assert.equal(restored.pens.length,count);
  assert.equal(restored.animals.length,zoo.animals.length);
  assert.equal(game.stats(restored).reputation,game.stats(zoo).reputation);
  assert.equal(restored.cash,zoo.cash);
  console.log({species:count,pens:zoo.pens.length,animals:zoo.animals.length,bytes:Buffer.byteLength(raw)});
} finally {
  rmSync(dir,{recursive:true,force:true});
}
