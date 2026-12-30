import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const raw=name=>readFileSync(new URL('../benchmarks/'+name,import.meta.url),'utf8').trim();
const {sizes,burst}=JSON.parse(raw('firestore.json'));
const browser=raw('browser.jsonl').split('\n').map(line=>JSON.parse(line));
const quantile=(values,p=.5)=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*p)-1];
console.table(sizes.map(({n,animals,day,returns})=>{
  assert.equal(day.calls,32);
  assert.equal(returns.length,3);
  return {pens:n,animals,reads:day.reads,writes:day.writes,bytes:day.out,
    returnMs:quantile(returns.map(r=>r.ms[0])),returnWrites:quantile(returns.map(r=>r.writes))};
}));
console.table(burst);
assert.equal(browser.length,30);
console.table(Object.values(Object.groupBy(browser,r=>r.n+'-'+r.width)).map(rows=>{
  const starts=rows.filter(r=>!r.absent),returns=rows.filter(r=>r.absent);
  assert.equal(starts.length,3);
  assert.equal(returns.length,3);
  const clicks=rows.flatMap(r=>r.timings);
  assert.equal(clicks.length,24);
  return {pens:rows[0].n,width:rows[0].width,start:quantile(starts.map(r=>r.start)),
    after24h:quantile(returns.map(r=>r.start)),office:quantile(rows.map(r=>r.office)),
    toggle:quantile(clicks),p95:quantile(clicks,.95)};
}));
