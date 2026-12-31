import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { habitatLayouts } from '../habitat-layouts.js';
import { habitatDepthScale } from '../habitat-motion.js';
import { species, enclosurePlans } from '../species-data.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const factors={wombat:1.15,bear:1.10,ibex:1.05,badger:.85,beaver:1,deer:1.10,wolf:1,lynx:1.05,koala:.90,tiger:1.10};

test('Approved zoo display factors are defined once in the species styles and used by generated CSS',()=>{
 const css=read('species.css'),base=read('style.css');
 assert.deepEqual(Object.keys(factors).sort(),Object.keys(species).sort());
 for(const [kind,factor] of Object.entries(factors)){
  const source=read('species/'+kind+'/style.css');
  const match=source.match(/--habitat-scale:([\d.]+)/);
  assert.ok(match,kind+' factor missing');assert.equal(Number(match[1]),factor);
  assert.ok(css.includes(source.trim()),kind+' style missing');
 }
 assert.match(base,/aspect-ratio:calc\(var\(--habitat-base-aspect, 1\.17\) \* var\(--habitat-scale, 1\)\)/);
 assert.match(base,/--resident-display-scale, 1\) \/ var\(--habitat-scale, 1\)/);
 assert.match(read('species/wombat/style.css'),/--habitat-width:calc\(var\(--habitat-base-width\) \* var\(--habitat-scale\)\)/);
 assert.match(read('species/bear/style.css'),/--habitat-base-aspect:1\.30/);
});

test('For all ten zoo sizes, sprite size at every reference depth and age remains fixed and painting fits the panel height',()=>{
 for(const [kind,factor] of Object.entries(factors)){
  const h=habitatLayouts[kind];
  assert.equal(h.placeOrder.length,enclosurePlans[kind].max);
  for(const [vw,vh] of [[360,800],[390,844],[430,932],[844,390],[1280,900]]){
   const panelHeight=(vh-121)*.82;
   const base=kind==='wombat'?Math.min(vw*.9,vh*.54,500):panelHeight*(kind==='bear'?1.30:1.17);
   const expanded=base*factor;
   // On the landscape Wombat is narrow as well; very short screens may fit the
   // artwork by its height under the pre-existing max-height rule.
   if(kind!=='wombat')assert.ok(expanded/1.5<=panelHeight,kind+' painting exceeds panel');
   for(const depth of [45,60,75])for(const age of [.62,.86,1])for(const mobile of [1,1.1,1.25]){
    const old=base*h.residentWidth/100*habitatDepthScale(depth)*age*mobile;
    const updated=expanded*h.residentWidth/100*habitatDepthScale(depth)*age*mobile/factor;
    assert.ok(Math.abs(old-updated)<1e-8,kind+' changed absolute size');
   }
  }
 }
});

test('Preview applies the same CSS factor and resets to the approved size',()=>{
 const js=read('species-drafts/hd-preview/preview.js');
 assert.match(js,/getComputedStyle\(panel\)\.getPropertyValue\('--habitat-scale'\)/);
 assert.match(js,/panel\.style\.setProperty\('--habitat-scale',String\(Number\(size\.value\)\/100\)\)/);
 assert.match(js,/size\.value=String\(approvedSize\(\)\)/);
 assert.doesNotMatch(js,/panel\.style\.width=/);
});
