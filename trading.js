import { MONTH, concessions, levels, operating } from './balance.js';

export function offer(kind, level) {
  const info=concessions[kind], stage=levels[level-1];
  if (!stage || !Object.hasOwn(concessions,kind)) return null;
  const capacity=Math.round(stage.capacity * info.demand);
  return {...stage,capacity,service:Math.ceil(MONTH/capacity),
    name:info.names[level-1],cost:stage.factor*info.cost};
}

export function enclosureStaff(occupied) {
  let total=0, previous=0;
  for(const {through,rate} of operating.staffing) {
    total+=(Math.min(occupied,through)-previous)*rate;
    if(occupied<=through) break;
    previous=through;
  }
  return total;
}

export function runningCosts(occupied, animals, guests, feed, staff, extraGuests) {
  return {
    feed, medical:animals*operating.medical, maintenance:animals*operating.maintenance,
    personnel:occupied ? operating.base+enclosureStaff(occupied)+staff+extraGuests*operating.extra*occupied : 0,
    cleaning:Math.round(guests*operating.cleaning*100)/100, facilities:Math.round(guests*operating.facilities*occupied*100)/100,
  };
}

export function newLedger() {
  return {tickets:0,donations:0,support:0,expenses:0,
    sales:{drinks:0,food:0,merch:0},costs:{...runningCosts(0,0,0,0,0,0),goods:0},net:0};
}

export const sum = values => Object.values(values).reduce((a,b)=>a+b,0);
export function mergeLedger(to,from) {
  for(const key of ['tickets','donations','expenses','support','net']) to[key]+=from[key]??0;
  for(const k of Object.keys(to.sales)) to.sales[k]+=from.sales[k]??0;
  for(const k of Object.keys(to.costs)) to.costs[k]+=from.costs?.[k]??(k==='feed'?from.feed:0);
  to.feed=to.costs.feed;
  return to;
}

// Ein Familienmitglied kauft für die gesamte Gruppe. Die feste Streuung
// sorgt für dieselbe Bedienzeit in Vorschau, Spielstand und Offline-Lauf.
export const advanceTime=1000;
export const laneCount=stand=>stand.level>=4 ? 2 : 1;
export function serviceTime(stand,group) {
  const seed=Math.imul(group.id,2654435761)^Math.imul(stand.id,2246822519);
  return 2500+(seed>>>0)%1001;
}

export function previewStand(stand) {
  const {id,kind,level,queue=[],lines={}}=stand;
  return {id,kind,level,queue:[...queue],lines:{0:[...lines[0]??[]],1:[...lines[1]??[]]}};
}

export function waitingParties(stand) {
  return (stand.lines?.[0]?.length??0)+(stand.lines?.[1]?.length??0);
}

function trimLines(stand,time) {
  for(const line of Object.values(stand.lines??{}))
    while(line.length && line[0]<=time) line.shift();
}

function serve(stand,group,index,time) {
  trimLines(stand,time);
  const lines=stand.lines??={};
  const left=lines[0]??=[];
  let lane=0;
  if(laneCount(stand)===2) {
    const right=lines[1]??=[];
    // Bei Gleichstand erst den früher freien Platz, dann abwechselnd
    // nach Gruppen-ID wählen, damit beide Ausgaben genutzt werden.
    const delta=left.length-right.length || (left.at(-1)??0)-(right.at(-1)??0);
    if(delta>0 || (!delta && group.id%2===0)) lane=1;
  }
  const line=lines[lane];
  const start=line.length ? line.at(-1)+advanceTime : time;
  const service=serviceTime(stand,group);
  const duration=start-time+service;
  group.waits??={};
  group.waits[index]={duration,position:line.length,service,lane};
  line.push(start+service);
  group.until+=duration;
}

export function processOrder(stand,group,index,time) {
  const kind=stand.kind;
  const count=group.wants?.[kind]??0;
  if(!count || group.purchased?.[kind])return;
  (group.purchased??={})[kind]=true;
  const stage=offer(kind,stand.level??1);
  // Die Warenkapazität gilt weiter je Artikel für den ganzen Stand.
  // Ein zweiter Verkäufer verdoppelt weder das Kontingent noch den Umsatz.
  const queue=stand.queue??=[];
  let finish=Math.max(time,queue.at(-1)??0);
  const before=queue.length;
  for(let n=0;n<count;n++){
    stand.requests=(stand.requests??0)+1;
    if(finish-time>stage.patience || queue.filter(t=>t>time).length>=stage.queue){
      stand.lost=(stand.lost??0)+1;
      continue;
    }
    finish+=stage.service;
    queue.push(finish);
  }
  if(queue.length>before) serve(stand,group,index,time);
}

// Traverse arrivals chronologically even if a single offline tick spans many
// customers. Each group's later stops shift with its actual checkout time.
export function trade(zoo,site,end) {
  const ledger=newLedger();
  const events=[];
  function schedule(group,from) {
    for(let i=from;i<group.route.length;i++){
      const time=site.arrival(group,i);
      if(time>end) break;
      const stand=site.shops.get(group.route[i]);
      if(!stand) continue;
      events.push({time,group,i,stand});
      break;
    }
  }
  if(!zoo.stands.length) return ledger;
  for(const group of zoo.gate.groups) if(group.route) schedule(group,group.cursor);
  while(events.length){
    events.sort((a,b)=>b.time-a.time||b.group.id-a.group.id);
    const {group,i,time,stand}=events.pop();
    processOrder(stand,group,i,time);
    schedule(group,i+1);
  }
  for(const stand of zoo.stands){
    trimLines(stand,end);
    const queue=stand.queue??=[];
    let sold=0;
    while(queue.length && queue[0]<=end){queue.shift();sold++;}
    const info=concessions[stand.kind];
    ledger.sales[stand.kind]+=sold*info.price;
    ledger.costs.goods+=sold*info.goods;
    stand.sold=(stand.sold??0)+sold;
  }
  return ledger;
}
