// Local, isolated development test; never uses a real zoo or account.
import assert from 'node:assert/strict';
import {newGame,buy,buildEnclosure,assign,upgradeEnclosure,resumeZoo,release,DAY,HOUR,lifeStage} from '../game.js';
const births=[],coins=[],peak=[];
for(let seed=1;seed<=20;seed++){
  let n=seed;
  const original=Math.random;
  Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  try{
    const z=newGame(0);z.tokens=100;z.cash=20000;
    assert.ok(buy(z,'ibex','m',0));
    const p=buildEnclosure(z,z.animals[0].id);
    assert.ok(p);
    for(let i=0;i<2;i++){
      assert.ok(buy(z,'ibex','w',0));
      assert.ok(assign(z,z.animals.at(-1).id,p.id));
    }
    assert.ok(upgradeEnclosure(z,p.id));
    assert.ok(upgradeEnclosure(z,p.id));
    let b=0,max=0;
    const start=z.tokens;
    for(let time=HOUR;time<=7*DAY;time+=HOUR){
      resumeZoo(z,time);
      const babies=z.animals.filter(a=>a.bred);
      max=Math.max(max,babies.length);
      for(const a of babies){
        b++;
        assert.equal(lifeStage(z,a),'Jungtier');
        assert.ok(release(z,a.id));
      }
    }
    assert.equal(z.tokens-start,b*5);
    assert.ok(max<=2);
    births.push(b);coins.push(z.tokens-start);peak.push(max);
  }finally{Math.random=original;}
}
console.log(JSON.stringify({runs:20,days:7,group:'1m/2w',meanBirths:births.reduce((x,y)=>x+y)/20,minBirths:Math.min(...births),maxBirths:Math.max(...births),meanTokens:coins.reduce((x,y)=>x+y)/20,maxBabiesPerHour:Math.max(...peak)}));
