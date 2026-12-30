// Validate draft data geometry by compiler and graph checks in memory ONLY.
// Temporary image-key markers below are NOT real assets and are never saved.
// This test is intentionally not an integration or final compiler acceptance.
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join,resolve } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const project=process.env.MEINZOO_ROOT || resolve(root,'..','..');
const {readSpecies,compileSpecies}=await import(pathToFileURL(join(project,'scripts','build-species.js')).href);
const draft=readSpecies(join(root,'species'));
for (const d of draft) {
  const {id, animation:a, habitat:h}=d;
  for(const coat of ['','albino-'])for(const variant of ['',a.female,a.juvenile]) {
    const key=(variant?variant+'-':'')+coat+'animation';
    if (!d.images[key])d.images[key]='TEST-ONLY-ATLAS-MISSING';
  }
  for(const [key,p] of Object.entries(h.places)){
    assert(!(key in h.nodes),key+' collides with graph node');
    assert.notDeepEqual(p.point,h.nodes[p.access],key+' zero-length spur');
    assert(p.access in h.nodes,key+' access');
    assert(p.point[1]<h.glassTop,key+' point behind glass front');
  }
  for(const [key,p] of Object.entries(h.nodes)){
    assert(p[1]<h.glassTop,key+' node behind glass front');
  }
}
const c=compileSpecies(draft);
assert.deepEqual(Object.keys(c.catalog),['wolf','lynx']);
assert.deepEqual(c.catalog.wolf.animal.reproduction.litter,[2,3]);
assert.deepEqual(c.catalog.lynx.animal.reproduction.litter,[1,2]);
assert.deepEqual([c.catalog.wolf.animal.price,c.catalog.lynx.animal.price],[120,180]);
assert.deepEqual([c.catalog.wolf.plan.max,c.catalog.lynx.plan.max],[5,5]);
assert.deepEqual([c.catalog.wolf.plan.area,c.catalog.lynx.plan.area],[240,210]);
for(const id of Object.keys(c.catalog)) {
 console.log(id, c.catalog[id].plan, Object.keys(c.layouts[id].nodes).length+' nodes', c.layouts[id].connections.length+' edges', c.layouts[id].placeOrder.length+' resting spots; V5/graph schema ok');
}
console.log('PASS metadata-only; no atlas or browser validation');
