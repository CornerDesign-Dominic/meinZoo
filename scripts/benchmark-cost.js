// Plan values in USD. Scenarios, not billing exports. See FB-08.md.
import {readFileSync} from 'node:fs';
import {initialDocuments} from '../server/firestore-model.js';
import {setup} from './compare.js';
import {ensureIdentities} from '../identity.js';
import assert from 'node:assert/strict';

const {sizes}=JSON.parse(readFileSync(new URL('../benchmarks/firestore.json',import.meta.url)));
// Isolate write savings from host-dependent emulator timings.
if(!process.argv.includes('--baseline')){
  const optimized=JSON.parse(readFileSync(new URL('../benchmarks/firestore-optimized.json',import.meta.url)));
  assert.deepEqual(optimized.sizes.map(s=>s.n),sizes.map(s=>s.n));
  sizes.forEach((s,i)=>{
    const day=optimized.sizes[i].day;
    for(const key of ['reads','calls','deletes'])assert.equal(day[key],s.day[key]);
    s.day.writes=day.writes;
  });
}
const weights=[.45,.35,.15,.04,.01];
assert.deepEqual(sizes.map(s=>s.n),[1,5,20,50,100]);
const sum=f=>sizes.reduce((v,s,i)=>v+weights[i]*f(s),0);
const amount=(key)=>sum(s=>s.day[key]);
const gib=2**30, positive=x=>Math.max(0,x);
const dailySec=sum(s=>s.day.ms.reduce((acc,t)=>acc+Math.ceil(t/100)*.1,0));
const baseBytes=sum(s=>{
  const z=ensureIdentities(setup(s.n,1));
  const docs=initialDocuments(z,'benchmark');
  return s.checkpoint+[...docs].reduce((n,d)=>n+Buffer.byteLength(JSON.stringify(d)),0);
});
const money=n=>Math.round(n*100)/100;
function cost(dau,checksPerDay=4){
  const days=30,playerDays=dau*days;
  const reads=positive(dau*amount('reads')-50000)*days*.03/1e5;
  const writes=positive(dau*amount('writes')-20000)*days*.09/1e5;
  const deletes=positive(dau*amount('deletes')-20000)*days*.01/1e5;
  // Month 1: static initial data plus half of append-only monthly receipts.
  const storage=positive(2*dau*(baseBytes+15*amount('receipts'))/gib-1)*.15;
  const seconds=playerDays*dailySec;
  const compute=positive(seconds*.000024*1.4-180000*.000024)
    +positive(seconds*.25*.0000025*1.4-360000*.0000025)
    +positive(amount('calls')*playerDays-2e6)*.4/1e6;
  const out=amount('out')*playerDays/gib;
  const traffic=positive(Math.min(out,1024)-1)*.12+
    positive(Math.min(out,10240)-1024)*.11+positive(out-10240)*.085;
  const checks=playerDays*checksPerDay;
  const appCheck=checks<=10000?0:8+positive(checks-100000)*.001;
  const firestore=reads+writes+deletes+storage;
  const core=firestore+compute+traffic;
  return Object.fromEntries(Object.entries({dau,reads,writes,storage,firestore,compute,out,traffic,core,appCheck,total:core+appCheck}).map(([k,v])=>[k,money(v)]));
}
console.log({weights,dailySec,baseBytes,cpuMs:amount('cpu'),outBytes:amount('out'),inputBytes:amount('input'),reads:amount('reads'),writes:amount('writes'),receiptBytes:amount('receipts')});
console.table([100,1000,10000,100000].map(dau=>({...cost(dau),twoChecks:cost(dau,2).total,oneCheck:cost(dau,1).total})));

// Native only, no browser fallback. Provider quotas are not overage prices.
console.table([100,1000,10000,100000].map(dau=>{
  const native=cost(dau,0).total;
  const androidPerDay=Math.ceil(dau/2);
  return {dau,webOneCheck:cost(dau,1).total,native,withAppleMembership:money(native+99/12),
    androidPerDay,requestHigherQuota:androidPerDay>10000};
}));
