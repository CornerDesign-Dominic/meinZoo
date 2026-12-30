import { concessions, economyRules as rules } from './balance.js';
import { zooLayoutSections } from './zoo-layout.js';

export function stopChance(value, average) {
  return average > 0 ? Math.min(.9, Math.max(.15,.1+.2*value/average)) : 0;
}

export function donationRange(ratio) {
  return rules.gifts.find(([upper]) => ratio < upper).slice(1);
}

// The layout controls arrival times only. Draw against stable IDs so moving
// a popular enclosure to the end of the path never costs it a chance.
export function attractions(zoo, housed, appeal) {
  const pens = new Map();
  let total = 0;
  for (const a of housed) {
    if (!pens.has(a.pen)) pens.set(a.pen,{id:a.pen,weight:0,animals:[]});
    const p=pens.get(a.pen), weight=appeal(a);
    p.animals.push({id:a.id,weight});
    p.weight+=weight;
    total+=weight;
  }
  const sorted=[...pens.values()].sort((a,b)=>a.id-b.id);
  for (const p of sorted) {
    p.chance=stopChance(p.weight,total/pens.size);
    for(const a of p.animals) a.range=donationRange(total ? a.weight*housed.length/total : 0);
  }
  return {total,pens,sorted,arrival,shops:new Map(zoo.stands.map(s=>[s.id,s])),route:zooLayoutSections(zoo).flatMap(s=>s.items.map(i=>i.id))};
}

// Die Gruppe erhält beim Eintritt einen festen Zufallsablauf. Pro Gast gewinnen
// höchstens zwei Spendenziele nach Zufallsrang, unabhängig von der Wegreihenfolge.
// Erst beim tatsächlichen Halt werden Tier und Spendenbetrag bestimmt.
export function planTour(group, site, rate=rules.giftChance) {
  let seed = Math.imul(group.id, 2654435761) >>> 0;
  const draw=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  group.route=site.route;
  group.cursor=0;
  group.baseEnd=group.until;
  group.stops={};
  group.gifts=[];
  for(const p of site.sorted) if(draw()<p.chance) group.stops[p.id]=true;
  for(let member=0;member<group.size;member++){
    const choices=[];
    for(const p of site.sorted) {
      if(!group.stops[p.id] || draw()>=rate || !p.weight) continue;
      choices.push({pen:p.id,member,rank:draw()});
    }
    choices.sort((a,b)=>a.rank-b.rank);
    for(const {pen} of choices.slice(0,2)) group.gifts.push({pen,member,target:draw(),amount:draw()});
  }
  group.wants={};
  for(const [kind,info] of Object.entries(concessions)) {
    let count=0;
    for(let i=0;i<group.size;i++) if(draw()<info.demand) count++;
    group.wants[kind]=count;
  }
}

export function arrival(group,index) {
  let delay=0;
  if(group.waits) for(const key in group.waits) if(Number(key)<index) delay+=group.waits[key].duration;
  return group.start+delay+Math.floor(((group.baseEnd??group.until)-group.start)*(index+1)/(group.route.length+1));
}

export function visitPens(zoo,site,end) {
  const gate=zoo.gate;
  const records=gate.records??={};
  const animals=gate.animals??={};
  let donations=0;
  for(const g of gate.groups) {
    if(!g.route) continue; // already admitted before the update
    while(g.cursor<g.route.length && arrival(g,g.cursor)<=end) {
      const time=arrival(g,g.cursor), id=g.route[g.cursor++];
      const p=site.pens.get(id);
      if(!p) continue;
      const r=records[id]??={passed:0,stops:0,donors:0,total:0};
      r.passed+=g.size;
      if(!g.stops[id]) continue;
      r.stops+=g.size;
      if(!p.weight) continue;
      for(const gift of g.gifts) {
        if(gift.pen!==id) continue;
        let roll=gift.target*p.weight;
        const a=p.animals.find(a=>(roll-=a.weight)<0);
        const [low,high]=a.range;
        const value=low+Math.floor(gift.amount*(high-low+1));
        animals[a.id]=(animals[a.id]??0)+value;
        r.donors++;
        r.total+=value;
        donations+=value;
        (g.coins??={})[gift.member]={time,value};
      }
    }
  }
  return donations;
}
