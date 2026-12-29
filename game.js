import { globalId, founderOrChild, ensureIdentities, departing } from './identity.js';
import { offer, newLedger, runningCosts, sum, mergeLedger, trade } from './trading.js';
import { operating } from './balance.js';
export { offer, newLedger, sum } from './trading.js';
import { attractions, planTour, visitPens } from './tours.js';
import { HOUR, DAY, MONTH, nurseryPrices, adultReleasePrices, researchStationCost,
  researchProjects, releaseByStage, concessions, species, enclosurePlans,
  dailyPurchaseLimit, purchaseGeneTotal, purchaseGeneMin, purchaseGeneMax,
  genetics, growth, economyRules as rules } from './balance.js';
export * from './balance.js';

function penKind(zoo, pen) {
  return pen.kind ?? residents(zoo, pen.id)[0]?.kind ?? Object.keys(species).find(kind => species[kind].climate === pen.climate);
}

export const penName = (zoo, pen) => species[penKind(zoo, pen)].enclosureName;

export function newGame(now = Date.now()) {
  return { identityVersion: 1, zooId: globalId('z'), version: 3, cash: rules.startingCash, tokens: rules.startingTokens, time: 0, updated: now, carry: 0, nurseryPlaces:0, ledger:newLedger(), gate: newGate(),
    research: { unlocked: false, projects: {} }, breedingBook: {}, diary: {}, pens: [], animals: [], log: [], nextId: 1, stands: [] };
}

export function loadGame(saved, now = Date.now()) {
  // Exclude retired stock before resolving species data or offline production.
  if (saved?.animals && saved.pens) {
    saved = { ...saved, animals: saved.animals.filter(a => a.kind !== 'meerkat'),
      pens: saved.pens.filter(p => p.kind !== 'meerkat' && (p.kind || p.climate !== 'dry')) };
    if (saved.research?.projects?.meerkat) {
      const { meerkat, ...projects } = saved.research.projects;
      saved.research = { ...saved.research, projects };
    }
  }
  const zoo = restoreGame(saved, now);
  delete zoo.releaseReputation;
  // Old starter saves cannot afford any enclosure at the new prices.
  if (!zoo.gate && !zoo.pens.length && !zoo.stands.length && zoo.cash === 2400) zoo.cash = rules.startingCash;
  zoo.ledger??=newLedger();
  const byKind=new Map();
  let refund=0;
  zoo.stands=zoo.stands.filter(stand=>{
    const existing=byKind.get(stand.kind);
    const info=concessions[stand.kind];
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
  for (const pen of zoo.pens) {
    pen.capacity = Math.max(pen.capacity, enclosurePlans[pen.kind].min);
    delete pen.condition;
    delete pen.storeYoung;
    // Keep established adults ahead of young animals in overfilled legacy pens.
    const group = residents(zoo, pen.id).sort((a,b) =>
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
  return zoo.identityVersion === 1 && zoo.zooId ? zoo : ensureIdentities(zoo);
}

function restoreGame(saved, now) {
  if (saved?.version === 3) {
    const { research = { unlocked: false, projects: {} }, breedingUpgrades, ...game } = loadNurserySlots(saved);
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
        area: { fox: 100, lion: 500 }[kind],
        fence: { fox: 'wood', lion: 'steel' }[kind],
      }),
    })),
  }, now);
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

export function stats(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  const reputation = Math.round(housed.reduce((sum, animal) => sum + animalAppeal(animal), 0) * 1e6) / 1e6;
  const occupied = new Set(housed.map(a => a.pen)).size;
  const guests = occupied ? Math.round(rules.baseGuests + rules.appealFactor * Math.sqrt(reputation)) : 0;
  const ticketPrice = occupied ? rules.baseTicket + rules.extraTicket * (occupied - 1) : 0;
  const feed = housed.reduce((total,a)=>total+species[a.kind].feed*(lifeStage(zoo,a)==='Jungtier' ? .5 : 1),0);
  const tickets = guests * ticketPrice;
  let staff=0,goods=0;
  const sales=Object.fromEntries(Object.entries(concessions).map(([kind,info])=>{
    const stand=zoo.stands.find(s=>s.kind===kind);
    const stage=stand&&offer(kind,stand.level??1);
    const demand=guests*info.demand;
    const units=Math.min(demand,stage?.capacity??0);
    goods+=units*info.goods;
    staff+=stage?.staff??0;
    return [kind,{units,coverage:demand?units/demand:0,revenue:units*info.price,perStand:stand?[{stand,units}]:[]}];
  }));
  const costs=runningCosts(occupied,housed.length,guests,feed,staff,Math.max(0,guests-operating.threshold));
  costs.goods=goods;
  const site=attractions(zoo,housed,animalAppeal);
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
    genes: rollPurchaseGenes(kind), albino: false, carrier: false, traitKnown: true,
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

function openEnclosure(zoo, config) {
  const pen = { ...config, id: zoo.nextId++, globalId: globalId('pen') };
  zoo.pens.push(pen);
  log(zoo, penName(zoo, pen) + ' eröffnet.');
  return pen;
}

export function buildEnclosure(zoo, animalId) {
  const animal = zoo.animals.find(item => item.id === animalId);
  if (!canBuildEnclosure(zoo, animal)) return null;
  const { kind } = animal;
  const { min: capacity, area, fence, basePrice: price } = enclosurePlans[kind];
  if (zoo.cash < price) return null;
  spend(zoo,price);
  const pen = openEnclosure(zoo, { kind, capacity, area, fence, climate: species[kind].climate });
  assign(zoo, animalId, pen.id);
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
  const [pen] = zoo.pens.splice(index, 1);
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
  const legacy=zoo.nurseryPlaces===undefined;
  const places=Math.max(zoo.nurseryPlaces??5,active.length,...active.map(a=>(a.nurserySlot??-1)+1));
  zoo={...zoo,nurseryPlaces:places};
  if(legacy) {
    // Conceptions before this update retain the original litter distribution.
    const original={fox:[4,6]};
    zoo.animals=zoo.animals.map(a=>a.pregnancy && original[a.kind] ?
      {...a,pregnancy:{litter:original[a.kind],...a.pregnancy}} : a);
  }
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
  log(zoo, animal.name + ' wurde an die Tiervermittlung zurückgegeben.');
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

export function buildStand(zoo,kind) {
  const stage=offer(kind,1);
  if(!stage || zoo.cash<stage.cost || zoo.stands.some(s=>s.kind===kind)) return false;
  spend(zoo,stage.cost);
  zoo.stands.push({globalId:globalId('shop'),id:zoo.nextId++,kind,level:1,invested:stage.cost});
  log(zoo,stage.name+' eröffnet.');
  return true;
}

export function upgradeStand(zoo,id) {
  const stand=zoo.stands.find(s=>s.id===id);
  if(!stand) return false;
  const stage=offer(stand.kind,stand.level+1);
  if(!stage || zoo.cash<stage.cost || stats(zoo).reputation<stage.reputation) return false;
  spend(zoo,stage.cost);
  stand.invested+=stage.cost;
  stand.level++;
  log(zoo,stage.name+' eröffnet.');
  return true;
}

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const adultAge = animal => species[animal.kind].adult[animal.sex] * DAY;
export const geneLabels = { longevity: 'Lebensdauer', size: 'Körpergröße', charisma: 'Charisma', fertility: 'Fruchtbarkeit' };
const geneKeys = Object.keys(geneLabels);
const makeGenes = getValue => Object.fromEntries(geneKeys.map(key => [key, getValue(key)]));
const purchaseGeneSplits = [];
for (let first = purchaseGeneMin; first <= purchaseGeneMax; first++) {
  for (let second = purchaseGeneMin; second <= purchaseGeneMax; second++) {
    const third = purchaseGeneTotal - first - second;
    if (third >= purchaseGeneMin && third <= purchaseGeneMax) {
      purchaseGeneSplits.push([first, second, third]);
    }
  }
}

function rollPurchaseGenes(kind) {
  // All valid ordered splits are equally likely, with no bias toward a specific gene.
  const [longevity, size, charisma] = purchaseGeneSplits[randomInt(0, purchaseGeneSplits.length - 1)];
  return { longevity, size, charisma, fertility: randomInt(...genetics[kind].fertility) };
}

export const animalGenes = animal => animal.genes && typeof animal.genes === 'object' ?
  (animal.genes.fertility == null ? { ...animal.genes, fertility: 50 } : animal.genes) : makeGenes(() => animal.genes ?? 50);
const geneSum = animal => {
  const genes = animalGenes(animal);
  return geneKeys.reduce((sum, key) => sum + genes[key], 0);
};
export const geneQuality = animal => geneSum(animal) / geneKeys.length;
// Each row gives the exclusive probabilities of a visible albino and a hidden carrier.
const inheritance = [
  [[0, 5],  [0, 25],  [0, 50]],
  [[0, 25], [10, 50], [20, 60]],
  [[0, 50], [20, 60], [30, 70]],
];
const traitIndex = animal => animal.albino ? 2 : animal.carrier ? 1 : 0;
export function traitStatus(animal) {
  if (animal.albino) return 'albino';
  if (!animal.traitKnown && animal.bred) return 'unknown';
  return animal.carrier ? 'carrier' : 'normal';
}

export function albinoChance(a,b) {
  return inheritance[traitIndex(a)][traitIndex(b)][0];
}

export function visibleAlbinoChance(a,b) {
  const states = [traitStatus(a), traitStatus(b)];
  if (states.includes('normal')) return 0;
  return states.includes('unknown') ? null : albinoChance(a,b);
}

export function analyzeAnimal(zoo, id) {
  const animal = zoo.animals.find(a => a.id === id);
  if (!animal || !zoo.research.unlocked || traitStatus(animal) !== 'unknown') return false;
  const price = genetics[animal.kind].analysis;
  if (zoo.cash < price) return false;
  spend(zoo, price);
  animal.traitKnown = true;
  return true;
}

// A normal draw selects both the ordinary range and the probability mass of
// the tail. Only draws beyond the threshold get a fresh exponential excess.
export function rollLengthMm(animal, random = Math.random) {
  const {means: [min, max], sigma, tail, half} = growth[animal.kind];
  const mean = min + (max-min) * animalGenes(animal).size / 100;
  const normal = Math.sqrt(-2 * Math.log1p(-random())) * Math.cos(2 * Math.PI * random());
  const sample = mean + sigma * normal;
  const cm = sample < tail ? sample : tail - half * Math.log2(1-random());
  return Math.max(1, Math.round(cm * 10));
}

export function charismaBonus(animal) {
  return (animalGenes(animal).charisma - 25) / 5;
}

// Percentage points. The middle of the two means is neutral. Reach +5 at
// the start of the rare range and +15 ten half-distances above that point.
export function sizeBonus(animal) {
  if (animal.lengthMm == null) return 0;
  const {means, tail, half} = growth[animal.kind];
  const neutralMm = (means[0] + means[1]) * 5;
  const above = animal.lengthMm - tail * 10;
  return above <= 0 ? Math.max(-5, 5 * (animal.lengthMm-neutralMm) / (tail*10-neutralMm))
    : Math.min(15, 5 + above / (half*10));
}

export function animalAppeal(animal) {
  const percent = 100 + charismaBonus(animal) + sizeBonus(animal);
  const score = species[animal.kind].appeal * percent * (animal.albino ? 1.5 : 1) / 100;
  // Retain small improvements for visitors, donation weights and unlocks.
  return Math.round(score * 1e6) / 1e6;
}

// Inclusive upper bound of the rounded parental mean, maximum gain in points.
const gains = [[24,15],[49,10],[59,9],[69,8],[79,7],[84,6],[89,5],[94,4],[97,3],[99,2]];
const geneDistributions = Array.from({length:101}, (_, mean) => {
  const minimum = Math.max(0, mean - 10);
  const weights = [];
  if (mean === 100) {
    weights.push(4,4,4,4,4,12,18,20,15,10,5);
  } else {
    const gain = gains.find(([limit]) => mean <= limit)[1];
    const factor = mean < 80 ? 1 : mean < 90 ? .85 : mean < 95 ? .65 : .40;
    for (let d = minimum - mean; d <= Math.min(gain,100-mean); d++) {
      weights.push(d <= 0 ? 1 + d/11 : (1 - d/(gain+1)) * factor);
    }
  }
  let total = 0;
  const cumulative = weights.map(weight => total += weight);
  return {minimum, cumulative, total};
});

export function inheritGene(a, b, draw = Math.random()) {
  const {minimum, cumulative, total} = geneDistributions[Math.round((a+b)/2)];
  const target = draw * total;
  const index = cumulative.findIndex(value => value > target);
  return minimum + (index < 0 ? cumulative.length - 1 : index);
}

export function inheritTraits(mother, father) {
  const [visible, hidden] = inheritance[traitIndex(mother)][traitIndex(father)];
  const draw = Math.random() * 100;
  const albino = draw < visible;
  const carrier = draw < visible + hidden;
  const traitKnown = albino || Boolean(mother.albino && father.albino);
  const a = animalGenes(mother);
  const b = animalGenes(father);
  const genes = makeGenes(key => inheritGene(a[key], b[key]));
  return { genes, albino, carrier, traitKnown, parents: [mother.id, father.id] };
}

export function seniorAge(animal) {
  const [min, max] = genetics[animal.kind].senior;
  return animal.seniorAge ?? (min + (max-min)*animalGenes(animal).longevity / 100);
}

// Integrate the Gompertz hazard over actual elapsed zoo years. No death date is stored.
export function deathRisk(animal, from, to) {
  const threshold = genetics[animal.kind].mortality;
  if (to <= threshold || to <= from) return 0;
  const slope = .85 - .004 * animalGenes(animal).longevity;
  const start = Math.max(0, from - threshold);
  const hazard = .05 / slope * Math.exp(slope * start) * Math.expm1(slope * (to-threshold-start));
  return -Math.expm1(-hazard);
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

const readyToConceive = (zoo, animal) => !animal.pregnancy && Math.max(animal.recoveryUntil ?? 0, animal.retryAt ?? 0) <= zoo.time;

export function breedingUpgrade(zoo, kind) {
  const { base, maxBonus } = species[kind].reproduction;
  const bonus = Math.min(maxBonus, zoo.research.projects[kind]?.bonus ?? 0);
  return { base, bonus, maxBonus, chance: base + bonus };
}

function researchResidents(zoo, kind) {
  const pen = zoo.pens.find(pen => penKind(zoo, pen) === kind);
  return pen ? residents(zoo, pen.id).filter(animal => animal.kind === kind &&
    zoo.time >= adulthoodTime(animal)) : [];
}

export function breedingResearch(zoo, kind) {
  const { bonus, maxBonus } = breedingUpgrade(zoo, kind);
  const { cost:first, duration } = researchProjects[kind];
  const cost=first*(1+bonus*.25);
  const remaining = zoo.research.projects[kind]?.remaining ?? null;
  const observable = researchResidents(zoo, kind).length > 0;
  return { cost, duration, remaining, observable, complete: bonus >= maxBonus };
}

export function unlockResearch(zoo) {
  if (zoo.research.unlocked || zoo.cash < researchStationCost) return false;
  spend(zoo,researchStationCost);
  zoo.research.unlocked = true;
  return true;
}

export function startBreedingResearch(zoo, pen) {
  if (!zoo.research.unlocked || !pen) return false;
  const kind = penKind(zoo, pen);
  const { cost, duration, remaining, observable, complete } = breedingResearch(zoo, kind);
  if (complete || remaining !== null || !observable || zoo.cash < cost) return false;
  spend(zoo,cost);
  const project = zoo.research.projects[kind] ??= { bonus: 0 };
  project.remaining = duration;
  return true;
}

function advanceResearch(zoo, delta) {
  if (delta <= 0) return;
  for (const [kind, project] of Object.entries(zoo.research.projects)) {
    if (project.remaining == null) continue;
    if (!researchResidents(zoo, kind).length) continue;
    project.remaining -= delta;
    if (project.remaining > 0) continue;
    delete project.remaining;
    project.bonus++;
    log(zoo, 'Zuchtforschung abgeschlossen · ' + species[kind].name + ' · Zuchtchance jetzt ' + breedingUpgrade(zoo, kind).chance + ' %.');
  }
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
  return { rate: breedingUpgrade(zoo, kind).chance / 100, message: 'Zuchtversuche laufen automatisch.' };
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
  addDiaryEntry(zoo,'release',a.name+' automatisch ausgewildert · '+cost+' Zoogeld',zoo.time);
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
  const newborns = [];
  for (let n = 0; n < count; n++) {
    const baby = addAnimal(zoo, mother.kind, null, Math.random() < 0.5 ? 'w' : 'm', [mother, father]);
    baby.born=due;
    newborns.push(baby.name);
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
  log(zoo, mother.name + ' hat ' + count + ' Jungtiere bekommen' + placement + '.');
  addDiaryEntry(zoo, 'birth', 'Geburt bei ' + mother.name + ' · ' + newborns.join(', '), due);
}

export function attemptCount(male, draw = Math.random()) {
  const points = 50 + animalGenes(male).fertility;
  return Math.floor(points / 100) + Number(draw * 100 < points % 100);
}

export function pregnancyRate(rate, mother) {
  return Math.min(1, rate * (.75 + animalGenes(mother).fertility / 200));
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
  // Assign as many distinct compatible partners as possible before retrying failures.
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
function admit(zoo, economy, delta) {
  const gate = zoo.gate;
  const end = zoo.time + delta;
  const monthEnd = end % MONTH === 0;
  const { guests, ticketPrice } = economy;
  const duration = rules.visitSeconds;
  const stay = 1000 * (duration.entrance + zoo.pens.length * duration.enclosure +
    zoo.stands.length * duration.stand);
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
    const until = start + Math.round(stay * (.85 + (id * 73 % 31) / 100));
    const group={ id, size, start, until };
    planTour(group,economy.site);
    gate.groups.push(group);
    count += size;
  }
  const ledger=trade(zoo,economy.site,end);
  const donations=visitPens(zoo,economy.site,end);
  gate.groups = gate.groups.filter(g => g.until > end);
  const extra=Math.max(0,count-Math.max(0,operating.threshold-gate.entered));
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

function simulate(zoo, delta, report, preview=false) {
  const hadAnimals = zoo.animals.length > 0;
  const share = delta / MONTH;
  if (share) {
    const economy = stats(zoo);
    const { paid, count, donations, ledger, extra, monthEnd }=admit(zoo,economy,delta);
    const fixed=runningCosts(economy.occupied,economy.site.sorted.reduce((n,p)=>n+p.animals.length,0),0,economy.feed,economy.staff,0);
    const variable=runningCosts(economy.occupied,0,count,0,0,extra);
    variable.personnel=extra*operating.extra*economy.occupied;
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
        s.sold=s.requests=s.lost=0;
      }
    }
  }
  advanceResearch(zoo, delta);
  zoo.time += delta;
  if(preview){
    for(const a of zoo.animals)if(isInHolding(a))a.born+=delta;
    return;
  }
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
    const message = animal.name + ' ist im hohen Alter gestorben.';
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
    const support = Math.max(0, species.fox.price * 2 - zoo.tokens);
    const construction = Math.max(0, enclosurePlans.fox.basePrice - zoo.cash + (zoo.outstanding??0));
    zoo.tokens += support;
    credit(zoo,construction);
    if(report) report.support+=construction;
    if (support || construction) log(zoo, 'Dein Zoo hat Starthilfe für eine neue Fuchsgruppe erhalten.');
  }
  for (const animal of [...zoo.animals]) {
    if (animal.pregnancy) deliver(zoo, animal, report);
  }
  checkSeniors(zoo,delta,report);
  const groups = new Map(zoo.pens.map(pen => [pen.id, []]));
  for (const animal of zoo.animals) groups.get(animal.pen)?.push(animal);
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
  while (elapsed > 0) {
    const step = Math.min(elapsed, rules.maxStep, MONTH - zoo.time % MONTH);
    simulate(zoo, step, report);
    elapsed -= step;
  }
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
