import { globalId, founderOrChild, ensureIdentities, departing } from './identity.js';
import { maxPrice, legacyItem, averageService, menuOf, priceOf, chanceAt, offer, newLedger, runningCosts, sum, mergeLedger, trade } from './trading.js';
import { operating, standExtras, levels } from './balance.js';
export { offer, newLedger, sum } from './trading.js';
import { prepareBatch, newBatchGroup, restoreStops, offlineVisits, attractions, planTour, visitPens, tourGeometry, rerouteVisitors, stepLength, repairLegacyTours } from './tours.js';
import { getZooLayout } from './zoo-layout.js';
import { DAY, MONTH, nurseryPrices, adultReleasePrices, researchStationCost,
  releaseByStage, concessions, species, enclosurePlans,
  dailyPurchaseLimit, genetics, economyRules as rules } from './balance.js';
import { animalGenes, animalAppeal, attemptCount, deathRisk, geneQuality, inheritTraits,
  pregnancyRate, rollLengthMm, rollPurchaseGenes, seniorAge, traitStatus } from './genetics.js';

// Gemeinsame Schnittstelle für Spiel, Server und Simulationen.
export * from './balance.js';
export { animalGenes, animalAppeal, attemptCount, deathRisk, geneQuality, inheritTraits,
  pregnancyRate, rollLengthMm, seniorAge, traitStatus, geneLabels, albinoChance,
  visibleAlbinoChance, inheritGene, sizeBonus, charismaBonus } from './genetics.js';

function penKind(zoo, pen) {
  return pen.kind ?? residents(zoo, pen.id)[0]?.kind ?? Object.keys(species).find(kind => species[kind].climate === pen.climate);
}

export const penName = (zoo, pen) => species[penKind(zoo, pen)].enclosureName;

export function newGame(now = Date.now()) {
  return { identityVersion: 1, zooId: globalId('z'), version: 3, cash: rules.startingCash, tokens: rules.startingTokens, time: 0, updated: now, carry: 0, nurseryPlaces:0, ledger:newLedger(), gate: newGate(),
    research: { unlocked: false }, breedingBook: {}, diary: {}, pens: [], animals: [], log: [], nextId: 1, stands: [] };
}

// Last playable prices (v197), retained solely for refunding historical saves.
const retired = Object.freeze({
  fox: {price:24,base:3500,max:12,adultAge:{m:10/12,w:10/12},senior:7,rewards:[3,6,1],research:10000,researchMax:10},
  lion:{price:160,base:18000,max:9,adultAge:{m:2.5,w:2},senior:12,rewards:[9,18,3],research:40000,researchMax:7},
});
export const isRetiredSpecies = kind => Object.hasOwn(retired,kind) || kind==='meerkat';
const omitKeys=(obj,keys)=>Object.fromEntries(Object.entries(obj).filter(([key])=>!keys.has(key)));
const legacyPenKind=(pen,animals)=>pen.kind ?? animals.find(a=>a.pen===pen.id)?.kind ??
  (pen.climate==='dry'?'meerkat':pen.climate==='savanna'?'lion':
    pen.climate==='forest'&&(pen.fence==='wood'||[80,100].includes(pen.area))?'fox':undefined);

// Strip old stock before any art lookup, age calculation or simulation.
// This is a pure transformation: a reload of the already migrated save
// finds no retired stock or projects and cannot credit the refund twice.
export function prepareSpeciesRetirement(saved) {
  const report={animals:0,purchased:0,offspring:0,pens:0,tokens:0,construction:0,research:0};
  if(!Array.isArray(saved?.animals)||!Array.isArray(saved?.pens))return {state:saved,report};
  const removedAnimals=saved.animals.filter(a=>isRetiredSpecies(a.kind));
  const removedPens=saved.pens.filter(p=>isRetiredSpecies(legacyPenKind(p,saved.animals)));
  const oldProjects=saved.research?.projects??{};
  const keys=new Set(['fox','lion','meerkat']);
  const hasRecords=[saved.breedingBook,saved.shopPurchases?.bySpecies,oldProjects].some(o=>o&&Object.keys(o).some(k=>keys.has(k)));
  if(!removedAnimals.length&&!removedPens.length&&!hasRecords)return {state:saved,report};
  const animalIds=new Set(removedAnimals.map(a=>String(a.id)));
  const penIds=new Set(removedPens.map(p=>String(p.id)));
  for(const a of removedAnimals) {
    const rule=Object.hasOwn(retired,a.kind)?retired[a.kind]:null;
    if(!rule)continue; // previously retired meerkats retain their migration policy
    report.animals++;
    if(!a.bred){report.purchased++;report.tokens+=rule.price;}
    else {
      report.offspring++;
      const age=Math.max(0,((saved.time??0)-(a.born??0))/DAY);
      const stage=age<rule.adultAge[a.sex]?0:age>=(a.seniorAge??rule.senior)?2:1;
      report.tokens+=rule.rewards[stage]; // compensation without a release charge
    }
  }
  for(const p of removedPens){
    const kind=legacyPenKind(p,saved.animals);
    const rule=Object.hasOwn(retired,kind)?retired[kind]:null;
    if(!rule)continue;
    report.pens++;report.construction+=rule.base;
    // Old versions did not record individual enclosure payments; reconstruct
    // the paid upgrade levels from the stored capacity, never from occupancy.
    const max=Math.min(rule.max,Math.max(3,Number.isInteger(p.capacity)?p.capacity:3));
    for(let n=3;n<max;n++)report.construction+=Math.round(rule.base*(25+(n-3)*10)/100);
  }
  for(const [kind,rule] of Object.entries(retired)){
    const project=oldProjects[kind];
    if(!project)continue;
    const complete=Math.max(0,Math.min(rule.researchMax,Math.floor(Number(project.bonus)||0)));
    const paid=complete+Number(project.remaining!=null&&complete<rule.researchMax);
    for(let level=0;level<paid;level++)report.research+=rule.research*(1+level*.25);
  }
  const state={...saved,
    pens:saved.pens.filter(p=>!penIds.has(String(p.id))),
    animals:saved.animals.filter(a=>!animalIds.has(String(a.id))).map(a=>{
      if(!penIds.has(String(a.pen))&&!penIds.has(String(a.pendingRelease?.pen)))return a;
      const copy={...a};
      if(penIds.has(String(copy.pen))){copy.pen=null;delete copy.nextAttempt;}
      if(penIds.has(String(copy.pendingRelease?.pen)))delete copy.pendingRelease;
      return copy;
    })
  };
  if(saved.breedingBook)state.breedingBook=omitKeys(saved.breedingBook,keys);
  if(saved.shopPurchases?.bySpecies)state.shopPurchases={...saved.shopPurchases,bySpecies:omitKeys(saved.shopPurchases.bySpecies,keys)};
  if(saved.research?.projects)state.research={...saved.research,projects:omitKeys(oldProjects,keys)};
  if(saved.zooPlacement){
    const keep=id=>!penIds.has(String(id));
    const {groups,order,ungrouped}=saved.zooPlacement;
    state.zooPlacement={...saved.zooPlacement,
      ...(Array.isArray(groups)&&{groups:groups.map(g=>({...g,items:g.items?.filter(keep)??[]}))}),
      ...(Array.isArray(order)&&{order:order.filter(keep)}),
      ...(Array.isArray(ungrouped)&&{ungrouped:ungrouped.filter(keep)})};
  }
  if(saved.gate){
    const {records,previousRecords,animals,groups}=saved.gate;
    state.gate={...saved.gate,
      ...(records&&{records:omitKeys(records,penIds)}),
      ...(previousRecords&&{previousRecords:omitKeys(previousRecords,penIds)}),
      ...(animals&&{animals:omitKeys(animals,animalIds)}),
      // Existing paid visitors keep their time schedule; removed stops/gifts
      // are discarded, and the empty route positions expire with the tours.
      ...(Array.isArray(groups)&&{groups:groups.map(g=>({...g,
        ...(g.stops&&{stops:omitKeys(g.stops,penIds)}),
        ...(g.gifts&&{gifts:g.gifts.filter(gift=>!penIds.has(String(gift.pen)))})}))})
    };
  }
  return {state:structuredClone(state),report};
}

function creditRetirement(zoo,refund){
  const cash=refund.construction+refund.research;
  if(!refund.animals&&!refund.pens&&!cash)return;
  zoo.tokens+=refund.tokens;
  if(cash)credit(zoo,cash);
  log(zoo,'Tierartenwechsel: Rotfüchse und Löwen entfernt. '+refund.tokens+' Tiermünzen und '+cash+' Zoogeld erstattet.');
  addDiaryEntry(zoo,'refund','Tierartenwechsel · '+refund.animals+' Tiere, '+refund.pens+' Gehege · '+refund.tokens+' TM / '+cash+' ZG erstattet.',zoo.time);
}

// Normalized server checkpoints use the same retirement/refund calculation.
export function migrateRetiredSpecies(zoo) {
  const {state,report}=prepareSpeciesRetirement(zoo);
  if(state!==zoo){
    Object.assign(zoo,state);
    zoo.ledger??=newLedger();
    zoo.diary??={};
    creditRetirement(zoo,report);
  }
  return report;
}

export function loadGame(saved, now = Date.now()) {
  const migration=prepareSpeciesRetirement(saved);
  saved=migration.state;
  const zoo = restoreGame(saved, now);
  delete zoo.releaseReputation;
  // Old starter saves cannot afford any enclosure at the new prices.
  if (!migration.report.pens && !migration.report.animals && !zoo.gate && !zoo.pens.length && !zoo.stands.length && zoo.cash === 2400) zoo.cash = rules.startingCash;
  zoo.ledger??=newLedger();
  const byKind=new Map();
  let refund=0;
  zoo.stands=zoo.stands.filter(stand=>{
    const existing=byKind.get(stand.kind);
    const info=concessions[stand.kind]??{cost:2000,legacy:700};
    stand.level??=1;
    stand.invested??=zoo.gate?info.cost:info.legacy;
    if(!existing){byKind.set(stand.kind,stand);return true;}
    (existing.archivedDesigns??=[]).push(stand.design??null);
    refund+=stand.invested;
    return false;
  });
  if(refund) {
    credit(zoo,refund);
    log(zoo,'Doppelte Verkaufsstellen zusammengelegt. '+refund+' Zoogeld erstattet. Alle Designs bleiben wählbar.');
  }
  zoo.gate ??= newGate();
  repairLegacyTours(zoo);
  migrateStands(zoo);
  for (const animal of zoo.animals) {
    delete animal.enteredAt;
    // The old UI exposed the trait. Never charge for previously visible information.
    animal.traitKnown ??= true;
    animal.genes = animalGenes(animal);
    animal.seniorAge ??= seniorAge(animal);
    delete animal.span;
    if (zoo.time < adulthoodTime(animal)) {
      delete animal.lengthMm;
    } else if (animal.lengthMm == null) {
      // Preserve the adult length players saw before growth was randomized.
      const [min, max] = species[animal.kind].bodyLength;
      animal.lengthMm = Math.round(10 * (min + (max-min) * animal.genes.size / 100));
    }
  }
  for (const stand of zoo.stands) delete stand.condition;
  applyHoldingLimits(zoo);
  creditRetirement(zoo,migration.report);
  return zoo.identityVersion === 1 && zoo.zooId ? zoo : ensureIdentities(zoo);
}

// Auch nach Änderungen der Artgrenzen bleiben überzählige Tiere im Lager erhalten.
export function applyHoldingLimits(zoo) {
  const groups = residentsByPen(zoo);
  for (const pen of zoo.pens) {
    pen.capacity = Math.max(pen.capacity, enclosurePlans[pen.kind].min);
    delete pen.condition;
    delete pen.storeYoung;
    // Keep established adults ahead of young animals in overfilled legacy pens.
    const group = groups.get(pen.id).sort((a,b) =>
      Number(lifeStage(zoo,a) === 'Jungtier') - Number(lifeStage(zoo,b) === 'Jungtier'));
    const limits = species[pen.kind].adultGroup;
    const counts = { m: 0, w: 0 };
    let used = 0;
    for (const animal of group) {
      const adult = lifeStage(zoo, animal) !== 'Jungtier';
      if (used >= pen.capacity || (adult && counts[animal.sex] >= limits[animal.sex][1])) {
        moveToHolding(zoo, animal.id);
      } else {
        used++;
        if (adult) counts[animal.sex]++;
      }
    }
  }
}

function restoreGame(saved, now) {
  if (saved?.version === 3) {
    // Alte Projekte verfallen. Der einmal bezahlte Laborzugang bleibt erhalten.
    const { research: legacy, breedingUpgrades, ...game } = loadNurserySlots(saved);
    const research = { unlocked: Boolean(legacy?.unlocked) };
    const hasBreeding = Boolean(saved.research || breedingUpgrades);
    if (hasBreeding && !Object.hasOwn(saved, 'keeper') && saved.pens.every(pen =>
      pen.kind && pen.capacity !== undefined && !Object.hasOwn(pen, 'clean'))) return loadDiary(loadBreedingBook({ ...game, research }));

    const { keeper, firstBirth, ...state } = game;
    return loadDiary(loadBreedingBook({
      ...state,
      cash: saved.cash + (keeper ? 450 : 0),
      research,
      pens: saved.pens.map(({ progress, target, clean, cleaned, plants, water, ...pen }) => {
        const kind = penKind(saved, pen);
        // Keep the usable capacity of pre-upgrade saves, even if it was inferred from resident count.
        const capacity = pen.capacity ?? Math.max(1, residents(saved, pen.id).length, Math.floor(pen.area / species[kind].area));
        return { ...pen, kind, capacity };
      }),
      animals: hasBreeding ? game.animals : game.animals.map(animal => ({
        ...animal, genes: geneQuality(animal), carrier: animal.carrier ?? false,
        ...(animal.sex === 'm' && animal.pen !== null && {
          nextAttempt: Math.max(saved.time, animal.born + adultAge(animal)) + MONTH / species[animal.kind].reproduction.attempts,
        }),
      })),
    }));
  }
  if (![1, 2].includes(saved?.version)) return newGame(now);
  const { kiosk, ...state } = saved;
  const occupied = new Map();
  const animals = saved.animals.map(animal => {
    if (animal.pen === null) return animal;
    if (!occupied.has(animal.kind)) occupied.set(animal.kind, animal.pen);
    if (occupied.get(animal.kind) === animal.pen) return animal;
    return { ...animal, pen: null };
  });
  const moved = animals.some((animal, index) => animal.pen !== saved.animals[index].pen);
  return restoreGame({
    ...state,
    animals,
    log: moved ? [{ message: 'Tiere aus doppelten Artgehegen warten im Übergangslager.', time: saved.time }, ...saved.log].slice(0, 20) : saved.log,
    version: 3,
    nextId: saved.nextId + Number(Boolean(kiosk)),
    stands: kiosk ? [{ id: saved.nextId, kind: 'food' }] : [],
    pens: saved.pens.map(({ kind, due, ...pen }) => ({
      ...pen,
      ...(saved.version === 1 && {
        climate: species[kind].climate,
        area: pen.area ?? enclosurePlans[kind].area,
        fence: pen.fence ?? enclosurePlans[kind].fence,
      }),
    })),
  }, now);
}

// Ein Durchlauf für alle Gehege. Nach einem Umzug oder einer Geburt neu
// gruppieren, damit weder die Anzeige noch die Zucht alte Belegungen nutzen.
export function residentsByPen(zoo) {
  const groups = new Map(zoo.pens.map(pen => [pen.id, []]));
  for (const animal of zoo.animals) groups.get(animal.pen)?.push(animal);
  return groups;
}

export function residents(zoo, id) {
  return zoo.animals.filter(animal => animal.pen === id);
}

export function enclosureInfo(zoo, pen) {
  const kind = penKind(zoo, pen);
  return { kind, capacity: pen.capacity, max: Math.max(pen.capacity, enclosurePlans[kind].max) };
}

export function hasEnclosure(zoo, kind) {
  return zoo.pens.some(pen => penKind(zoo, pen) === kind) ||
    zoo.animals.some(animal => animal.kind === kind && animal.pen !== null);
}

export function canBuildEnclosure(zoo, animal) {
  return isInHolding(animal) && Object.hasOwn(enclosurePlans, animal.kind) && !hasEnclosure(zoo, animal.kind);
}

export function enclosureUpgradePrice(zoo, pen) {
  const { kind, capacity, max } = enclosureInfo(zoo, pen);
  if (capacity >= max) return null;
  const { min, basePrice } = enclosurePlans[kind];
  return Math.round(basePrice * (rules.firstUpgradePercent + (capacity - min) * rules.upgradeStepPercent) / 100);
}

// Basis für tatsächliche Buchungen und Monatsprognose. Während der Simulation
// werden Verkäufe und Spenden pro Gast abgerechnet, nicht nach der Prognose.
function economyBase(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  // Besucher und Spenden verwenden dieselben Tierwerte. Erst die Summe runden.
  const site = attractions(zoo, housed, animalAppeal);
  const reputation = Math.round(site.total * 1e6) / 1e6;
  const occupied = site.pens.size;
  const guests = occupied ? Math.round(rules.baseGuests + rules.appealFactor * Math.sqrt(reputation)) : 0;
  const ticketPrice = occupied ? rules.baseTicket + rules.extraTicket * (occupied - 1) : 0;
  const feed = housed.reduce((total,a)=>total+species[a.kind].feed*(lifeStage(zoo,a)==='Jungtier' ? .5 : 1),0);
  const shops = Object.entries(concessions).map(([kind,info]) => {
    const stand = zoo.stands.find(s => s.kind === kind);
    return {kind, info, stand, stage:stand && offer(kind,stand.level??1)};
  });
  const staff = shops.reduce((total,shop) => total + (shop.stage?.staff ?? 0),0);
  return {site, occupied, staff, reputation, guests, ticketPrice, feed, shops, animalCount:housed.length};
}

export function stats(zoo) {
  const {site, occupied, staff, reputation, guests, ticketPrice, feed, shops, animalCount} = economyBase(zoo);
  const tickets = guests * ticketPrice;
  let goods=0;
  // Monatsprognose. Nur abgeschlossene Käufe fließen in die echte Bilanz ein.
  const sales=Object.fromEntries(shops.map(({kind,stand})=>{
    if(!stand)return [kind,{units:0,coverage:0,revenue:0,perStand:[]}];
    const menu=menuOf(stand);
    const expected=f=>menu.reduce((n,p)=>n+chanceAt(p,priceOf(stand,p),menu.length)*f(p)/100,0)/menu.length;
    const chance=expected(()=>1), demand=guests*chance;
    const groups=rules.groupSizes;
    const buyers=groups.reduce((n,size)=>n+1-(1-chance)**size,0);
    const batch=buyers ? chance*sum(groups)/buyers : 0;
    const units=Math.min(demand,MONTH*batch/(averageService(stand)+1000));
    const coverage=demand?units/demand:0;
    goods+=guests*coverage*expected(p=>p.goods);
    return [kind,{units,coverage,revenue:guests*coverage*expected(p=>priceOf(stand,p)),perStand:[{stand,units}]}];
  }));
  const costs=runningCosts(occupied,animalCount,guests,feed,staff,Math.max(0,guests-operating.threshold));
  costs.goods=goods;
  const donationsByAnimal = {};
  const expected=site.sorted.reduce((n,p)=>n+p.chance*rules.giftChance,0);
  for(const p of site.sorted) for(const a of p.animals) {
    donationsByAnimal[a.id]=p.weight ? guests*p.chance*rules.giftChance*Math.min(1,2/(expected||1))*
      a.weight/p.weight*(a.range[0]+a.range[1])/2 : 0;
  }
  const donations=Object.values(donationsByAnimal).reduce((a,b)=>a+b,0);
  const concessionRevenue = Object.values(sales).reduce((sum, item) => sum + item.revenue, 0);
  return { site, occupied, staff, costs, reputation, guests, ticketPrice, tickets, sales, donations, donationsByAnimal, feed,
    net: tickets + concessionRevenue + donations - sum(costs) };
}

export const adulthoodTime = animal => animal.born + adultAge(animal);

export function adultCount(zoo, pen, sex) {
  return residents(zoo, pen.id).filter(a => a.sex === sex && lifeStage(zoo, a) !== 'Jungtier').length;
}

export function atAdultLimit(zoo, pen, animal) {
  return lifeStage(zoo, animal) !== 'Jungtier' &&
    adultCount(zoo, pen, animal.sex) >= species[penKind(zoo, pen)].adultGroup[animal.sex][1];
}
function log(zoo, message) {
  zoo.log.unshift({ message, time: zoo.time });
  zoo.log.length = Math.min(zoo.log.length, 20);
}

function addDiaryEntry(zoo, type, message, time) {
  const month = Math.max(0, Math.floor(time / MONTH));
  (zoo.diary[month] ??= []).push({ type, message, time });
}

function loadDiary(zoo) {
  if (zoo.diary) return zoo;
  zoo.diary = {};
  const oldEvents = (zoo.pendingReturnReport?.events ?? []).filter(({ type }) => type === 'birth' || type === 'death');
  const eventKey = (type, time, name) => JSON.stringify([type, time, name]);
  const entries = new Map(oldEvents.map(event => [eventKey(event.type, event.time, event.type === 'birth' ?
    event.message.match(/^Geburt bei (.*?) · /)?.[1] : event.message), event]));
  for (const { message, time } of zoo.log) {
    const mother = message.match(/^(.*) hat \d+ Jungtiere bekommen(?: · \d+ im Übergangslager)?\.$/)?.[1];
    const type = mother ? 'birth' : message.endsWith(' ist im hohen Alter gestorben.') ? 'death' : null;
    if (!type) continue;
    const key = eventKey(type, time, mother ?? message);
    if (!entries.has(key)) entries.set(key, { type, message, time });
  }
  for (const { type, message, time } of entries.values()) addDiaryEntry(zoo, type, message, time);
  return zoo;
}

function addAnimal(zoo, kind, pen, sex, parents = null) {
  const info = species[kind];
  const id = zoo.nextId++;
  const traits = parents ? inheritTraits(...parents) : {
    genes: rollPurchaseGenes(kind, randomInt), albino: false, carrier: false, traitKnown: true,
  };
  if (traits.albino) {
    for (const parent of parents) {
      const current = zoo.animals.find(a => a.id === parent.id);
      if (current) current.traitKnown = true;
    }
  }
  const born = parents ? zoo.time : zoo.time - info.adult[sex] * DAY;
  const animal = { ...founderOrChild(zoo,parents), id, kind, pen, sex, bred: Boolean(parents), born, name: info.name + ' ' + id, ...traits,
    ...(parents && {
      parentNames: parents.map(parent => parent.name),
      ancestors: [...new Set(parents.flatMap(parent => [...pedigree(zoo, parent)]))],
    }),
  };
  animal.seniorAge = seniorAge(animal);
  if (!parents) animal.lengthMm = rollLengthMm(animal);
  zoo.animals.push(animal);
  countAnimalInBook(zoo, animal);
  return animal;
}

export function applyZooLayout(zoo, placement) {
  const before=tourGeometry(zoo);
  zoo.zooPlacement=getZooLayout({...zoo,zooPlacement:placement});
  rerouteVisitors(zoo,before,tourGeometry(zoo));
  return true;
}

// Eingelassene Gruppen behalten ihren Plan. Für den neuen Weg hinter dem
// bisherigen Ausgang bekommen sie Gehzeit, ohne weitere Käufe oder Spenden.
function extendWalk(zoo, item, type) {
  for (const group of zoo.gate.groups) {
    if (!group.route || group.until <= zoo.time) continue;
    if(group.pace) {
      group.until+=Math.round(stepLength(item)*group.pace);
      continue;
    }
    const duration = Math.round(rules.visitSeconds[type] * 1000 * (.85 + (group.id * 73 % 31) / 100));
    (group.extensions ??= []).push({id:item.id, duration});
    group.until += duration;
  }
}

function openEnclosure(zoo, config) {
  const pen = { ...config, id: zoo.nextId++, globalId: globalId('pen') };
  zoo.pens.push(pen);
  extendWalk(zoo, pen, 'enclosure');
  log(zoo, penName(zoo, pen) + ' eröffnet.');
  return pen;
}

export function buildEnclosure(zoo, animalId) {
  const animal = zoo.animals.find(item => item.id === animalId);
  if (!canBuildEnclosure(zoo, animal)) return null;
  const pen = buildHabitat(zoo, animal.kind);
  if (pen) assign(zoo, animalId, pen.id);
  return pen;
}

export function buildHabitat(zoo, kind) {
  if (!Object.hasOwn(enclosurePlans, kind) || hasEnclosure(zoo, kind)) return null;
  const { min: capacity, area, fence, basePrice: price } = enclosurePlans[kind];
  if (zoo.cash < price) return null;
  spend(zoo,price);
  const pen = openEnclosure(zoo, { kind, capacity, area, fence, climate: species[kind].climate });
  return pen;
}

export function upgradeEnclosure(zoo, penId) {
  const pen = zoo.pens.find(item => item.id === penId);
  if (!pen) return false;
  const price = enclosureUpgradePrice(zoo, pen);
  if (price === null || zoo.cash < price) return false;
  const { kind } = enclosureInfo(zoo, pen);
  spend(zoo,price);
  pen.kind = kind;
  pen.capacity += 1;
  log(zoo, penName(zoo, pen) + ' bietet jetzt Platz für ' + pen.capacity + ' Tiere.');
  return true;
}

export function demolish(zoo, id) {
  const index = zoo.pens.findIndex(pen => pen.id === id);
  if (index === -1 || residents(zoo, id).length > 0) return false;
  const before=tourGeometry(zoo);
  const [pen] = zoo.pens.splice(index, 1);
  rerouteVisitors(zoo,before,tourGeometry(zoo),id);
  for (const group of zoo.gate.groups) {
    const i=group.extensions?.findIndex(part=>part.id===id);
    if (i>=0) group.until-=group.extensions.splice(i,1)[0].duration;
  }
  for(const a of zoo.animals) if(a.pendingRelease?.pen===id) delete a.pendingRelease;
  log(zoo, penName(zoo, pen) + ' wurde abgerissen.');
  return true;
}


function purchaseDay(now) {
  return new Date(now).setHours(0, 0, 0, 0);
}

export function nextPurchaseReset(now = Date.now()) {
  return new Date(now).setHours(24, 0, 0, 0);
}

export function remainingPurchases(zoo, kind, now = Date.now()) {
  const purchases = zoo.shopPurchases;
  const count = purchases?.day === purchaseDay(now) ? (purchases.bySpecies[kind] ?? 0) : 0;
  return Math.max(0, dailyPurchaseLimit - count);
}

export function buy(zoo, kind, sex, now = Date.now()) {
  const info = species[kind];
  if (!Object.hasOwn(species, kind) || !['w', 'm'].includes(sex) || zoo.tokens < info.price) return false;
  const remaining = remainingPurchases(zoo, kind, now);
  if (!remaining) return false;
  const day = purchaseDay(now);
  if (zoo.shopPurchases?.day !== day) zoo.shopPurchases = { day, bySpecies: {} };
  zoo.tokens -= info.price;
  const animal = addAnimal(zoo, kind, null, sex);
  zoo.shopPurchases.bySpecies[kind] = dailyPurchaseLimit - remaining + 1;
  log(zoo, animal.name + ' wartet im Übergangslager.');
  return true;
}

export function canAssign(zoo, animal, pen) {
  if (!pen || !isInHolding(animal)) return false;
  if (penKind(zoo, pen) !== animal.kind) return false;
  const animals = residents(zoo, pen.id);
  const housedElsewhere = zoo.animals.some(item => item.kind === animal.kind && item.pen !== null && item.pen !== pen.id);
  return !housedElsewhere && animals.length < pen.capacity && !atAdultLimit(zoo, pen, animal) &&
    (!animals.length || animals[0].kind === animal.kind);
}

// Prüfe die ganze Auswahl vor dem ersten Umzug. Jungtiere brauchen nur Platz.
// Ein Index pro Auswahlvorgang, auch bei vielen Tieren im Übergangslager.
export function moveCheck(zoo, pen) {
  const members = residents(zoo,pen.id);
  const byId = new Map(zoo.animals.map(a=>[a.id,a]));
  const group = species[pen.kind].adultGroup;
  const males = group.m[1] - adultCount(zoo,pen,'m');
  const females = group.w[1] - adultCount(zoo,pen,'w');
  const conflict = members.some(a=>a.kind!==pen.kind) ||
    zoo.animals.some(a=>a.kind===pen.kind && a.pen!==null && a.pen!==pen.id);
  return ids => {
    if (conflict || new Set(ids).size !== ids.length) return 'Bitte neu auswählen.';
    if (members.length + ids.length > pen.capacity) return 'Alle freien Plätze ausgewählt.';
    const remaining = {m:males, w:females};
    for (const id of ids) {
      const a = byId.get(id);
      if (!isInHolding(a) || a.kind !== pen.kind) return 'Tier nicht mehr verfügbar.';
      if (lifeStage(zoo,a) !== 'Jungtier' && --remaining[a.sex] < 0)
        return (a.sex === 'm' ? 'Männchen' : 'Weibchen') + ' · Grenze erreicht.';
    }
    return '';
  };
}

export function assignGroup(zoo, ids, penId) {
  const pen = zoo.pens.find(p => p.id === penId);
  if (!pen || !ids.length || moveCheck(zoo,pen)(ids)) return false;
  for (const id of ids) assign(zoo, id, penId);
  return true;
}

export function assign(zoo, id, penId) {
  const animal = zoo.animals.find(item => item.id === id);
  const pen = zoo.pens.find(item => item.id === penId);
  if (!canAssign(zoo, animal, pen)) return false;
  delete animal.pendingRelease;
  animal.pen = pen.id;
  delete animal.nurseryGraduate;
  if (animal.sex === 'm') animal.nextAttempt = Math.max(zoo.time, animal.born + adultAge(animal)) + MONTH / species[animal.kind].reproduction.attempts;
  log(zoo, animal.name + ' ist ins Gehege eingezogen.');
  return true;
}

export const isInHolding = animal => animal?.pen === null && !animal.nursery;

export function nurserySlots(zoo) {
  const slots = Array(zoo.nurseryPlaces).fill(null);
  const unassigned = [];
  for (const animal of zoo.animals) {
    if (!animal.nursery) continue;
    if (slots[animal.nurserySlot] === null) slots[animal.nurserySlot] = animal;
    else unassigned.push(animal);
  }
  // Keep the positions of animals already assigned a slot in a previous session.
  return slots.map(animal => animal ?? unassigned.shift() ?? null);
}

export function expandNursery(zoo,expected=zoo.nurseryPlaces) {
  const price=nurseryPrices[zoo.nurseryPlaces];
  if(expected!==zoo.nurseryPlaces || price===undefined || zoo.cash<price) return false;
  spend(zoo,price);
  zoo.nurseryPlaces++;
  log(zoo,'Aufzuchtstation · Platz '+zoo.nurseryPlaces+' freigeschaltet.');
  return true;
}

function loadNurserySlots(zoo) {
  const active=zoo.animals.filter(a=>a.nursery);
  const places=Math.max(zoo.nurseryPlaces??5,active.length,...active.map(a=>(a.nurserySlot??-1)+1));
  zoo={...zoo,nurseryPlaces:places};
  const changes = new Map();
  nurserySlots(zoo).forEach((animal, slot) => {
    if (animal && animal.nurserySlot !== slot) changes.set(animal.id, slot);
  });
  if (!changes.size) return zoo;
  return { ...zoo, animals: zoo.animals.map(animal => changes.has(animal.id)
    ? { ...animal, nurserySlot: changes.get(animal.id) } : animal) };
}

function availableNurserySlot(zoo, animal, slot) {
  if (!animal || animal.nursery || lifeStage(zoo, animal) !== 'Jungtier') return -1;
  const slots = nurserySlots(zoo);
  if (slot === undefined) return slots.indexOf(null);
  return Number.isInteger(slot) && slots[slot] === null ? slot : -1;
}

export function canRaise(zoo, animal, slot) {
  return availableNurserySlot(zoo, animal, slot) !== -1;
}

export function moveToNursery(zoo, id, slot) {
  const animal = zoo.animals.find(item => item.id === id);
  const targetSlot = availableNurserySlot(zoo, animal, slot);
  if (targetSlot === -1) return false;
  delete animal.pendingRelease;
  animal.pen = null;
  animal.nursery = true;
  animal.nurserySlot = targetSlot;
  delete animal.nextAttempt;
  log(zoo, animal.name + ' ist in die Aufzuchtstation eingezogen.');
  return true;
}

export function moveToHolding(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || isInHolding(animal)) return false;
  delete animal.pendingRelease;
  animal.pen = null;
  delete animal.nursery;
  delete animal.nurserySlot;
  delete animal.nextAttempt;
  log(zoo, animal.name + ' wurde ins Übergangslager gebracht.');
  return true;
}

export function releaseTokens(kind, stage) {
  return Math.floor(species[kind].adultReward * releaseByStage[stage].percent / 100);
}

export const releaseCost=(kind,stage)=>adultReleasePrices[kind]*releaseByStage[stage].factor;

export function releaseReward(zoo, animal) {
  const stage = lifeStage(zoo, animal);
  const cost = releaseCost(animal.kind,stage);
  // Otherwise purchased animals could be cycled through release for profit and reputation.
  if (!animal.bred) return { cost, tokens: 0 };
  return {
    cost,
    tokens: releaseTokens(animal.kind, stage),
  };
}

export function release(zoo, id, required=false) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal) return false;
  const { cost, tokens } = releaseReward(zoo, animal);
  if (zoo.cash < cost) return false;
  const records = animalBookEntry(zoo, animal);
  departing(zoo,animal,'released');
  records.released++;
  const stage = lifeStage(zoo, animal);
  const stages = records.releasedByStage ??= {};
  stages[stage] = (stages[stage] ?? 0) + 1;
  updateRecords(zoo, animal, records);
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  spend(zoo,cost);
  zoo.tokens += tokens;
  log(zoo, animal.name + ' wurde ausgewildert.');
  if(stage!=='Jungtier') refill(zoo,animal,required);
  return true;
}

export function returnAnimal(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || animal.bred) return false;
  departing(zoo,animal,'returned');
  updateRecords(zoo, animal, animalBookEntry(zoo, animal));
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.tokens += species[animal.kind].price;
  log(zoo, animal.name + ' wurde am Tiermarkt zurückgegeben.');
  return true;
}

function spend(zoo,amount) {
  zoo.cash-=amount;
  zoo.ledger.expenses+=amount;
  zoo.ledger.net-=amount;
}

export function credit(zoo,amount) {
  book(zoo,amount,0,0);
  zoo.ledger.support+=amount;
  zoo.ledger.net+=amount;
}

// Alte Ausgaben einmalig gutschreiben, bevor die neuen Laufwege berechnet werden.
export function migrateStands(zoo) {
  const changed=zoo.stands.some(s=>s.kind==='merch'||s.level>levels.length);
  const old=changed&&tourGeometry(zoo);
  let refund=0;
  zoo.stands=zoo.stands.filter(s=>{
    if(s.kind==='merch'){
      refund+=(s.invested??2000)+5*(s.queue?.length??0);
      return false;
    }
    const info=concessions[s.kind];
    if(s.level>levels.length){
      // V215 hat für die ersten drei Stufen 1 + 2 + 4 Grundpreise berechnet.
      const cap=7*info.cost;
      refund+=Math.max(0,(s.invested??cap)-cap);
      s.invested=Math.min(cap,s.invested??cap);
      s.level=levels.length;
    }
    for(const p of info.products) {
      if(s.prices?.[p.id]>maxPrice(p))delete s.prices[p.id];
    }
    if(s.lines?.[1]){
      s.lines={0:[...s.lines[0]??[],...s.lines[1]].sort((a,b)=>a-b)};
    }
    if(s.sold && s.revenue==null){
      const p=legacyItem(s.kind);
      s.revenue=s.sold*p.price;
      s.goods=s.sold*p.goods;
      s.units={[p.id]:s.sold};
    }
    return true;
  });
  if(refund){
    credit(zoo,refund);
    log(zoo,'Standumbau abgeschlossen. '+refund+' Zoogeld erstattet.');
  }
  if(changed){
    zoo.zooPlacement=getZooLayout(zoo);
    rerouteVisitors(zoo,old,tourGeometry(zoo));
  }
  return refund;
}

export function configureStand(zoo,id,setting,product,value) {
  const s=zoo.stands.find(b=>b.id===id);
  if(!s || !Number.isFinite(value))return false;
  if(setting==='price'?!Number.isSafeInteger(value*10):!Number.isSafeInteger(value))return false;
  const stage=offer(s.kind,s.level);
  if(setting==='places'||setting==='register'){
    const start=setting==='places'?1:0, current=s[setting]??start;
    const cost=standExtras[setting][current-start];
    if(product || value!==current+1 || value>stage[setting] || !cost || zoo.cash<cost)return false;
    spend(zoo,cost);
    s[setting]=value;
    return true;
  }
  const p=concessions[s.kind].products.find(p=>p.id===product);
  if(!p)return false;
  if(setting==='price'){
    if(value<p.goods || value>maxPrice(p) || value===priceOf(s,p))return false;
    (s.prices??={})[product]=value;
    return true;
  }
  if(setting!=='menu'||![0,1].includes(value))return false;
  const active=menuOf(s).map(x=>x.id);
  if(active.includes(product)===Boolean(value))return false;
  const menu=value ? [...(stage.slots===1?[]:active),product] : active.filter(x=>x!==product);
  if(!menu.length || menu.length>stage.slots)return false;
  s.menu=menu;
  return true;
}

export function buildStand(zoo,kind) {
  const stage=offer(kind,1);
  if(!stage || zoo.cash<stage.cost || zoo.stands.some(s=>s.kind===kind)) return false;
  spend(zoo,stage.cost);
  zoo.stands.push({globalId:globalId('shop'),id:zoo.nextId++,kind,level:1,lines:{},invested:stage.cost});
  extendWalk(zoo, zoo.stands.at(-1), 'stand');
  log(zoo,stage.name+' eröffnet.');
  return true;
}

export function upgradeStand(zoo,id) {
  const stand=zoo.stands.find(s=>s.id===id);
  if(!stand) return false;
  const stage=offer(stand.kind,stand.level+1);
  if(!stage || zoo.cash<stage.cost || economyBase(zoo).reputation<stage.reputation) return false;
  spend(zoo,stage.cost);
  stand.invested+=stage.cost;
  const previous=tourGeometry(zoo);
  stand.level++;
  rerouteVisitors(zoo,previous,tourGeometry(zoo));
  log(zoo,stage.name+' eröffnet.');
  return true;
}

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const adultAge = animal => species[animal.kind].adult[animal.sex] * DAY;
export function analyzeAnimal(zoo, id) {
  const animal = zoo.animals.find(a => a.id === id);
  if (!animal || !zoo.research.unlocked || traitStatus(animal) !== 'unknown') return false;
  const price = genetics[animal.kind].analysis;
  if (zoo.cash < price) return false;
  spend(zoo, price);
  animal.traitKnown = true;
  return true;
}

export function animalBodyLength(zoo, animal) {
  return zoo.time < adulthoodTime(animal) || animal.lengthMm == null ? null : animal.lengthMm / 10;
}

const emptyRecords = () => ({ total: 0, born: 0, died: 0, released: 0, releasedByStage: {}, length: 0, age: 0, genes: 0 });
const bookGroup = animal => animal.albino ? 'albino' : 'normal';

function animalBookEntry(zoo, animal) {
  const kind = zoo.breedingBook[animal.kind] ??= {};
  return kind[bookGroup(animal)] ??= emptyRecords();
}

function countAnimalInBook(zoo, animal) {
  const entry = animalBookEntry(zoo, animal);
  entry.total++;
  entry.born += Number(Boolean(animal.bred));
}

function updateRecords(zoo, animal, entry) {
  const length = animalBodyLength(zoo, animal);
  if (length != null) entry.length = Math.max(entry.length, length);
  entry.age = Math.max(entry.age, zoo.time - animal.born);
  entry.genes = Math.max(entry.genes, geneQuality(animal));
}

function loadBreedingBook(saved) {
  if (saved.breedingBook) return saved;
  const zoo = { ...saved, breedingBook: {} };
  // A legacy save has no complete history of animals that already left.
  for (const animal of zoo.animals) countAnimalInBook(zoo, animal);
  return zoo;
}

export function breedingBookPage(zoo, kind) {
  const saved = zoo.breedingBook[kind];
  const groups = Object.fromEntries(['normal', 'albino'].map(key => [key, { ...emptyRecords(), ...saved?.[key] }]));
  for (const animal of zoo.animals) {
    if (animal.kind === kind) updateRecords(zoo, animal, groups[bookGroup(animal)]);
  }
  const totals = Object.fromEntries(['total', 'born', 'died', 'released'].map(key =>
    [key, groups.normal[key] + groups.albino[key]]));
  totals.releasedByStage = Object.fromEntries(Object.keys(releaseByStage).map(stage =>
    [stage, (groups.normal.releasedByStage[stage] ?? 0) + (groups.albino.releasedByStage[stage] ?? 0)]));
  return { totals, ...groups };
}


export function lifeStage(zoo, animal) {
  const age = zoo.time - animal.born;
  return age < adultAge(animal) ? 'Jungtier' : age >= seniorAge(animal) * DAY ? 'Senior' : 'Erwachsen';
}

export function closeFamily(a, b) {
  // Transferred animals may receive different local handles.
  if (a.globalId && b.globalId && (a.parentIds?.includes(b.globalId) ||
      b.parentIds?.includes(a.globalId) || a.parentIds?.some(id => b.parentIds?.includes(id)))) return true;
  const parents = a.parents ?? [];
  const otherParents = b.parents ?? [];
  return parents.includes(b.id) || otherParents.includes(a.id) || parents.some(id => otherParents.includes(id));
}

export function breedingPartners(zoo, animal) {
  if (animal.pen === null || lifeStage(zoo, animal) !== 'Erwachsen') return { familyOnly: false, partners: [] };
  const candidates = residents(zoo, animal.pen).filter(other => other.kind === animal.kind &&
    other.sex !== animal.sex && lifeStage(zoo, other) === 'Erwachsen');
  const partners = candidates.filter(other => !closeFamily(animal, other));
  return { familyOnly: candidates.length > 0 && !partners.length, partners };
}

export const readyToConceive = (zoo, animal) => !animal.pregnancy && Math.max(animal.recoveryUntil ?? 0, animal.retryAt ?? 0) <= zoo.time;

export function unlockResearch(zoo) {
  if (zoo.research.unlocked || zoo.cash < researchStationCost) return false;
  spend(zoo,researchStationCost);
  zoo.research.unlocked = true;
  return true;
}

export function setBreedingAutomation(pen, setting) {
  if (!pen || !['breedingPaused', 'storeMatured', 'refillBreeders'].includes(setting)) return false;
  pen[setting] = !pen[setting];
  return true;
}

export function breeding(zoo, pen) {
  const animals = residents(zoo, pen.id);
  const kind = penKind(zoo, pen);
  if (!animals.length) return { rate: 0, message: 'Setze Tiere ins Gehege.' };
  if (pen.breedingPaused) return { rate: 0, message: 'Zucht pausiert.' };
  const males = animals.filter(animal => animal.sex === 'm' && lifeStage(zoo, animal) === 'Erwachsen');
  const pairs = males.map(male => breedingPartners(zoo, male));
  if (!pairs.some(pair => pair.partners.length)) {
    return { rate: 0, message: pairs.some(pair => pair.familyOnly) ? 'Kein Zuchtpaar · Nur enge Familie im Gehege.' :
      'Für Nachwuchs brauchst du ein erwachsenes Weibchen und Männchen.' };
  }
  if (!pairs.some(pair => pair.partners.some(female => readyToConceive(zoo, female)))) {
    return { rate: 0, message: 'Aktuell ist kein Weibchen zuchtbereit.' };
  }
  return { rate: species[kind].reproduction.base / 100, message: 'Zuchtversuche laufen automatisch.' };
}

function pedigree(zoo, animal) {
  const ancestors = new Set([animal.id]);
  const known = zoo.animals.find(item => item.id === animal.id);
  const pending = known && known !== animal ? [known, animal] : [animal];
  while (pending.length) {
    const current = pending.pop();
    for (const id of [...(current.parents ?? []), ...(current.ancestors ?? [])]) {
      if (ancestors.has(id)) continue;
      ancestors.add(id);
      const ancestor = zoo.animals.find(item => item.id === id);
      if (ancestor) pending.push(ancestor);
    }
  }
  return ancestors;
}

function successor(zoo,animal,pen) {
  // Check capacity and sex limits as they will be after this animal leaves.
  const after={...zoo,animals:zoo.animals.filter(a=>a.id!==animal.id)};
  const relatives=new Set(residents(after,pen.id).flatMap(a=>[...pedigree(zoo,a)]));
  return after.animals.filter(a=>a.kind===animal.kind && a.sex===animal.sex && isInHolding(a) &&
    !a.pendingRelease && lifeStage(zoo,a)==='Erwachsen' && canAssign(after,a,pen) &&
    ![...pedigree(zoo,a)].some(id=>relatives.has(id)))
    .sort((a,b)=>geneQuality(b)-geneQuality(a))[0];
}

function refill(zoo,animal,required=false) {
  const pen=zoo.pens.find(p=>p.id===animal.pen);
  if(!pen || !(required || pen.refillBreeders)) return;
  const next=successor(zoo,animal,pen);
  if(next) assign(zoo,next.id,pen.id);
}

export const releaseDefaults=Object.freeze({
  newborn:false, normal:50, albino:50, keepAlbinos:true, seniors:false, requireSuccessor:true,
});
export const reserveOf=zoo=>zoo.releaseReserve??1000;
export function shouldReleaseBaby(animal,settings) {
  if(!settings.newborn || (animal.albino && settings.keepAlbinos)) return false;
  return geneQuality(animal)<(animal.albino?settings.albino:settings.normal);
}

export function configureRelease(zoo,id,settings,reserve) {
  const pen=zoo.pens.find(p=>p.id===id);
  if(!pen || !Number.isSafeInteger(reserve) || reserve<0 ||
    !['normal','albino'].every(k=>Number.isInteger(settings[k]) && settings[k]>=0 && settings[k]<=100) ||
    !['newborn','seniors','keepAlbinos','requireSuccessor'].every(k=>typeof settings[k]==='boolean')) return false;
  pen.autoRelease={...settings};
  zoo.releaseReserve=reserve;
  for(const a of zoo.animals) {
    if(a.pendingRelease?.pen!==id) continue;
    if(a.pendingRelease.stage==='Jungtier' ? !shouldReleaseBaby(a,settings) : !settings.seniors) delete a.pendingRelease;
  }
  return true;
}

export function pendingReleases(zoo) {
  return zoo.animals.filter(a=>a.pendingRelease);
}

export function cancelRelease(zoo,id) {
  const animal=zoo.animals.find(a=>a.id===id);
  if(!animal?.pendingRelease) return false;
  delete animal.pendingRelease;
  return true;
}

function settleRelease(zoo,a,report) {
  const {pen:id,stage}=a.pendingRelease;
  const pen=zoo.pens.find(p=>p.id===id);
  const settings=pen?.autoRelease;
  const baby=stage==='Jungtier';
  if(!settings || pen.kind!==a.kind || lifeStage(zoo,a)!==stage ||
      (baby ? !a.bred || !isInHolding(a) || !shouldReleaseBaby(a,settings) :
        stage!=='Senior' || !settings.seniors || a.pen!==id)) {
    delete a.pendingRelease;
    return false;
  }
  if(!baby && a.pregnancy) {
    a.pendingRelease.reason='Trächtigkeit läuft noch';
    return false;
  }
  const required=!baby && settings.requireSuccessor;
  if(required && !successor(zoo,a,pen)) {
    a.pendingRelease.reason='Kein passender Nachfolger';
    return false;
  }
  const {cost}=releaseReward(zoo,a);
  if(zoo.cash-cost<reserveOf(zoo)){
    a.pendingRelease.reason='Guthaben reicht nach Reserve nicht';
    return false;
  }
  if(!release(zoo,a.id,required)) return false;
  if(report) report.expenses+=cost;
  addDiaryEntry(zoo,'release',a.name+' · automatisch ausgewildert · '+cost+' Zoogeld',zoo.time);
  return true;
}

export function retryRelease(zoo,id) {
  const animal=zoo.animals.find(a=>a.id===id);
  return Boolean(animal?.pendingRelease && settleRelease(zoo,animal));
}

function checkSeniors(zoo,delta,report) {
  if(!delta || !zoo.pens.some(p=>p.autoRelease?.seniors)) return;
  for(const a of [...zoo.animals]) {
    if(a.pen===null || a.pendingRelease) continue;
    const seniorAt=a.born+seniorAge(a)*DAY;
    if(seniorAt<=zoo.time-delta || seniorAt>zoo.time) continue;
    const pen=zoo.pens.find(p=>p.id===a.pen);
    if(!pen?.autoRelease?.seniors) continue;
    a.pendingRelease={pen:a.pen,stage:'Senior'};
    settleRelease(zoo,a,report);
  }
}

function deliver(zoo, mother, report) {
  const { due, father } = mother.pregnancy;
  if (due > zoo.time) return;
  const pen = zoo.pens.find(item => item.id === mother.pen);
  const { reproduction } = species[mother.kind];
  const count = randomInt(...(mother.pregnancy.litter??reproduction.litter));
  let free = pen ? Math.max(0, pen.capacity - residents(zoo, pen.id).length) : 0;
  let stored = 0, released=0;
  for (let n = 0; n < count; n++) {
    const baby = addAnimal(zoo, mother.kind, null, Math.random() < 0.5 ? 'w' : 'm', [mother, father]);
    baby.born=due;
    if(pen?.autoRelease && shouldReleaseBaby(baby,pen.autoRelease)) {
      baby.pendingRelease={pen:pen.id,stage:'Jungtier'};
      if(settleRelease(zoo,baby,report)) released++;
      else stored++;
    } else if(free>0) {
      baby.pen=pen.id;
      free--;
    } else stored++;
  }
  delete mother.pregnancy;
  mother.recoveryUntil = due + reproduction.birthInterval - reproduction.gestation;
  const placement = (stored ? ' · ' + stored + ' im Übergangslager' : '') + (released?' · '+released+' ausgewildert':'');
  log(zoo, mother.name + ' · ' + count + (count === 1 ? ' Jungtier' : ' Jungtiere') + placement + '.');
  addDiaryEntry(zoo, 'birth', mother.name + ' · ' + count + (count === 1 ? ' Jungtier' : ' Jungtiere') + placement, due);
}

function advanceBreeding(zoo, pen, group) {
  const kind = penKind(zoo, pen);
  const { reproduction } = species[kind];
  const interval = MONTH / reproduction.attempts;
  const males = group.filter(a => a.sex === 'm' && lifeStage(zoo, a) === 'Erwachsen');
  const due = [];
  for (const male of males) {
    male.nextAttempt ??= zoo.time + interval;
    if (male.nextAttempt > zoo.time) continue;
    male.nextAttempt += (Math.floor((zoo.time - male.nextAttempt) / interval) + 1) * interval;
    due.push(male);
  }
  if (!due.length) return;
  const { rate } = breeding(zoo, pen);
  if (!rate) return;
  // Erst möglichst viele verschiedene, nicht verwandte Paare bilden. Bleiben
  // Versuche übrig, dürfen noch nicht trächtige Weibchen erneut gewählt werden.
  const tickets = due.flatMap(male => Array.from({length: attemptCount(male)}, () => male));
  const options = new Map(due.map(male => [male,
    breedingPartners(zoo,male).partners.filter(female => readyToConceive(zoo,female))]));
  const pairs = new Map();
  function pair(male, seen) {
    const choices = [...options.get(male)];
    while (choices.length) {
      const [female] = choices.splice(randomInt(0, choices.length-1), 1);
      if (seen.has(female)) continue;
      seen.add(female);
      if (!pairs.has(female) || pair(pairs.get(female), seen)) {
        pairs.set(female, male);
        return true;
      }
    }
    return false;
  }
  const retries = [];
  while (tickets.length) {
    const [male] = tickets.splice(randomInt(0, tickets.length-1), 1);
    if (!pair(male, new Set())) retries.push(male);
  }
  for (const [mother,male] of pairs) tryPair(mother,male);
  for (const male of retries) {
    const available = options.get(male).filter(a => !a.pregnancy);
    if (available.length) tryPair(available[randomInt(0, available.length-1)],male);
  }

  function tryPair(mother,male) {
    mother.retryAt = zoo.time + interval;
    if (Math.random() >= pregnancyRate(rate, mother)) return;
    const { id, name, albino, carrier } = male;
    const genes = { ...animalGenes(male) };
    mother.pregnancy = { litter:[...reproduction.litter], due: zoo.time + reproduction.gestation, father: { id, globalId: male.globalId, generation: male.generation, name, genes, albino, carrier, ancestors: [...pedigree(zoo, male)] } };
    log(zoo, mother.name + ' ist trächtig.');
  }
}

// Monthly rates in hundredths of a cent. Carry integer rate × milliseconds
// through saves so a different tick frequency never loses small amounts.
const scale = 10000;
const unit = MONTH * scale;
function book(zoo, amount, monthlyRate, elapsed) {
  const prior = zoo.carry ?? Math.round((zoo.earned ?? 0) * unit);
  const instant = Math.round(amount * scale);
  const fraction = prior + (instant % scale) * MONTH + Math.round(monthlyRate * scale) * elapsed;
  const whole = Math.floor(fraction / unit);
  const balance = zoo.cash - (zoo.outstanding??0) + Math.trunc(instant / scale) + whole;
  zoo.cash = Math.max(0, balance);
  zoo.carry = fraction - whole * unit;
  zoo.outstanding=Math.max(0,-balance);
  delete zoo.earned;
}

export function cashBalance(zoo) {
  return zoo.cash - (zoo.outstanding??0) + (zoo.carry === undefined ? zoo.earned ?? 0 : zoo.carry / unit);
}

function newGate() {
  return { entered: 0, tickets: 0, progress: 0, sequence: 0, groups: [] };
}

export function visitorCounts(zoo) {
  const { entered, tickets, groups } = zoo.gate;
  return { entered, tickets, present: groups.reduce((sum,g) => sum + g.size, 0) };
}

// Integrate demand in guest-milliseconds. One paid group is one persisted
// visual group, independent of screen, frame rate or whether the app is open.
function admit(zoo, economy, delta, offline) {
  const gate = zoo.gate;
  const end = zoo.time + delta;
  const monthEnd = end % MONTH === 0;
  const { guests, ticketPrice } = economy;

  let count = 0;
  if (!guests) gate.progress = 0;
  gate.progress += guests * delta;
  while (guests && gate.progress >= MONTH) {
    const planned = rules.groupSizes[gate.sequence % rules.groupSizes.length];
    const available = Math.floor(gate.progress / MONTH);
    if (!monthEnd && available < planned) break;
    const size = Math.min(planned,available);
    gate.progress -= size * MONTH;
    const start = end - Math.floor(gate.progress / guests);
    const id = ++gate.sequence;
    const group=offline ? newBatchGroup(id,size,start) : {id,size,start};
    planTour(group,economy.site);
    gate.groups.push(group);
    count += size;
  }
  const {ledger,donations}=offline ? offlineVisits(zoo,economy.site,end) :
    {ledger:trade(zoo,economy.site,end),donations:visitPens(zoo,economy.site,end)};
  if(!offline) gate.groups = gate.groups.filter(g => g.until > end);
  const extra=Math.max(0,count-Math.max(0,operating.threshold-gate.entered));
  // Zählt Eintritte einmal beim Einlass, auch über Monatswechsel hinweg.
  // Ältere Spielstände kennen nur den laufenden und den letzten Monat.
  gate.totalEntered = (gate.totalEntered ?? gate.entered + (gate.lastMonth?.entered ?? 0)) + count;
  gate.entered += count;
  const paid = count * ticketPrice;
  gate.tickets += paid;
  if (monthEnd) {
    gate.lastMonth = { entered: gate.entered, tickets: gate.tickets };
    gate.previousRecords=gate.records;
    gate.records={};
    gate.animals={};
    gate.entered = gate.tickets = gate.progress = 0;
  }
  return { paid, count, donations, ledger, extra, monthEnd };
}

// Reihenfolge pro Schritt: Einnahmen und Kosten für den bisherigen Bestand,
// dann Alterung, Abgänge, Geburten und neue Zuchtversuche. Die Cloud-Vorschau
// endet vor den Zufallsentscheidungen, die der Server verbindlich trifft.
function simulate(zoo, delta, report, preview=false, offline=null) {
  const hadAnimals = zoo.animals.length > 0;
  const share = delta / MONTH;
  if (share) {
    const economy = offline ? (offline.economy ??= economyBase(zoo)) : economyBase(zoo);
    if(offline && !economy.site.batch) prepareBatch(economy.site);
    const { paid, count, donations, ledger, extra, monthEnd }=admit(zoo,economy,delta,offline);
    const fixed=runningCosts(economy.occupied,economy.animalCount,0,economy.feed,economy.staff,0);
    const variable=runningCosts(economy.occupied,0,count,0,0,extra);
    variable.personnel=extra*operating.extra*economy.occupied;
    if(economy.occupied)for(const {stand,stage} of economy.shops)if(stand)
      stand.staffPaid=(stand.staffPaid??0)+stage.staff*share;
    ledger.tickets=paid;
    ledger.donations=donations;
    for(const k of Object.keys(fixed)) ledger.costs[k]=fixed[k]*share+variable[k];
    const instant=paid+donations+sum(ledger.sales)-ledger.costs.goods-sum(variable);
    book(zoo,instant,-sum(fixed),delta);
    ledger.net=instant-sum(fixed)*share;
    mergeLedger(zoo.ledger,ledger);
    if(report){
      report.entries+=count;
      mergeLedger(report,ledger);
    }
    if(monthEnd){
      zoo.lastLedger=zoo.ledger;
      zoo.ledger=newLedger();
      for(const s of zoo.stands){
        s.sold=s.requests=s.lost=s.declined=s.staffPaid=s.goods=s.revenue=0;
        s.units={};
      }
    }
  }
  zoo.time += delta;
  if(preview){
    for(const a of zoo.animals)if(isInHolding(a))a.born+=delta;
    return;
  }
  const countBefore = zoo.animals.length, nextIdBefore = zoo.nextId;
  const deceased = [];
  const matureTransfers = [];
  zoo.animals = zoo.animals.filter(animal => {
    if (animal.nursery && zoo.time >= adulthoodTime(animal)) {
      animal.born += Math.min(delta, zoo.time - adulthoodTime(animal));
      delete animal.nursery;
      delete animal.nurserySlot;
      animal.nurseryGraduate = true;
      log(zoo, animal.name + ' ist ausgewachsen und zurück im Übergangslager.');
    } else if (isInHolding(animal)) {
      animal.born += delta;
    }
    if (animal.lengthMm == null && zoo.time >= adulthoodTime(animal)) {
      animal.lengthMm = rollLengthMm(animal);
      if (offline) offline.economy=null;
    }
    const age = (zoo.time - animal.born) / DAY;
    const risk = isInHolding(animal) ? 0 : deathRisk(animal, age - delta / DAY, age);
    if (!risk || Math.random() >= risk) {
      const adultAt = adulthoodTime(animal);
      if (animal.pen !== null && zoo.time - delta < adultAt && zoo.time >= adultAt) {
        matureTransfers.push(animal);
      }
      return true;
    }
    departing(zoo,animal,'died');
    if (animal.pen !== null) deceased.push(animal);
    const records = animalBookEntry(zoo, animal);
    records.died = (records.died ?? 0) + 1;
    updateRecords(zoo, animal, records);
    const message = animal.name + ' · im hohen Alter gestorben';
    log(zoo, message);
    addDiaryEntry(zoo, 'death', message, zoo.time);
    return false;
  });
  for (const animal of matureTransfers) {
    const pen = zoo.pens.find(p => p.id === animal.pen);
    if (!pen) continue;
    const limit = species[animal.kind].adultGroup[animal.sex][1];
    if (pen.storeMatured || adultCount(zoo, pen, animal.sex) > limit) {
      animal.born += zoo.time - adulthoodTime(animal);
      moveToHolding(zoo, animal.id);
    }
  }
  for (const animal of deceased) refill(zoo, animal);
  if (hadAnimals && !zoo.animals.length) {
    const starter=Object.keys(species).sort((a,b)=>species[a].price-species[b].price)[0];
    const support = Math.max(0, species[starter].price * 2 - zoo.tokens);
    const construction = Math.max(0, enclosurePlans[starter].basePrice - zoo.cash + (zoo.outstanding??0));
    zoo.tokens += support;
    credit(zoo,construction);
    if(report) report.support+=construction;
    if (support || construction) log(zoo, 'Dein Zoo hat Starthilfe für eine neue Zuchtgruppe erhalten.');
  }
  for (const animal of [...zoo.animals]) {
    if (animal.pregnancy) deliver(zoo, animal, report);
  }
  checkSeniors(zoo,delta,report);
  // Bei Geburt, Tod, Umzug oder Erreichen der Endgröße neu bewerten.
  if (offline && (deceased.length || matureTransfers.length || countBefore!==zoo.animals.length || nextIdBefore!==zoo.nextId))
    offline.economy=null;
  const groups = residentsByPen(zoo);
  for (const pen of zoo.pens) advanceBreeding(zoo, pen, groups.get(pen.id));
}

// Visual economy between cloud responses. Never roll births or deaths here.
export function previewCloud(zoo,elapsed){
  while(elapsed>0){
    const step=Math.min(elapsed,rules.maxStep,MONTH-zoo.time%MONTH);
    simulate(zoo,step,undefined,true);
    elapsed-=step;
  }
}

export function advance(zoo, elapsed, report) {
  // Kurze Live-Schritte und Cloud-Vorschau bleiben im normalen Ablauf.
  // Nur innerhalb dieses Aufrufs sind Layout und Standkonfiguration konstant.
  const offline = elapsed >= 5*rules.maxStep ? {economy:null} : null;
  while (elapsed > 0) {
    const step = Math.min(elapsed, rules.maxStep, MONTH - zoo.time % MONTH);
    simulate(zoo, step, report, false, offline);
    elapsed -= step;
  }
  if(offline) restoreStops(zoo.gate.groups);
  // Auch ohne Zeitfortschritt können Ereignisse genau jetzt fällig sein.
  simulate(zoo, 0, report);
}

export function tick(zoo, now = Date.now(), report) {
  const elapsed = Math.max(0, now - zoo.updated);
  zoo.updated = Math.max(now, zoo.updated);
  advance(zoo, Math.min(rules.offlineLimit, elapsed), report);
  if (elapsed > rules.offlineLimit) log(zoo, 'Winterpause beendet. Während der Pause stand der Zoo still.');
  return elapsed > rules.offlineLimit;
}

export function resumeZoo(zoo, now = Date.now()) {
  const elapsed = Math.max(0, now - zoo.updated);
  const report = {
    ...newLedger(),elapsed,simulated:Math.min(rules.offlineLimit,elapsed),entries:0,feed:0,
  };
  const before=cashBalance(zoo);
  tick(zoo, now, report);
  report.net=cashBalance(zoo)-before;
  return report;
}

export function collectReturnReport(zoo, report) {
  const previous = zoo.pendingReturnReport;
  if (!previous && report.elapsed < 1000) return null;
  if (previous) {
    report.entries += previous.entries ?? 0;
    report.elapsed+=previous.elapsed;
    report.simulated+=previous.simulated;
    mergeLedger(report,previous);
    if(previous.net===undefined) report.net+=previous.tickets+previous.donations+sum(previous.sales)-previous.feed;
  }
  zoo.pendingReturnReport = report;
  return report;
}
