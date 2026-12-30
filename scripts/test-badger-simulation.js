// Isolated local game simulations, no real accounts or saved zoos modified.
import assert from 'node:assert/strict';
import {newGame,buy,buildEnclosure,assign,upgradeEnclosure,resumeZoo,loadGame,release,releaseTokens,DAY,HOUR,lifeStage,species} from '../game.js';
const kinds=['ibex','badger','wombat','bear'], runs=20;
const simulate=(seed,mixed)=>{
  let state=seed;const random=Math.random;
  Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  try{
    let z=newGame(0);
    if(mixed){z.tokens=2000;z.cash=150000;}
    const active=mixed?kinds:['badger'], tally=Object.fromEntries(active.map(k=>[k,{births:0,tokens:0,peak:0}]));
    for(const k of active){
      assert.ok(buy(z,k,'m',0));const pen=buildEnclosure(z,z.animals.at(-1).id);assert.ok(pen);
      for(let i=0;i<(mixed?2:1);i++){assert.ok(buy(z,k,'w',0));assert.ok(assign(z,z.animals.at(-1).id,pen.id));}
      if(mixed)while(upgradeEnclosure(z,pen.id)){}
    }
    for(const a of z.animals)a.genes.fertility=50;
    const startingTokens=z.tokens, startingCash=z.cash;
    let peak=0,dailyPeak=0,daily=0,minCash=z.cash, total=0;
    for(let time=HOUR;time<=7*DAY;time+=HOUR){
      resumeZoo(z,time);
      const babies=z.animals.filter(a=>a.bred);
      peak=Math.max(peak,babies.length);daily+=babies.length;total+=babies.length;
      for(const [k,t] of Object.entries(tally))t.peak=Math.max(t.peak,babies.filter(a=>a.kind===k).length);
      for(const p of z.pens)assert.ok(z.animals.filter(a=>a.pen===p.id).length<=p.capacity);
      for(const a of babies){
        assert.equal(lifeStage(z,a),'Jungtier');
        const t=tally[a.kind];t.births++;let before=z.tokens;assert.ok(release(z,a.id));t.tokens+=z.tokens-before;
        assert.equal(z.tokens-before,releaseTokens(a.kind,'Jungtier'));
      }
      assert.ok(Number.isFinite(z.cash)&&Number.isFinite(z.tokens));minCash=Math.min(minCash,z.cash);
      if(time%DAY===0){dailyPeak=Math.max(dailyPeak,daily);daily=0;z=loadGame(JSON.parse(JSON.stringify(z)),time);}
    }
    assert.equal(z.tokens-startingTokens,Object.values(tally).reduce((sum,t)=>sum+t.tokens,0));
    return {tally,peak,dailyPeak,total,minCash,startingCash,finalCash:z.cash,tokens:z.tokens-startingTokens};
  }finally{Math.random=random;}
};
function summarize(results){
  const summary=values=>({mean:+(values.reduce((a,b)=>a+b)/values.length).toFixed(2),min:Math.min(...values),max:Math.max(...values)});
  return {runs,days:7,group:results[0].tally.bear?'1m/2w each':'1m/1w',species:Object.fromEntries(Object.keys(results[0].tally).map(k=>[species[k].name,{births:summary(results.map(r=>r.tally[k].births)),tokens:summary(results.map(r=>r.tally[k].tokens)),peak:Math.max(...results.map(r=>r.tally[k].peak))}])),totalBirths:summary(results.map(r=>r.total)),totalTokens:summary(results.map(r=>r.tokens)),maxBabiesPerHour:Math.max(...results.map(r=>r.peak)),maxBabiesPerDay:Math.max(...results.map(r=>r.dailyPeak)),minimumCash:Math.min(...results.map(r=>r.minCash)),startingCash:results[0].startingCash,finalCash:summary(results.map(r=>r.finalCash))};
}
for(const mixed of [true,false])console.log(JSON.stringify(summarize(Array.from({length:runs},(_,i)=>simulate(i+1,mixed)))));
