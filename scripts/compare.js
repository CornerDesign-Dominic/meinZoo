// Run only in Node. Repeated species and a funded opening balance are test fixtures.
import assert from 'node:assert/strict';
import { newGame, species, enclosurePlans, concessions, buy, resumeZoo, release, lifeStage,
  moveToNursery, cashBalance, HOUR, DAY, MONTH, isInHolding, nurseryCapacity } from '../game.js';

const kinds = ['ibex','wombat','bear'];
export function setup(n) {
  const zoo = newGame(0);
  zoo.nurseryPlaces=nurseryCapacity;
  zoo.cash = 10000000;
  zoo.tokens = 100000;
  for (let i=0; i<n; i++) {
    const kind = kinds[i%kinds.length];
    const plan = enclosurePlans[kind];
    const pen = { id:zoo.nextId++, kind, capacity:plan.max, area:plan.area, storeMatured:true };
    zoo.pens.push(pen);
    const r = species[kind].reproduction;
    for (const sex of (n===1?'mw':'m'+'w'.repeat(species[kind].adultGroup.w[1]))) {
      delete zoo.shopPurchases;
      assert.ok(buy(zoo,kind,sex,0));
      const a = zoo.animals.at(-1);
      a.pen = pen.id;
      if (sex === 'm') a.nextAttempt = MONTH/r.attempts;
    }
  }
  zoo.stands = Object.keys(concessions).slice(0,n===1?1:3).map(kind=>({kind,id:zoo.nextId++}));
  return zoo;
}
const round = value=>Math.round(value*100)/100;
function compare(n, days) {
  let seed = 1931+n;
  const original = Math.random;
  Math.random = () => (seed = seed*16807%2147483647)/2147483647;
  try {
    const z=setup(n), start=cashBalance(z), parents=z.animals.length;
    const seen=new Set(), pending=new Set();
    let revenue=0, operating=0, feed=0, fees=0, young=0, adult=0;
    for(let time=HOUR;time<=days*DAY;time+=HOUR){
      const report=resumeZoo(z,time);
      revenue+=report.tickets+report.donations+Object.values(report.sales).reduce((a,b)=>a+b,0);
      feed+=report.feed;
      operating+=Object.values(report.costs).reduce((a,b)=>a+b,0);
      for(const a of [...z.animals]){
        if(!a.bred) continue;
        if(!seen.has(a.id)){
          seen.add(a.id);
          if((seen.size-1)%10<7) pending.add(a.id);
        }
        const juvenile=lifeStage(z,a)==='Jungtier';
        if(!juvenile || pending.has(a.id)){
          const before=z.cash;
          if(release(z,a.id)){
            if(juvenile) young++; else adult++;
            fees+=before-z.cash;
            pending.delete(a.id);
          }
        }
      }
      let slots=nurseryCapacity-z.animals.filter(a=>a.nursery).length;
      for(const a of z.animals){
        if(!slots) break;
        if(isInHolding(a)&&!pending.has(a.id)&&moveToNursery(z,a.id)) slots--;
      }
    }
    const profit=cashBalance(z)-start;
    assert.ok(Math.abs(profit-(revenue-operating-fees)) < .01*days);
    assert.equal(seen.size,young+adult+z.animals.filter(a=>a.bred).length);
    return {pens:n,parents,days,revenue:round(revenue),feed:round(feed),operating:round(operating),fees,
      born:seen.size,young,adult,holding:z.animals.filter(isInHolding).length,
      nursery:z.animals.filter(a=>a.nursery).length,profit:round(profit)};
  } finally { Math.random=original; }
}
const days=Number(process.argv[2]??2);
if(import.meta.main) assert.ok(Number.isInteger(days)&&days>=1&&days<=5,'Use 1–5 days to retain all founders.');
if(import.meta.main) for(const n of [1,3,5,10,20,50,100]){
  const result=compare(n,days);
  assert.equal(result.parents,n===1?2:n*3);
  console.log(JSON.stringify(result));
}
