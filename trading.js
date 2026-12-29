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

export function processOrder(stand,group,index,time) {
  const kind=stand.kind;
  const count=group.wants?.[kind]??0;
  if(!count || group.purchased?.[kind])return;
  (group.purchased??={})[kind]=true;
  const stage=offer(kind,stand.level??1);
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
  if(queue.length===before)return;
  const waiting=queue.filter(t=>t>time && t<=finish).length;
  group.waits??={};
  group.waits[index]={duration:finish-time,position:waiting-1,service:stage.service};
  group.until+=finish-time;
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
