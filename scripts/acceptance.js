// Node 24+. Test populations and the 70/30 policy are confined to this runner.
import assert from 'node:assert/strict';
import {setup} from './compare.js';
import {DAY,HOUR,MONTH,lifeStage,moveToNursery,isInHolding,resumeZoo,release,stats,
 cashBalance,rollLengthMm,animalAppeal,geneQuality,sum,nurserySlots,levels,operating} from '../game.js';
const sizes=[1,3,5,10,20,50,100];
const round=n=>Math.round(n*100)/100;
const total=(list,fn)=>list.reduce((s,x)=>s+fn(x),0);
export function fixture(n,level,profile) {
  const z=setup(n,level),i=sizes.indexOf(n);
  const grown=['grown','shops','compact'].includes(profile);
  const strong=profile==='extreme'||profile.startsWith('fixed');
  const quality=strong?90:grown?[30,35,40,50,60,70,75][i]:profile==='weak'?15:0;
  const fraction=strong?(profile==='fixedGenes'?0:.5):grown?[0,0,.03,.05,.07,.08,.10][i]:0;
  if(profile==='compact')for(const p of z.pens)p.capacity=Math.max(3,z.animals.filter(a=>a.pen===p.id).length);
  if(profile.startsWith('fixed')){
    for(const p of z.pens){
      p.breedingPaused=true;
      if(profile!=='fixedFull')continue;
      const group=z.animals.filter(a=>a.pen===p.id);
      for(let j=group.length;j<p.capacity;j++){
        z.animals.push({...group[j%group.length],id:z.nextId++,born:0,bred:true});
      }
    }
  }
  z.animals.forEach((a,j)=>{
    if(quality) {
      a.genes={longevity:quality,size:quality,charisma:quality,fertility:quality};
      if(lifeStage(z,a)==='Jungtier') delete a.lengthMm;
      else a.lengthMm=rollLengthMm(a);
    }
    a.albino=Math.round((j+1)*fraction)>Math.round(j*fraction);
    a.carrier=a.albino;
  });
  if(profile==='shops'){
    const rep=stats(z).reputation;
    for(const s of z.stands)s.level=levels.filter(l=>rep>=l.reputation).length;
  }
  return z;
}
function run(n,research,profile,days,replicate=0){
  let seed=1931+n+7919*replicate;
  Math.random=()=> (seed=seed*16807%2147483647)/2147483647;
  const z=fixture(n,research/100,profile);
  const initial=z.animals.slice(),parents=initial.length;
  const target=n<=3?35:n<=10?30:n<=25?25:n<=50?20:15;
  const start=cashBalance(z),opening=stats(z).reputation;
  const times=new Map(),waiting=new Map(),daily=[];
  const interval=profile==='casual'?12*HOUR:HOUR;
  let young=0,adult=0,tickets=0,entries=0,donations=0,sales=0,costs=0,fees=0,
    wait=0,placed=0,maxWait=0,peak=0,peakQueue=0,appeal=0,youngAppeal=0,occupied=0,previous=start;
  let nextVisit=interval;
  while(z.time<days*DAY){
    // No new conception can occur between successive half-month boundaries.
    let end=Math.min(nextVisit,(Math.floor(z.time/(MONTH/2))+1)*(MONTH/2));
    for(const a of z.animals) if(a.pregnancy)end=Math.min(end,a.pregnancy.due);
    const delta=end-z.time;
    assert.ok(delta>0);
    const housed=z.animals.filter(a=>a.pen!==null);
    appeal+=delta*total(housed,animalAppeal);
    youngAppeal+=delta*total(housed,a=>lifeStage(z,a)==='Jungtier'?animalAppeal(a):0);
    occupied+=delta*z.animals.filter(a=>a.nursery).length;
    const r=resumeZoo(z,end);
    tickets+=r.tickets;entries+=r.entries;donations+=r.donations;sales+=sum(r.sales);costs+=sum(r.costs);
    for(const a of [...z.animals]){
      if(!a.bred)continue;
      const fresh=!times.has(a.id);
      if(fresh)times.set(a.id,z.time);
      const immediate=fresh && young<Math.round(times.size*.7);
      const juvenile=lifeStage(z,a)==='Jungtier';
      if(immediate || (!juvenile && end===nextVisit)){
        const before=z.cash;
        assert.ok(release(z,a.id));
        fees+=before-z.cash;
        if(immediate){assert.ok(juvenile);young++;}else adult++;
      }else if(juvenile && isInHolding(a) && !waiting.has(a.id))waiting.set(a.id,z.time);
    }
    if(end===nextVisit){
      nextVisit+=interval;
      for(const a of z.animals){
        if(!waiting.has(a.id))continue;
        if(!moveToNursery(z,a.id))break;
        const elapsed=(z.time-waiting.get(a.id))/HOUR;
        wait+=elapsed;maxWait=Math.max(maxWait,elapsed);placed++;waiting.delete(a.id);
      }
    }
    peakQueue=Math.max(peakQueue,waiting.size);
    peak=Math.max(peak,z.animals.filter(a=>a.nursery).length);
    if(!(end%DAY)){daily.push(round(cashBalance(z)-previous));previous=cashBalance(z);}
  }
  const revenue=tickets+donations+sales,profit=cashBalance(z)-start;
  const raised=z.animals.filter(a=>a.bred);
  const inPen=raised.filter(a=>a.pen!==null).length, nursery=nurserySlots(z).filter(Boolean).length;
  assert.ok(Math.abs(profit-(revenue-costs-fees))<.01);
  assert.equal(times.size,young+adult+inPen+nursery+waiting.size);
  assert.equal(young,Math.round(times.size*.7));
  const margin=(revenue-costs)/revenue*100;
  const answer={profile,n,research,days,parents,replicate,capacity:total(z.pens,p=>p.capacity),shop:z.stands[0].level??1,extra:operating.extra,genes:total(initial,geneQuality)/parents,
    albinos:initial.filter(a=>a.albino).length,opening,appeal:appeal/z.time,youngAppeal:youngAppeal/z.time,
    entries,tickets,donations,sales,revenue,costs,margin,target,fees,profit,
    born:times.size,young,adult,inPen,nursery,free:z.nurseryPlaces-nursery,peak,
    avgSlots:occupied/z.time,waiting:waiting.size,peakQueue,placed,meanWait:placed?wait/placed:null,
    maxWait:placed?maxWait:null,oldest:waiting.size?(z.time-Math.min(...waiting.values()))/HOUR:null,daily};
  for(const k in answer)if(k!=='extra' && typeof answer[k]==='number')answer[k]=round(answer[k]);
  console.log(JSON.stringify(answer));
}
if(import.meta.main){
  const profile=process.argv[2]??'base';
  if(profile==='seeds'){
    for(let i=1;i<=9;i++)for(const n of [1,3])for(const research of [0,50,100])run(n,research,'base',2,i);
  }else if(['alternative','moderate','strict'].includes(profile)){
    // Sandbox only. The live rate stays at 0.13.
    operating.extra={alternative:.175,moderate:.167,strict:.195}[profile];
    for(const mode of ['base','grown','extreme'])run(100,100,mode,2);
  }else if(profile==='long'){
    for(const n of [50,100])for(const mode of ['base','extreme'])run(n,100,mode,5);
  }else if(profile==='fixed'){
    for(const n of [50,100])for(const mode of ['fixedGenes','fixedHalf','fixedFull']){
      const z=fixture(n,1,mode);
      assert.ok(z.animals.every(a=>geneQuality(a)>80));
      if(mode!=='fixedGenes')assert.equal(z.animals.filter(a=>a.albino).length,z.animals.length/2);
      resumeZoo(z,MONTH*2);
      const r=resumeZoo(z,MONTH*3),revenue=r.tickets+r.donations+sum(r.sales);
      console.log(JSON.stringify({profile:mode,n,animals:z.animals.length,appeal:stats(z).reputation,
        entries:r.entries,tickets:r.tickets,donations:r.donations,sales:sum(r.sales),costs:round(sum(r.costs)),
        profit:round(r.net),margin:round(r.net/revenue*100)}));
    }
  }else for(const n of sizes)for(const level of [0,50,100])run(n,level,profile,2);
}
