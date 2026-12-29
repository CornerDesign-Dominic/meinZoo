import assert from 'node:assert/strict';
import { setup } from './compare.js';
import { ensureIdentities } from '../identity.js';
import { initialDocuments,enclosureDocument } from '../server/firestore-model.js';

for(const size of [1,10,50,100]){
  const z=ensureIdentities(setup(size,.5));
  const pen=z.pens[0], group=z.animals.filter(a=>a.pen===pen.id);
  const docs=initialDocuments(z,'benchmark');
  const overview=[],animals=[];
  for(const [path,doc] of docs){
    if(path.includes('/enclosures/'))overview.push(doc);
    if(path.startsWith('animals/'))animals.push(doc);
  }
  assert.equal(overview.length,size);
  assert.equal(overview.reduce((sum,p)=>sum+p.members.length,0),animals.length);
  const bytes=v=>Buffer.byteLength(JSON.stringify(v));
  const measure=fn=>{
    const times=[];
    for(let i=0;i<120;i++){
      const start=performance.now();fn();
      if(i>=20)times.push(performance.now()-start);
    }
    return times.sort((a,b)=>a-b)[94].toFixed(3);
  };
  console.log({pens:size,animals:animals.length,overviewBytes:bytes(overview),animalBytes:bytes(animals),
    singlePenP95ms:measure(()=>bytes(enclosureDocument(z,pen,group))),
    bootstrapP95ms:measure(()=>initialDocuments(z,'benchmark'))});
}
