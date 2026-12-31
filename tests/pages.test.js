import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { buy, newGame, species, buildStand, levels, offer, genetics } from '../game.js';
import { speciesList, findSpecies } from '../species-catalog.js';
import { habitatLayouts } from '../habitat-layouts.js';
import { wikiPage, wikiTabKeys } from '../wiki-page.js';
import { gastronomyBuildPage, standPage } from '../gastronomy-page.js';
import { financesPage } from '../finance-page.js';
import { officePage } from '../office-page.js';

test('Jede aktive Tierart hat vollständige Wiki-Seiten, Genanalyse und ein Gehege',()=>{
  const zoo = newGame(0);
  assert.equal(speciesList.length,Object.keys(species).length);
  for (const [kind,info] of speciesList) {
    assert.ok(findSpecies(info.latin).some(([id])=>id===kind));
    assert.ok(habitatLayouts[kind]?.nodes,kind);
    assert.ok(genetics[kind]?.analysis>0,kind);
    for(const tab of wikiTabKeys){
      const html=wikiPage({kind,tab},zoo);
      assert.ok(html.includes(info.name));
      assert.doesNotMatch(html,/undefined|NaN|\[object Object\]/);
    }
  }
  assert.equal(findSpecies('  lowe ').length,0);
  assert.ok(findSpecies('  alpensteinbock ').some(([id])=>id==='ibex'));
  assert.ok(findSpecies('braunbar').some(([id])=>id==='bear'));
});

test('Büro, Finanzen und Gastronomie berücksichtigen leere Zoos und Ausbaustufen',()=>{
  const zoo = newGame(0);
  assert.match(officePage(zoo),/Übergangslager/);
  assert.doesNotMatch(financesPage(zoo,''),/undefined|NaN/);
  zoo.cash=100000;
  assert.ok(buildStand(zoo,'drinks'));
  const stand=zoo.stands[0];
  const next=offer(stand.kind,2);
  assert.ok(zoo.cash>=next.cost && next.reputation>0);
  for(const html of [gastronomyBuildPage(zoo),standPage(zoo,stand)]){
    assert.match(html,/data-action="stand-upgrade"[^>]+disabled/);
    assert.ok(html.includes('Ab '+next.reputation+' Zoo-Ansehen'));
  }
  stand.level=levels.length;
  assert.match(standPage(zoo,stand),/Maximale Ausbaustufe/);
});

test('PWA enthält alle Module, Tierbilder werden erst bei Bedarf geladen',async()=>{
  const source=await readFile(new URL('../sw.js',import.meta.url),'utf8');
  const files=runInNewContext(source+'\nfiles',{self:{addEventListener(){}}});
  const cached=new Set(files);
  assert.equal(cached.size,files.length);
  for(const path of files.filter(path=>path.endsWith('.js'))){
    const code=await readFile(new URL('../'+path,import.meta.url),'utf8');
    for(const [,dependency] of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.\/[^'"]+\.js)['"]/g)){
      assert.ok(cached.has(dependency),path+' benötigt '+dependency);
    }
  }
  assert.ok(files.every(path=>!path.includes('species/') && !path.includes('/portraits/')));
});

test('Büro meldet offene Analysen und Belegung, ohne den Trägerstatus vorwegzunehmen',()=>{
  const zoo=newGame(0);
  buy(zoo,'ibex','m',0);
  const a=zoo.animals[0];
  Object.assign(a,{bred:true,traitKnown:false,carrier:true});
  zoo.research.unlocked=true;
  const html=officePage(zoo);
  assert.match(html,/1 Tier wartet/);
  assert.match(html,/1 Analyse möglich/);
  assert.doesNotMatch(html,/Albino-Träger|<small>(undefined|null)?<\/small>/);
  a.traitKnown=true;
  assert.match(officePage(zoo),/Alle Befunde bekannt/);
});
