import { planOrders, processOrder, settleOrders } from './trading.js';
import { concessions, economyRules as rules, standWidth } from './balance.js';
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
  const geometry=tourGeometry(zoo);
  return {total,pens,sorted,geometry,arrival:(g,i)=>arrival(g,i,geometry),
    shops:new Map(zoo.stands.map(s=>[s.id,s])),route:geometry.route};
}

// Die Gruppe erhält beim Eintritt einen festen Zufallsablauf. Pro Gast gewinnen
// höchstens zwei Spendenziele nach Zufallsrang, unabhängig von der Wegreihenfolge.
// Erst beim tatsächlichen Halt werden Tier und Spendenbetrag bestimmt.
export function planTour(group, site, rate=rules.giftChance) {
  let seed = Math.imul(group.id, 2654435761) >>> 0;
  const draw=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  group.route=site.route;
  group.cursor=0;
  if (!site.geometry) group.baseEnd=group.until;
  const batch=site.batch;
  group.stops=batch ? new Uint8Array(site.route.length) : {};
  group.gifts=[];
  // Reihenfolge der Zufallszüge bleibt gleich. 0 = vorbei, 1 = Halt,
  // 2 = Halt mit mindestens einer geplanten Spende.
  const stops=[];
  for(const p of site.sorted) if(draw()<p.chance) {
    group.stops[batch ? p.index : p.id]=true;
    stops.push(p);
  }
  for(let member=0;member<group.size;member++){
    const choices=[];
    for(const p of stops) {
      if(draw()>=rate || !p.weight) continue;
      choices.push({p,rank:draw()});
    }
    choices.sort((a,b)=>a.rank-b.rank);
    for(const {p} of choices.slice(0,2)) {
      if(batch) group.stops[p.index]=2;
      group.gifts.push({pen:p.id,member,target:draw(),amount:draw()});
    }
  }
  if(site.geometry) {
    group.pace=walkingPace(group.id);
    group.until=group.start+(batch ?
      Math.round(site.geometry.length*group.pace)+stops.reduce((ms,p)=>ms+stopDuration(group,p.id),0) :
      remainingDuration(group,site.geometry));
  }
  planOrders(group,site.shops?.values()??[],draw);
}

// Layoutkoordinaten in Gehsekunden bei normalem Tempo. Die einmalige
// Skalierung auf die gemessenen Pixel bleibt im Renderer, sodass Spieler
// auf verschiedenen Geräten dieselben Besuche und Einnahmen bekommen.
const habitatScale = {
  wombat: .79, bear: 1.10*1.30/1.17, ibex: 1.05, badger: .85,
  beaver: 1, deer: 1.10, wolf: 1, lynx: 1.05, koala: .90, tiger: 1.10,
};
// Wird eine Station angehängt, wächst nur die Reststrecke. Die Ankunft
// an bereits eingeplanten Stationen bleibt dabei unverändert.
export const stepLength = item => (item.kind==='merch'||Object.hasOwn(concessions,item.kind)) ?
  rules.visitSeconds.stand*standWidth(item.level??1)/70 :
  rules.visitSeconds.enclosure*(habitatScale[item.kind] ?? 1);
const walkingPace = id => 850 + (id * 73 % 31)*10;
const stopDuration = (g,id) => 5000 + ((g.id*73 + id*47)%9)*1000;
const pauseAt = (g,id) => g.stops?.[id] ? stopDuration(g,id) : 0;

// Gruppen desselben Eintrittsschritts teilen bereits eine Route. Die
// zugehörige Geometrie muss nicht tausendfach im Spielstand stehen.
const pathByRoute=new WeakMap();
export function tourGeometry(zoo) {
  return geometryOf(zooLayoutSections(zoo).flatMap(section=>section.items));
}

function geometryOf(items) {
  const route=[], distances=new Map(), centers=new Map(), widths=new Map();
  let length=rules.visitSeconds.entrance/2;
  for (const item of items) {
    const width=stepLength(item);
    widths.set(item.id,width);
    distances.set(item.id,length+width/2);
    route.push(item.id);
    length+=width;
  }
  length+=rules.visitSeconds.entrance/2;
  for(const [id,d] of distances) centers.set(id,d/length);
  const geometry={route,centers,distances,widths,length};
  pathByRoute.set(route,geometry);
  return geometry;
}

function remainingDuration(g,geometry) {
  let duration=Math.round((geometry.length-(g.origin??0))*g.pace);
  for(const id of g.route) duration+=pauseAt(g,id);
  return duration;
}

// Die Standwartezeit steht erst an der Kasse fest. Pausen vor dem Cursor
// werden fortgeschrieben. So kostet die nächste Ankunft auch im großen Zoo
// nur einen Karten-Zugriff, ohne pro Gast einen zweiten Fahrplan zu speichern.
export function arrival(group,index,geometry=pathByRoute.get(group.route)) {
  if (group.pace && geometry) {
    let delay=group.rest??0;
    for(let i=group.cursor; i<index; i++) delay+=pauseAt(group,group.route[i])+(group.waits?.[i]?.duration??0);
    for(let i=group.cursor-1; i>=index; i--) delay-=pauseAt(group,group.route[i])+(group.waits?.[i]?.duration??0);
    const distance=geometry.distances.get(group.route[index]) ?? geometry.length;
    return (group.resume??group.start)+delay+Math.round((distance-(group.origin??0))*group.pace);
  }
  // Spielstände vor V214 und reine Simulationsdaten ohne Geometrie.
  let delay=0;
  if(group.waits) for(const key in group.waits) if(Number(key)<index) delay+=group.waits[key].duration;
  return group.start+delay+Math.floor(((group.baseEnd??group.until)-group.start)*(index+1)/(group.route.length+1));
}

export function walkSegment(g,clock,geometry) {
  const index=(g.cursor??0)-1;
  const route=g.route??[];
  const from=index<0 ? (g.origin??0)/geometry.length : geometry.centers.get(route[index]) ?? (index+1)/(route.length+1);
  let to=Math.max(from,geometry.centers.get(route[index+1]) ?? 1);
  const start=index<0 ? (g.anchorTime??g.start) : arrival(g,index,geometry);
  let end=index+1<route.length ? arrival(g,index+1,geometry) : g.until;
  // V213 speicherte neu gebaute Abschnitte einzeln hinter dem alten Ausgang.
  if (index+1===route.length && g.extensions) {
    for(let i=g.extensions.length-1;i>=0;i--) {
      const {id,duration}=g.extensions[i];
      const next=end-duration;
      const left=Math.max(from,to-(geometry.widths.get(id)??0)/geometry.length);
      if(clock>=next) return {from:left,to,start:next,depart:next,end,index:-1,
        fraction:Math.min(1,(clock-next)/Math.max(1,duration))};
      end=next;
      to=left;
    }
  }
  const wait=g.waits?.[index];
  const depart=index<0 ? (g.resume??start) : start+(wait?.duration??
    (g.pace ? pauseAt(g,route[index]) : g.stops?.[route[index]] ? Math.min(9000,(end-start)*.55) : 0));
  const fraction=Math.min(1,Math.max(0,(clock-depart)/Math.max(1,end-depart)));
  return {from,to,start,depart,end,index,wait,fraction};
}

// Nach dem Umbau ist nur der noch offene Teil der ursprünglichen Route
// zulässig. Keine Neuauslosung und keine zweite Chance auf bereits bezahlte
// Käufe oder Spenden. Am verschobenen Stand wird eine laufende Bestellung
// noch abgerechnet, aber die Gruppe bleibt an ihrer bisherigen Position.
export function rerouteVisitors(zoo,previous,next,removedId) {
  const sameOrder=previous.route.length===next.route.length && previous.route.every((id,i)=>next.route[i]===id);
  if(sameOrder && previous.route.every(id=>previous.widths.get(id)===next.widths.get(id))) return;
  for(const g of zoo.gate.groups) {
    if(!g.route || g.until<=zoo.time) continue;
    if(removedId!=null && !g.pace && !g.route.includes(removedId)) continue;
    rerouteGroup(g,zoo.time,previous,next,sameOrder);
  }
}

// Alte Spielstände können nach einem früheren Umbau noch gegenläufige
// Routen enthalten. Nur diese Routen einmalig beim Laden korrigieren.
export function repairLegacyTours(zoo) {
  // Vor V215 waren sämtliche Standflächen gleich breit. Laufende Käufe
  // behalten ihre Zusage und belegen bis zum Abschluss die erste Ausgabe.
  const oldStands=zoo.stands.filter(stand=>!stand.lines);
  if(oldStands.length) {
    const previous=tourGeometry({...zoo,stands:zoo.stands.map(s=>s.lines?s:{...s,level:5})});
    for (const stand of oldStands) stand.lines={};
    const next=tourGeometry(zoo);
    rerouteVisitors(zoo,previous,next);
    const stands=new Map(oldStands.map(s=>[s.id,s]));
    for(const g of zoo.gate.groups??[]) {
      const current=g.cursor-1, stand=stands.get(g.route?.[current]);
      if(!stand || !g.waits?.[current]) continue;
      const {depart}=walkSegment(g,zoo.time,next);
      if(depart>zoo.time) (stand.lines[0]??=[]).push(depart);
    }
    for(const stand of oldStands) stand.lines[0]?.sort((a,b)=>a-b);
  }
  if(!zoo.gate.groups?.some(g=>g.route && !g.pace)) return;
  const next=tourGeometry(zoo);
  const items=new Map([...zoo.pens,...zoo.stands].map(item=>[item.id,item]));
  for(const g of zoo.gate.groups) {
    if(!g.route || g.pace || g.until<=zoo.time) continue;
    const ids=g.route.concat((g.extensions??[]).map(part=>part.id));
    if(ids.length===next.route.length && ids.every((id,i)=>next.route[i]===id)) continue;
    const previous=geometryOf(ids.map(id=>items.get(id)??{id}));
    rerouteGroup(g,zoo.time,previous,next);
  }
}

// Beim Ausbau wandert die Theke mit dem Stand. Wer hier bedient wird,
// bleibt an der Theke, andere Gruppen behalten ihren Fortschritt zwischen
// den benachbarten Stationen. Beim Umsortieren gilt die absolute Position.
function resizedDistance(previous,next,distance) {
  let a=0, b=0;
  for(const [id,d] of previous.distances) {
    const target=next.distances.get(id);
    if(d>=distance) return b+(distance-a)*(target-b)/(d-a);
    a=d;
    b=target;
  }
  return b+(distance-a)*(next.length-b)/(previous.length-a);
}

function rerouteGroup(g,clock,previous,next,resized=false) {
  const {from,to,fraction,index,start,depart,wait}=walkSegment(g,clock,previous);
  const distance=(from+(to-from)*fraction)*previous.length;
  const origin=resized ? resizedDistance(previous,next,distance) : Math.min(next.length,distance);
  const pending=new Set(g.route.slice(g.cursor));
  const route=next.route.filter(id=>pending.has(id) && next.distances.get(id)>origin+.001);
  const current=g.route[index];
  const keep=depart>clock && Math.abs(next.distances.get(current)-origin)<.001;
  g.pace??=walkingPace(g.id);
  g.cursor=keep ? 1 : 0;
  g.route=keep ? [current,...route] : route;
  // Vergangene Entscheidungen brauchen nach dem Umbau keinen Speicher.
  pending.clear();
  const stops={};
  for(const id of g.route) {
    pending.add(id);
    if(g.stops?.[id]) stops[id]=true;
  }
  g.stops=stops;
  g.gifts=(g.gifts??[]).filter(gift=>pending.has(gift.pen) && gift.pen!==current);
  pathByRoute.set(g.route,next);
  g.origin=origin;
  g.anchorTime=clock;
  g.resume=keep ? start : Math.max(clock,depart);
  g.rest=keep ? (wait?.duration??pauseAt(g,current)) : 0;
  if(keep && wait) g.waits={0:wait};
  else delete g.waits;
  delete g.extensions;
  delete g.baseEnd;
  g.until=g.resume+remainingDuration(g,next)+(keep && wait ? wait.duration : 0);
}

export function visitPens(zoo,site,end) {
  const gate=zoo.gate;
  const records=gate.records??={};
  const animals=gate.animals??={};
  let donations=0;
  for(const g of gate.groups) if(g.route)
    donations+=visitGroup(g,site,end,records,animals);
  return donations;
}

// Bestehende Besucher behalten auch nach einem Umbau ihre individuelle Route.
// Im Live-Betrieb hat trade die Standzeiten bereits ermittelt.
function visitGroup(g,site,end,records,animals,events) {
  let donations=0;
  while(g.cursor<g.route.length) {
    const i=g.cursor,id=g.route[i];
    const time=arrival(g,i,site.geometry);
    if(time>end) break;
    const stand=events && site.shops.get(id);
    if(stand){
      events.push({time,g,i,stand});
      break;
    }
    g.cursor++;
    if(g.pace) g.rest=(g.rest??0)+pauseAt(g,id)+(g.waits?.[i]?.duration??0);
    const p=site.pens.get(id);
    if(p) donations+=recordVisit(g,p,time,g.stops[id] ? 2 : 0,records,animals);
  }
  return donations;
}

function recordVisit(g,p,time,halt,records,animals) {
  const id=p.id;
  const r=records[id]??={passed:0,stops:0,donors:0,total:0};
  r.passed+=g.size;
  if(!halt) return 0;
  r.stops+=g.size;
  if(halt!==2 || !p.weight) return 0;
  let donations=0;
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
  return donations;
}

// Kompakte Haltepläne nur innerhalb eines Aufholvorgangs. Die Route bleibt
// dabei fest, auch wenn durch Zucht oder Alterung die Gewichte wechseln.
export function prepareBatch(site) {
  site.batch=site.route.map((id,index)=>{
    const pen=site.pens.get(id);
    if(pen) pen.index=index;
    return {id,pen,stand:site.shops.get(id),distance:site.geometry.distances.get(id)};
  });
}

// Einheitliche Objektform für die vielen kurzlebigen Gruppen. Nur Gruppen,
// die noch zu sehen sind, werden zurück ins normale Speicherformat übersetzt.
export function newBatchGroup(id,size,start) {
  return {id,size,start,route:null,cursor:0,stops:null,gifts:null,pace:0,until:0,
    wants:null,orders:null,rest:undefined,coins:undefined,purchased:undefined,waits:undefined};
}

export function restoreStops(groups) {
  for(const g of groups) if(g.stops instanceof Uint8Array) {
    const stops={};
    for(let i=0;i<g.route.length;i++) if(g.stops[i]) stops[g.route[i]]=true;
    g.stops=stops;
    for(const key of ['rest','coins','purchased','waits']) if(g[key]===undefined) delete g[key];
  }
}

// Während der Rückkehr ändert sich die Anordnung nicht. Pro Zeitschritt
// nur einmal bis zur nächsten Kasse laufen und alle Gehegestopps zusammen
// abrechnen. Erst die echte Wartezeit bestimmt die folgenden Ankünfte.
export function offlineVisits(zoo,site,end) {
  const gate=zoo.gate, records=gate.records??={}, animals=gate.animals??={};
  const events=[];
  let donations=0;
  function collect(g) {
    if(!(g.stops instanceof Uint8Array)){
      donations+=visitGroup(g,site,end,records,animals,events);
      return;
    }
    const path=site.batch;
    let rest=g.rest??0;
    while(g.cursor<path.length) {
      const i=g.cursor,point=path[i];
      const time=g.start+rest+Math.round(point.distance*g.pace);
      if(time>end) break;
      if(point.stand){
        events.push({time,g,i,stand:point.stand});
        break;
      }
      g.cursor++;
      const halt=g.stops[i];
      if(halt) rest+=stopDuration(g,point.id);
      if(point.pen) donations+=recordVisit(g,point.pen,time,halt,records,animals);
    }
    if(g.cursor) g.rest=rest;
  }
  for(const group of gate.groups) if(group.route) collect(group);
  while(events.length) {
    events.sort((a,b)=>b.time-a.time||b.g.id-a.g.id);
    const {time,g,i,stand}=events.pop();
    processOrder(stand,g,i,time);
    g.cursor++;
    if(g.pace) g.rest=(g.rest??0)+(g.waits?.[i]?.duration??0);
    collect(g);
  }
  let alive=0;
  for(const g of gate.groups) if(g.until>end) gate.groups[alive++]=g;
  gate.groups.length=alive;
  return {ledger:settleOrders(zoo,end),donations};
}
