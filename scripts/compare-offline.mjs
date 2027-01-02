// node scripts/compare-offline.mjs ../meinZoo-vorher
// Der zweite Checkout muss den unveränderten Stand mit identischen Spielwerten enthalten.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {setup} from './compare.js';
import {DAY,resumeZoo} from '../game.js';

assert.ok(process.argv[2], 'Pfad zum Referenzstand fehlt');
const reference=await import(pathToFileURL(resolve(process.argv[2],'game.js')));
const median=ms=>Math.round(ms.toSorted((a,b)=>a-b)[Math.floor(ms.length/2)]);
const original=Math.random;

// Jedes Tier erhält eine neue globale ID. Für den Vergleich nur diese
// zufälligen IDs normalisieren, Verwandtschaftsbeziehungen erhalten.
function snapshot(z) {
  const ids=new Map();
  return JSON.stringify(z).replace(/(?:an|z)_[a-f0-9]{32}/g,id=>{
    if(!ids.has(id)) ids.set(id,'identity'+ids.size);
    return ids.get(id);
  });
}

function run(resume,n,seed) {
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  try {
    const z=setup(n);
    const start=performance.now();
    const report=resume(z,DAY);
    return {ms:performance.now()-start,report,z};
  } finally { Math.random=original; }
}

function compare(n,seed) {
  const before=run(reference.resumeZoo,n,seed);
  const after=run(resumeZoo,n,seed);
  assert.deepEqual(after.report,before.report);
  for(const key of ['gate','stands','lastLedger','taskBook']) assert.deepEqual(after.z[key],before.z[key]);
  assert.ok(snapshot(after.z.animals)===snapshot(before.z.animals),'Tierbestand weicht ab');
  return {before:before.ms,after:after.ms,report:after.report};
}

compare(10,1931);
for(const n of [1,3,5,10,20,50,100]){
  const runs=Array.from({length:5},(_,i)=>compare(n,1931+n+7919*i));
  const {entries,tickets,donations,sales}=runs[0].report;
  const total=tickets+donations+Object.values(sales).reduce((a,b)=>a+b,0);
  console.log(JSON.stringify({n,entries,tickets,donations,sales,total,
    before:median(runs.map(r=>r.before)),after:median(runs.map(r=>r.after)),
    timings:runs.map(r=>[Math.round(r.before),Math.round(r.after)])}));
}
