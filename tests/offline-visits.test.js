import test from 'node:test';
import assert from 'node:assert/strict';
import {setup} from '../scripts/compare.js';
import {resumeZoo, applyZooLayout, visitorCounts, DAY, MONTH, concessions} from '../game.js';
import {tourGeometry,walkSegment} from '../tours.js';

// Kurze Schritte nutzen den Live-Pfad. Gleiche Zeitgrenzen für Standabrechnung,
// Monatswechsel und Tierentwicklung, jedoch ohne den Offline-Zwischenspeicher.
function compare(z,duration) {
  const live=structuredClone(z);
  const end=z.updated+duration;
  resumeZoo(z,end);
  while(live.updated<end) resumeZoo(live,Math.min(end,live.updated+60000,live.updated+MONTH-live.time%MONTH));
  assert.deepEqual(z,live);
  assert.deepEqual(JSON.parse(JSON.stringify(z.gate)),JSON.parse(JSON.stringify(live.gate)));
  assert.ok(z.gate.groups.every(g=>!(g.stops instanceof Uint8Array)));
}

function fixture(n) {
  const z=setup(n);
  for(const p of z.pens) p.breedingPaused=true;
  for(const s of z.stands) Object.assign(s,{level:3,places:3,register:6,
    menu:concessions[s.kind].products.map(p=>p.id)});
  return z;
}

test('Return after rearrangement retains active groups, checkout times, donations and prices',()=>{
  const z=fixture(10);
  resumeZoo(z,MONTH-152543);
  assert.ok(z.gate.groups.length);
  const order=z.pens.map(p=>p.id).reverse();
  order.splice(3,0,...z.stands.map(s=>s.id));
  applyZooLayout(z,{order});
  z.stands[0].prices={lemon:.9,orange:.8};
  compare(z,MONTH+453210);
  compare(z,301000);
});

test('100 enclosures: only live groups remain, then the normal simulation continues',()=>{
  const z=fixture(100);
  compare(z,3600000);
  const geometry=tourGeometry(z);
  const present=visitorCounts(z).present;
  assert.ok(present>0);
  for(const g of z.gate.groups){
    assert.ok(g.until>z.time);
    assert.ok(Number.isFinite(walkSegment(g,z.time,geometry).fraction));
  }
  const saved=JSON.parse(JSON.stringify(z));
  assert.equal(visitorCounts(saved).present,present);
  compare(saved,600123);
});

test('No stands, empty zoo and 24-hour offline limit',()=>{
  const z=fixture(3);
  z.stands=[];
  compare(z,MONTH+1);
  const empty=fixture(0);
  empty.stands=[];
  const report=resumeZoo(empty,DAY*2);
  assert.equal(report.simulated,DAY);
  assert.equal(report.entries,0);
  assert.equal(report.net,0);
});
