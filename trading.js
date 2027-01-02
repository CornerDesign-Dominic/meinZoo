import { MONTH, assortmentBonus, concessions, levels, operating } from './balance.js';

export function offer(kind, level) {
  const info=concessions[kind], stage=levels[level-1];
  if (!stage || !Object.hasOwn(concessions,kind)) return null;
  return {...stage,name:info.names[level-1],cost:stage.factor*info.cost};
}

export const priceOf=(stand,p)=>stand.prices?.[p.id]??p.price;
// Preise in Zehnteln vergleichen und addieren, damit weder wiederholtes
// Tippen noch ein langer Offline-Lauf die Kaufgrenze verschieben.
const tenths=value=>Math.round(value*10);
export const priceStep=(price,steps)=>(tenths(price)+steps)/10;
export const maxPrice=p=>priceStep(p.price,Math.ceil((p.chance+assortmentBonus)/10));
export const chanceAt=(p,price,slots=1)=>Math.max(0,Math.min(100,
  p.chance+(slots>=2?assortmentBonus:0)-10*(tenths(price)-tenths(p.price))));
const addMoney=(a,b)=>(tenths(a??0)+tenths(b))/10;
export function legacyItem(kind){
  return kind==='food'?{id:'hotdog',price:4,goods:2}:{id:'lemon',price:2,goods:1};
}
export function menuOf(stand) {
  const {products}=concessions[stand.kind];
  return stand.menu?.length ? products.filter(p=>stand.menu.includes(p.id)) : products.slice(0,1);
}

// Je Gast und Stand beim Eintritt genau eine Wahl und ein Preiswurf.
// Den Preis festhalten, damit Änderungen nur neu eintretende Gäste betreffen.
export function planOrders(group,stands,draw) {
  group.wants={};
  group.orders={};
  for(const stand of stands) {
    const menu=menuOf(stand), items=[];
    for(let i=0;i<group.size;i++) {
      const p=menu[Math.floor(draw()*menu.length)], price=priceOf(stand,p);
      if(draw()*100<chanceAt(p,price,menu.length)) items.push({id:p.id,price});
    }
    group.wants[stand.kind]=items.length;
    if(items.length) group.orders[stand.kind]=items;
  }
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
    sales:{drinks:0,food:0},costs:{...runningCosts(0,0,0,0,0,0),goods:0},net:0};
}

export const sum = values => Object.values(values).reduce((a,b)=>a+b,0);
export function mergeLedger(to,from) {
  for(const key of ['tickets','donations','expenses','support','net']) to[key]+=from[key]??0;
  for(const [k,v] of Object.entries(from.sales)) to.sales[k]=addMoney(to.sales[k],v);
  for(const k of Object.keys(to.costs)) {
    const value=from.costs?.[k]??(k==='feed'?from.feed:0);
    to.costs[k]=k==='goods'?addMoney(to.costs[k],value):to.costs[k]+value;
  }
  to.feed=to.costs.feed;
  return to;
}

// Ein Familienmitglied kauft für die gesamte Gruppe. Die feste Streuung
// sorgt für dieselbe Bedienzeit in Vorschau, Spielstand und Offline-Lauf.
export const advanceTime=1000;
export const averageService=stand=>5000-(stand.register??0)*100;
export function serviceTime(stand,group) {
  const seed=Math.imul(group.id,2654435761)^Math.imul(stand.id,2246822519);
  return averageService(stand)-500+(seed>>>0)%1001;
}
export function previewStand(stand) {
  return {...stand,queue:[],lines:{0:[...stand.lines?.[0]??[]]}};
}
export function waitingParties(stand) {
  return stand.lines?.[0]?.length??0;
}
function trimLines(stand,time) {
  const line=stand.lines?.[0];
  while(line?.length && line[0]<=time) line.shift();
}

export function processOrder(stand,group,index,time) {
  const kind=stand.kind, count=group.wants?.[kind]??0;
  if(group.purchased?.[kind])return;
  (group.purchased??={})[kind]=true;
  stand.declined=(stand.declined??0)+Math.max(0,(group.size??count)-count);
  if(!count)return;
  trimLines(stand,time);
  const line=(stand.lines??={})[0]??=[];
  stand.requests=(stand.requests??0)+count;
  // Ein Platz für die ganze Gruppe. Bei voller Schlange entfällt die gesamte Bestellung.
  if(line.length>=(stand.places??1)){
    stand.lost=(stand.lost??0)+count;
    return;
  }
  const start=line.length ? line.at(-1)+advanceTime : time;
  const service=serviceTime(stand,group), finish=start+service;
  group.waits??={};
  group.waits[index]={duration:finish-time,position:line.length,service,lane:0};
  line.push(finish);
  group.until+=finish-time;
  // V215 kannte nur die Stückzahl. Bereits zugesagte Käufe behalten ihren alten Preis.
  const items=group.orders?.[kind]?.length===count?group.orders[kind]:Array(count).fill(legacyItem(kind));
  (stand.queue??=[]).push({finish,items});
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
  return settleOrders(zoo,end,ledger);
}

export function settleOrders(zoo,end,ledger=newLedger()) {
  for(const stand of zoo.stands){
    trimLines(stand,end);
    const queue=stand.queue??=[];
    const info=concessions[stand.kind];
    // Alte, noch offene Einzelbuchungen können später fällig sein als neue Gruppen.
    stand.queue=queue.filter(order=>{
      if((order.finish??order)>end)return true;
      for(const item of order.items??[legacyItem(stand.kind)]){
        const p=info.products.find(p=>p.id===item.id);
        const cost=item.goods??p.goods;
        ledger.sales[stand.kind]=addMoney(ledger.sales[stand.kind],item.price);
        ledger.costs.goods=addMoney(ledger.costs.goods,cost);
        stand.revenue=addMoney(stand.revenue,item.price);
        stand.goods=addMoney(stand.goods,cost);
        stand.sold=(stand.sold??0)+1;
        const units=stand.units??={};
        units[p.id]=(units[p.id]??0)+1;
      }
      return false;
    });
  }
  return ledger;
}
