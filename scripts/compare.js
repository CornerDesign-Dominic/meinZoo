// Run only in Node. Repeated species and a funded opening balance are test fixtures.
import assert from 'node:assert/strict';
import { newGame, species, enclosurePlans, concessions, buy, resumeZoo, release, lifeStage,
  moveToNursery, cashBalance, HOUR, DAY, MONTH, isInHolding, nurseryCapacity } from '../game.js';

const kinds = ['fox','wombat','lion','bear'];
const groups = {
  1: ['mw'], 3: ['mwww','mw','mww'], 5: ['mwww','mw','mww','mw','mwww'],
  repeated: ['mwwwwww','mmww','mwwww','mwww'],
};
export function setup(n, level) {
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
    zoo.research.projects[kind] = {bonus:Math.floor(level*r.maxBonus)};
    for (const sex of (groups[n] ?? groups.repeated)[i%kinds.length]) {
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
function compare(n, level, days) {
  let seed = 1931+n;
  const original = Math.random;
  Math.random = () => (seed = seed*16807%2147483647)/2147483647;
  try {
    const z=setup(n,level), start=cashBalance(z), parents=z.animals.length;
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
    return {pens:n,parents,research:level*100,days,revenue:round(revenue),feed:round(feed),operating:round(operating),fees,
      born:seen.size,young,adult,holding:z.animals.filter(isInHolding).length,
      nursery:z.animals.filter(a=>a.nursery).length,profit:round(profit)};
  } finally { Math.random=original; }
}
const days=Number(process.argv[2]??2);
if(import.meta.main) assert.ok(Number.isInteger(days)&&days>=1&&days<=5,'Use 1–5 days to retain all founders.');
if(import.meta.main) for(const [n,parents] of [[1,2],[3,9],[5,15],[10,51],[20,100],[50,251],[100,500]]){
  for(const level of [0,.5,1]){
    const result=compare(n,level,days);
    assert.equal(result.parents,parents);
    console.log(JSON.stringify(result));
  }
}
