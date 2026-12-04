export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const MONTH = HOUR * 2;
export const nurseryCapacity = 5;
const visitorsPerStand = 1000;
const monthlyWear = 3;
const realDays = days => Math.round(days * DAY / 365);
export const researchStationCost = 25000;
const researchProjects = {
  fox: { cost: 3000, duration: 12 * HOUR },
  meerkat: { cost: 1500, duration: 6 * HOUR },
  lion: { cost: 8000, duration: 36 * HOUR },
  wombat: { cost: 4200, duration: 16 * HOUR },
  bear: { cost: 7500, duration: 30 * HOUR },
};
const acclimationPenalty = 10;
export const releaseByStage = {
  Jungtier: { cost: 500, percent: 50 },
  Erwachsen: { cost: 1000, percent: 100 },
  Senior: { cost: 200, percent: 20 },
};
export const breedingSatisfaction = 55;
export const concessions = {
  drinks: { name: 'Getränkestand', label: 'Getränke', demand: 0.5, price: 2, cost: 450 },
  food: { name: 'Essensstand', label: 'Essen', demand: 0.25, price: 4, cost: 550 },
  merch: { name: 'Souvenirshop', label: 'Merch', demand: 0.1, price: 6, cost: 700 },
};

export const climates = {
  forest: { label: 'Gemäßigt' },
  dry: { label: 'Trocken' },
  savanna: { label: 'Savanne' },
};
export const fences = {
  wood: { label: 'Holzzaun', cost: 0 },
  mesh: { label: 'Gitterzaun', cost: 160 },
  steel: { label: 'Stahlzaun', cost: 340 },
};
export const species = {
  fox: { name: 'Rotfuchs', enclosureName: 'Rotfuchsgehege', latin: 'Vulpes vulpes', region: 'Wald & offene Landschaften', climate: 'forest', area: 25, adultGroup: { m: [1, 2], w: [2, 4] }, price: 24, lifespan: [12, 16], bodyLength: [45, 90], adult: { w: 10 / 12, m: 10 / 12 }, reproduction: { attempts: 1, base: 25, maxBonus: 10, gestation: realDays(52), birthInterval: DAY, litter: [4, 6] }, appeal: 10, releaseBonus: { conservation: 0, breeding: 10 }, feed: 5, fact: 'Rotfüchse nutzen ihr feines Gehör, um kleine Beutetiere unter Gras oder Schnee aufzuspüren.', food: 'Kleinsäuger, Insekten und Früchte' },
  meerkat: { name: 'Erdmännchen', enclosureName: 'Erdmännchengehege', latin: 'Suricata suricatta', region: 'Trockengebiete im südlichen Afrika', climate: 'dry', area: 15, adultGroup: { m: [2, 3], w: [2, 4] }, price: 18, lifespan: [8, 12], bodyLength: [25, 35], adult: { w: 1.5, m: 1.5 }, reproduction: { attempts: 2, base: 50, maxBonus: 20, gestation: realDays(70), birthInterval: 4 * MONTH, litter: [3, 4] }, appeal: 8, releaseBonus: { conservation: 0, breeding: 0 }, feed: 3, fact: 'Erdmännchen leben in Gruppen. Während einige nach Nahrung suchen, halten andere Ausschau nach Gefahr.', food: 'Vor allem Insekten und andere Wirbellose' },
  lion: { name: 'Löwe', enclosureName: 'Löwengehege', latin: 'Panthera leo', region: 'Savannen und offene Wälder', climate: 'savanna', area: 80, adultGroup: { m: [0, 1], w: [2, 4] }, price: 65, lifespan: [25, 35], bodyLength: [140, 250], adult: { w: 2, m: 2.5 }, reproduction: { attempts: 1, base: 10, maxBonus: 10, gestation: realDays(110), birthInterval: 20 * MONTH, litter: [1, 4] }, appeal: 38, releaseBonus: { conservation: 10, breeding: 30 }, feed: 16, fact: 'Löwen leben in Rudeln. Ihre Mitglieder verteidigen gemeinsam ein Revier und jagen häufig zusammen.', food: 'Vor allem größere Huftiere' },
  wombat: {
    name: 'Wombat', enclosureName: 'Wombatgehege', latin: 'Vombatus ursinus',
    region: 'Südostaustralien und Tasmanien', climate: 'forest', area: 40,
    adultGroup: { m: [1, 1], w: [1, 1] }, price: 32, lifespan: [15, 23], bodyLength: [80, 120],
    adult: { w: 2, m: 2 }, reproduction: { attempts: 1, base: 30, maxBonus: 15,
      gestation: realDays(30), birthInterval: 8 * MONTH, litter: [1, 1] },
    appeal: 17, releaseBonus: { conservation: 0, breeding: 15 }, feed: 7,
    fact: 'Wombats graben unterirdische Baue. Die Öffnung ihres Beutels zeigt nach hinten.',
    food: 'Gräser, Kräuter und Seggen',
  },
  bear: {
    name: 'Braunbär', enclosureName: 'Braunbärengehege', latin: 'Ursus arctos',
    region: 'Europa, Asien und Nordamerika', climate: 'forest', area: 95,
    adultGroup: { m: [1, 1], w: [1, 1] }, price: 72, lifespan: [22, 32], bodyLength: [150, 280],
    adult: { w: 4, m: 5 }, reproduction: { attempts: 1, base: 20, maxBonus: 15,
      gestation: realDays(210), birthInterval: 30 * MONTH, litter: [1, 3] },
    appeal: 44, releaseBonus: { conservation: 0, breeding: 22 }, feed: 20,
    fact: 'Braunbären finden Futter mit ihrem feinen Geruchssinn. Die Jungen kommen meist in der Winterhöhle zur Welt.',
    food: 'Beeren, Wurzeln, Insekten, Fisch und Fleisch',
  },
};
const startingCapacity = ({ m, w }) => m[0] + w[0] + 1;

export function adultGroupLabel({ m, w }) {
  const range = ([min, max]) => min === max ? String(min) : min + '–' + max;
  return range(m) + ' Männchen und ' + range(w) + ' Weibchen';
}

export const enclosurePlans = {
  fox: { min: startingCapacity(species.fox.adultGroup), max: 8, area: 80, fence: 'wood', basePrice: 480, perSlot: 150 },
  meerkat: { min: startingCapacity(species.meerkat.adultGroup), max: 8, area: 80, fence: 'mesh', basePrice: 600, perSlot: 135 },
  lion: { min: startingCapacity(species.lion.adultGroup), max: 6, area: 260, fence: 'steel', basePrice: 1850, perSlot: 480 },
  wombat: { min: startingCapacity(species.wombat.adultGroup), max: 4, area: 140, fence: 'mesh', basePrice: 920, perSlot: 230 },
  bear: { min: startingCapacity(species.bear.adultGroup), max: 4, area: 320, fence: 'steel', basePrice: 2200, perSlot: 550 },
};

function penKind(zoo, pen) {
  return pen.kind ?? residents(zoo, pen.id)[0]?.kind ?? Object.keys(species).find(kind => species[kind].climate === pen.climate);
}

export const penName = (zoo, pen) => species[penKind(zoo, pen)].enclosureName;

export function newGame(now = Date.now()) {
  return { version: 3, cash: 2400, tokens: 64, time: 0, updated: now, earned: 0, releaseReputation: 0,
    research: { unlocked: false, projects: {} }, breedingBook: {}, diary: {}, pens: [], animals: [], log: [], nextId: 1, stands: [] };
}

export function loadGame(saved, now = Date.now()) {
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
  return loadGame({
    ...state,
    animals,
    log: moved ? [{ message: 'Tiere aus doppelten Artgehegen warten im Übergangslager.', time: saved.time }, ...saved.log].slice(0, 20) : saved.log,
    version: 3,
    nextId: saved.nextId + Number(Boolean(kiosk)),
    stands: kiosk ? [{ id: saved.nextId, kind: 'food', condition: 100 }] : [],
    pens: saved.pens.map(({ kind, due, ...pen }) => ({
      ...pen,
      ...(saved.version === 1 && {
        climate: species[kind].climate,
        area: { fox: 100, meerkat: 150, lion: 500 }[kind],
        fence: { fox: 'wood', meerkat: 'mesh', lion: 'steel' }[kind],
      }),
      condition: 100,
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
  return capacity < max ? enclosurePlans[kind].perSlot : null;
}

export function stats(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  const reputation = zoo.releaseReputation + housed.reduce((sum, animal) => sum + animalAppeal(animal), 0);
  const guests = housed.length ? (12 + Math.floor(reputation * 1.4)) * (MONTH / HOUR) : 0;
  const feed = housed.reduce((sum, animal) => sum + species[animal.kind].feed, 0) * (MONTH / HOUR);
  const tickets = guests * 3;
  const sales = Object.fromEntries(Object.entries(concessions).map(([kind, info]) => {
    const stands = zoo.stands.filter(stand => stand.kind === kind);
    const capacity = guests ? Math.min(1, stands.length * visitorsPerStand / guests) : 0;
    const maximum = stands.length ? guests * info.demand * capacity / stands.length : 0;
    const perStand = stands.map(stand => ({ stand, units: maximum * stand.condition / 100 }));
    const units = perStand.reduce((sum, item) => sum + item.units, 0);
    const coverage = guests ? units / (guests * info.demand) : 0;
    return [kind, { perStand, units, coverage, revenue: units * info.price }];
  }));
  // A guest can donate in two different enclosures. Within each enclosure,
  // split expected donations according to each animal's welfare.
  const groups = zoo.pens.map(pen => {
    const animals = residents(zoo, pen.id);
    const welfare = enclosureWelfare(zoo, pen, animals);
    const weights = animals.map(animal => [animal.id, (animalSatisfaction(zoo, animal, pen, welfare).total / 100) ** 3]);
    return { weights, weight: weights.reduce((sum, [, weight]) => sum + weight, 0) };
  }).filter(group => group.weight > 0);
  const totalWeight = groups.reduce((sum, group) => sum + group.weight, 0);
  const first = Math.min(0.18, totalWeight * 0.045);
  const donationsByAnimal = {};
  const secondRates = groups.map(group => {
    const remaining = totalWeight - group.weight;
    return remaining > 0 ? first * group.weight / totalWeight * Math.min(0.10, remaining * 0.035) / remaining : 0;
  });
  const secondTotal = secondRates.reduce((sum, rate) => sum + rate, 0);
  for (const [index, group] of groups.entries()) {
    const extra = (secondTotal - secondRates[index]) * group.weight;
    const amount = guests * (first * group.weight / totalWeight + extra) * 2;
    for (const [id, weight] of group.weights) donationsByAnimal[id] = amount * weight / group.weight;
  }
  const donations = Object.values(donationsByAnimal).reduce((sum, amount) => sum + amount, 0);
  const concessionRevenue = Object.values(sales).reduce((sum, item) => sum + item.revenue, 0);
  return { reputation, guests, tickets, sales, donations, donationsByAnimal, feed,
    net: tickets + concessionRevenue + donations - feed };
}

export const adulthoodTime = animal => animal.born + adultAge(animal);

export function enclosureWelfare(zoo, pen, animals = residents(zoo, pen.id)) {
  const { adultGroup } = species[penKind(zoo, pen)];
  const count = animals.length;
  const adults = animals.filter(animal => lifeStage(zoo, animal) !== 'Jungtier');
  const males = adults.filter(animal => animal.sex === 'm').length;
  const females = adults.length - males;
  const outsideRange = (value, [min, max]) => Math.max(min - value, value - max, 0);
  const deviations = adults.length ? outsideRange(males, adultGroup.m) + outsideRange(females, adultGroup.w) : 0;
  const composition = Math.max(0, 100 - deviations * 20);
  const occupancy = count * 100 / pen.capacity;
  const crowding = Math.max(0, occupancy - 100);
  return { count, males, females, adultGroup, occupancy, crowding, composition };
}

export function acclimationTime(zoo, animal) {
  return Math.max(0, (animal.enteredAt ?? -MONTH) + MONTH - zoo.time);
}

const formatWelfare = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });

export function satisfaction(zoo, animal) {
  const pen = zoo.pens.find(item => item.id === animal.pen);
  return pen ? animalSatisfaction(zoo, animal, pen, enclosureWelfare(zoo, pen)) : null;
}

function animalSatisfaction(zoo, animal, pen, welfare) {
  const { count, males, females, adultGroup, occupancy, crowding, composition } = welfare;
  const acclimation = acclimationTime(zoo, animal) / MONTH * acclimationPenalty;
  const categories = [
    { label: 'Gruppenzusammensetzung', score: composition,
      detail: (males + females ? males + ' Männchen und ' + females + ' Weibchen (ausgewachsen)' :
        'Keine ausgewachsenen Tiere im Gehege') + ' · Optimal: ' + adultGroupLabel(adultGroup) },
    { label: 'Gehegezustand', score: Math.round(pen.condition), detail: 'Reparieren erhöht den Zustand.' },
    { label: 'Platz', score: Math.max(0, Math.round(100 - crowding)), detail: count + ' von ' + pen.capacity +
      ' Plätzen belegt · ' + formatWelfare.format(occupancy) + ' %', penalty: crowding },
  ];
  if (acclimation > 0) categories.push({ label: 'Eingewöhnung', detail: 'Der Abzug sinkt nach dem Einsetzen über einen Zoo-Monat.', penalty: acclimation });
  const total = 30 + composition * 0.45 + pen.condition * 0.25 - crowding - acclimation;
  return { total: Math.max(0, Math.round(total)), categories };
}

export function penSatisfaction(zoo, id) {
  const pen = zoo.pens.find(item => item.id === id);
  const animals = residents(zoo, id);
  if (!pen || !animals.length) return null;
  const welfare = enclosureWelfare(zoo, pen, animals);
  return Math.round(animals.reduce((sum, animal) => sum + animalSatisfaction(zoo, animal, pen, welfare).total, 0) / animals.length);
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
    genes: rollPurchaseGenes(), albino: false, carrier: false,
  };
  const span = rollLifespan(info.lifespan, traits.genes.longevity);
  const born = parents ? zoo.time : zoo.time - info.adult[sex] * DAY;
  const animal = { id, kind, pen, sex, bred: Boolean(parents), born, span, name: info.name + ' ' + id, ...traits,
    ...(parents && {
      parentNames: parents.map(parent => parent.name),
      ancestors: [...new Set(parents.flatMap(parent => [...pedigree(zoo, parent)]))],
    }),
  };
  zoo.animals.push(animal);
  countAnimalInBook(zoo, animal);
  return animal;
}

function openEnclosure(zoo, config) {
  const pen = { ...config, id: zoo.nextId++, condition: 100 };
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
  zoo.cash -= price;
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
  zoo.cash -= price;
  pen.kind = kind;
  pen.capacity += 1;
  log(zoo, penName(zoo, pen) + ' bietet jetzt Platz für ' + pen.capacity + ' Tiere.');
  return true;
}

export function demolish(zoo, id) {
  const index = zoo.pens.findIndex(pen => pen.id === id);
  if (index === -1 || residents(zoo, id).length > 0) return false;
  const [pen] = zoo.pens.splice(index, 1);
  log(zoo, penName(zoo, pen) + ' wurde abgerissen.');
  return true;
}

export const dailyPurchaseLimit = 4;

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
  return !housedElsewhere && animals.length < pen.capacity &&
    (!animals.length || animals[0].kind === animal.kind);
}

export function assign(zoo, id, penId) {
  const animal = zoo.animals.find(item => item.id === id);
  const pen = zoo.pens.find(item => item.id === penId);
  if (!canAssign(zoo, animal, pen)) return false;
  animal.pen = pen.id;
  delete animal.nurseryGraduate;
  animal.enteredAt = zoo.time;
  if (animal.sex === 'm') animal.nextAttempt = Math.max(zoo.time, animal.born + adultAge(animal)) + MONTH / species[animal.kind].reproduction.attempts;
  log(zoo, animal.name + ' ist ins Gehege eingezogen.');
  return true;
}

export const isInHolding = animal => animal?.pen === null && !animal.nursery;

export function nurserySlots(zoo) {
  const slots = Array(nurseryCapacity).fill(null);
  const unassigned = [];
  for (const animal of zoo.animals) {
    if (!animal.nursery) continue;
    if (slots[animal.nurserySlot] === null) slots[animal.nurserySlot] = animal;
    else unassigned.push(animal);
  }
  // Keep the positions of animals already assigned a slot in a previous session.
  return slots.map(animal => animal ?? unassigned.shift() ?? null);
}

function loadNurserySlots(zoo) {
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
  animal.pen = null;
  animal.nursery = true;
  animal.nurserySlot = targetSlot;
  delete animal.nextAttempt;
  delete animal.enteredAt;
  log(zoo, animal.name + ' ist in die Aufzuchtstation eingezogen.');
  return true;
}

export function moveToHolding(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || isInHolding(animal)) return false;
  animal.pen = null;
  delete animal.nursery;
  delete animal.nurserySlot;
  delete animal.nextAttempt;
  delete animal.enteredAt;
  log(zoo, animal.name + ' wurde ins Übergangslager gebracht.');
  return true;
}

export function releaseTokens(kind, stage) {
  const { price, releaseBonus } = species[kind];
  const basePercent = 100 + releaseBonus.conservation + releaseBonus.breeding;
  return Math.floor(price * basePercent * releaseByStage[stage].percent / 10000);
}

export function releaseReward(zoo, animal) {
  const stage = lifeStage(zoo, animal);
  const { cost } = releaseByStage[stage];
  // Otherwise purchased animals could be cycled through release for profit and reputation.
  if (!animal.bred) return { cost, tokens: 0, reputation: 0 };
  return {
    cost,
    tokens: releaseTokens(animal.kind, stage),
    reputation: Math.floor(Math.ceil(animalAppeal(animal) / 3) * (stage === 'Jungtier' ? 0.5 : 1)),
  };
}

export function release(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal) return false;
  const { cost, tokens, reputation } = releaseReward(zoo, animal);
  if (zoo.cash < cost) return false;
  const records = animalBookEntry(zoo, animal);
  records.released++;
  const stage = lifeStage(zoo, animal);
  const stages = records.releasedByStage ??= {};
  stages[stage] = (stages[stage] ?? 0) + 1;
  updateRecords(zoo, animal, records);
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.cash -= cost;
  zoo.tokens += tokens;
  zoo.releaseReputation += reputation;
  log(zoo, animal.name + ' wurde ausgewildert.');
  return true;
}

export function returnAnimal(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || animal.bred) return false;
  updateRecords(zoo, animal, animalBookEntry(zoo, animal));
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.tokens += species[animal.kind].price;
  log(zoo, animal.name + ' wurde an die Tiervermittlung zurückgegeben.');
  return true;
}

export function repairCost(item) {
  const base = item.area ? item.area * 6 + fences[item.fence].cost : concessions[item.kind].cost;
  return Math.max(1, Math.round(base * (100 - item.condition) * 0.003));
}

export function repair(zoo, item) {
  if (!item || item.condition >= 100 || zoo.cash < repairCost(item)) return false;
  zoo.cash -= repairCost(item);
  item.condition = 100;
  return true;
}

export function buildStand(zoo, kind) {
  if (!Object.hasOwn(concessions, kind) || zoo.cash < concessions[kind].cost) return false;
  zoo.cash -= concessions[kind].cost;
  zoo.stands.push({ id: zoo.nextId++, kind, condition: 100 });
  log(zoo, concessions[kind].name + ' eröffnet.');
  return true;
}

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const adultAge = animal => species[animal.kind].adult[animal.sex] * DAY;
export const geneLabels = { longevity: 'Lebensdauer', size: 'Körpergröße', charisma: 'Ausstrahlung' };
const geneKeys = Object.keys(geneLabels);
const makeGenes = getValue => Object.fromEntries(geneKeys.map(key => [key, getValue(key)]));
const purchaseGeneTotal = 85;
const purchaseGeneMin = 5;
const purchaseGeneMax = 65;
const purchaseGeneSplits = [];
for (let first = purchaseGeneMin; first <= purchaseGeneMax; first++) {
  for (let second = purchaseGeneMin; second <= purchaseGeneMax; second++) {
    const third = purchaseGeneTotal - first - second;
    if (third >= purchaseGeneMin && third <= purchaseGeneMax) {
      purchaseGeneSplits.push([first, second, third]);
    }
  }
}

function rollPurchaseGenes() {
  // All valid ordered splits are equally likely, with no bias toward a specific gene.
  const [longevity, size, charisma] = purchaseGeneSplits[randomInt(0, purchaseGeneSplits.length - 1)];
  return { longevity, size, charisma };
}

export const animalGenes = animal => animal.genes && typeof animal.genes === 'object' ?
  animal.genes : makeGenes(() => animal.genes ?? 50);
const geneSum = animal => {
  const genes = animalGenes(animal);
  return geneKeys.reduce((sum, key) => sum + genes[key], 0);
};
export const geneQuality = animal => geneSum(animal) / geneKeys.length;
export const albinoContribution = animal => animal.albino ? 40 : animal.carrier ? 5 : 0;
export const albinoChance = (a, b) => albinoContribution(a) + albinoContribution(b);

export function animalAppeal(animal) {
  const multiplier = animal.albino ? 3 : 2;
  return Math.round(species[animal.kind].appeal * multiplier * geneSum(animal) / (100 * geneKeys.length));
}

export function inheritTraits(mother, father) {
  const chance = albinoChance(mother, father);
  const albino = chance > 0 && Math.random() * 100 < chance;
  const a = animalGenes(mother);
  const b = animalGenes(father);
  const genes = makeGenes(key => {
    if (albino && !mother.albino && !father.albino) {
      return Math.max(0, Math.round((a[key] + b[key]) / 2) - randomInt(10, 20));
    }
    if (albino && mother.albino !== father.albino) {
      const value = (mother.albino ? a : b)[key];
      return randomInt(Math.max(0, value - 2), Math.min(100, value + 2));
    }
    const extension = Math.random() < 0.2 ? 5 : 0;
    return randomInt(Math.max(0, Math.min(a[key], b[key]) - extension), Math.min(100, Math.max(a[key], b[key]) + extension));
  });
  // Two non-carriers can produce a new carrier, but not a visible albino.
  const carrierChance = chance === 0 ? 0.1 : chance === 10 ? 0.75 : 0.5;
  const carrier = albino || mother.albino || father.albino || Math.random() < carrierChance;
  return { genes, albino, carrier, parents: [mother.id, father.id] };
}

export function rollLifespan([min, max], gene, random = Math.random) {
  const interpolate = (low, middle, high) => gene <= 50 ?
    low + (middle - low) * gene / 50 : middle + (high - middle) * (gene - 50) / 50;
  const recordChance = interpolate(0.001, 0.01, 0.03);
  const upperChance = interpolate(0.05, 0.30, 0.65);
  const upperStart = min + (max - min) * 2 / 3;
  const band = random();
  const position = random();
  if (band < recordChance) return max + (0.001 + 0.099 * position) * max;
  if (band < recordChance + upperChance) return upperStart + position * (max - upperStart);
  return min + position * (upperStart - min);
}

export function animalBodyLength(zoo, animal) {
  const [min, max] = species[animal.kind].bodyLength;
  const adultLength = min + (max - min) * animalGenes(animal).size / 100;
  const maturity = Math.max(0, Math.min(1, (zoo.time - animal.born) / adultAge(animal)));
  return adultLength * (0.25 + 0.75 * maturity);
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
  entry.length = Math.max(entry.length, animalBodyLength(zoo, animal));
  entry.age = Math.max(entry.age, Math.min(animal.span * DAY, zoo.time - animal.born));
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

export const seniorAgeFraction = 0.8;

export function lifeStage(zoo, animal) {
  const age = zoo.time - animal.born;
  return age < adultAge(animal) ? 'Jungtier' : age >= animal.span * DAY * seniorAgeFraction ? 'Senior' : 'Erwachsen';
}

export function closeFamily(a, b) {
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

const readyToConceive = (zoo, animal) => !animal.pregnancy && (animal.recoveryUntil ?? 0) <= zoo.time;

export function breedingUpgrade(zoo, kind) {
  const { base, maxBonus } = species[kind].reproduction;
  const bonus = zoo.research.projects[kind]?.bonus ?? 0;
  return { base, bonus, maxBonus, chance: base + bonus };
}

function researchResidents(zoo, kind) {
  const pen = zoo.pens.find(pen => penKind(zoo, pen) === kind);
  return pen ? residents(zoo, pen.id).filter(animal => animal.kind === kind &&
    zoo.time >= adulthoodTime(animal) && zoo.time < animal.born + animal.span * DAY) : [];
}

export function breedingResearch(zoo, kind) {
  const { bonus, maxBonus } = breedingUpgrade(zoo, kind);
  const { cost, duration } = researchProjects[kind];
  const remaining = zoo.research.projects[kind]?.remaining ?? null;
  const observable = researchResidents(zoo, kind).length > 0;
  return { cost, duration, remaining, observable, complete: bonus >= maxBonus };
}

export function unlockResearch(zoo) {
  if (zoo.research.unlocked || zoo.cash < researchStationCost) return false;
  zoo.cash -= researchStationCost;
  zoo.research.unlocked = true;
  return true;
}

export function startBreedingResearch(zoo, pen) {
  if (!zoo.research.unlocked || !pen) return false;
  const kind = penKind(zoo, pen);
  const { cost, duration, remaining, observable, complete } = breedingResearch(zoo, kind);
  if (complete || remaining !== null || !observable || zoo.cash < cost) return false;
  zoo.cash -= cost;
  const project = zoo.research.projects[kind] ??= { bonus: 0 };
  project.remaining = duration;
  return true;
}

function advanceResearch(zoo, delta) {
  if (delta <= 0) return;
  for (const [kind, project] of Object.entries(zoo.research.projects)) {
    if (project.remaining == null) continue;
    const observableTime = Math.max(0, ...researchResidents(zoo, kind).map(animal => animal.born + animal.span * DAY - zoo.time));
    project.remaining -= Math.min(delta, observableTime);
    if (project.remaining > 0) continue;
    delete project.remaining;
    project.bonus++;
    log(zoo, 'Zuchtforschung abgeschlossen · ' + species[kind].name + ' · Zuchtchance jetzt ' + breedingUpgrade(zoo, kind).chance + ' %.');
  }
}

export function setBreedingAutomation(pen, setting) {
  if (!pen || !['storeYoung', 'storeMatured', 'refillBreeders'].includes(setting)) return false;
  pen[setting] = !pen[setting];
  return true;
}

export function breeding(zoo, pen) {
  const animals = residents(zoo, pen.id);
  const kind = penKind(zoo, pen);
  if (!animals.length) return { rate: 0, message: 'Setze Tiere ins Gehege.' };
  if (!pen.storeYoung && animals.length >= pen.capacity) {
    return { rate: 0, message: 'Für Nachwuchs fehlt Platz.' };
  }
  const males = animals.filter(animal => animal.sex === 'm' && lifeStage(zoo, animal) === 'Erwachsen');
  const pairs = males.map(male => breedingPartners(zoo, male));
  if (!pairs.some(pair => pair.partners.length)) {
    return { rate: 0, message: pairs.some(pair => pair.familyOnly) ? 'Kein Zuchtpaar · Nur enge Familie im Gehege.' :
      'Für Nachwuchs brauchst du ein erwachsenes Weibchen und Männchen.' };
  }
  if (penSatisfaction(zoo, pen.id) < breedingSatisfaction) {
    return { rate: 0, message: 'Für Nachwuchs muss die Zufriedenheit mindestens ' + breedingSatisfaction + ' % betragen.' };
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

function replaceDeceasedBreeder(zoo, animal) {
  const pen = zoo.pens.find(item => item.id === animal.pen);
  if (!pen?.refillBreeders) return;
  const groupPedigree = new Set(residents(zoo, pen.id).flatMap(member => [...pedigree(zoo, member)]));
  const candidates = zoo.animals.filter(candidate => candidate.sex === animal.sex &&
    lifeStage(zoo, candidate) === 'Erwachsen' && canAssign(zoo, candidate, pen))
    .sort((a, b) => geneQuality(b) - geneQuality(a));
  const replacement = candidates.find(candidate => ![...pedigree(zoo, candidate)].some(id => groupPedigree.has(id)));
  if (replacement) assign(zoo, replacement.id, pen.id);
}

function deliver(zoo, mother) {
  const { due, father } = mother.pregnancy;
  if (due > zoo.time) return;
  const pen = zoo.pens.find(item => item.id === mother.pen);
  const { reproduction } = species[mother.kind];
  const count = randomInt(...reproduction.litter);
  const free = pen ? Math.max(0, pen.capacity - residents(zoo, pen.id).length) : 0;
  let stored = 0;
  const newborns = [];
  for (let n = 0; n < count; n++) {
    const destination = pen && (!pen.storeYoung || n < free) ? pen.id : null;
    if (destination === null) stored++;
    const baby = addAnimal(zoo, mother.kind, destination, Math.random() < 0.5 ? 'w' : 'm', [mother, father]);
    baby.born = due;
    newborns.push(baby.name);
  }
  delete mother.pregnancy;
  mother.recoveryUntil = due + reproduction.birthInterval - reproduction.gestation;
  const placement = stored ? ' · ' + stored + ' im Übergangslager' : '';
  log(zoo, mother.name + ' hat ' + count + ' Jungtiere bekommen' + placement + '.');
  addDiaryEntry(zoo, 'birth', 'Geburt bei ' + mother.name + ' · ' + newborns.join(', '), due);
}

function advanceBreeding(zoo, pen) {
  const kind = penKind(zoo, pen);
  const { reproduction } = species[kind];
  const interval = MONTH / reproduction.attempts;
  for (const male of residents(zoo, pen.id).filter(animal => animal.sex === 'm' && lifeStage(zoo, animal) === 'Erwachsen')) {
    male.nextAttempt ??= zoo.time + interval;
    if (male.nextAttempt > zoo.time) continue;
    male.nextAttempt += (Math.floor((zoo.time - male.nextAttempt) / interval) + 1) * interval;
    const { rate } = breeding(zoo, pen);
    if (!rate) continue;
    const eligible = breedingPartners(zoo, male).partners.filter(female => readyToConceive(zoo, female));
    if (!eligible.length) continue;
    const mother = eligible[randomInt(0, eligible.length - 1)];
    if (Math.random() >= rate) continue;
    const { id, name, albino, carrier } = male;
    const genes = { ...animalGenes(male) };
    mother.pregnancy = { due: zoo.time + reproduction.gestation, father: { id, name, genes, albino, carrier, ancestors: [...pedigree(zoo, male)] } };
    log(zoo, mother.name + ' ist trächtig.');
  }
}

function simulate(zoo, delta, report) {
  const hadAnimals = zoo.animals.length > 0;
  const share = delta / MONTH;
  if (share) {
    const economy = stats(zoo);
    zoo.earned += economy.net * share;
    if (report) {
      report.tickets += economy.tickets * share;
      report.donations += economy.donations * share;
      report.feed += economy.feed * share;
      for (const [kind, sales] of Object.entries(economy.sales)) report.sales[kind] += sales.revenue * share;
    }
    for (const pen of zoo.pens) pen.condition = Math.max(0, pen.condition - monthlyWear * share);
    for (const { perStand } of Object.values(economy.sales)) {
      for (const { stand, units } of perStand) {
        stand.condition = Math.max(0, stand.condition - (monthlyWear + units / 100) * share);
      }
    }
  }
  const value = Math.trunc(zoo.earned);
  zoo.earned -= value;
  zoo.cash = Math.max(0, zoo.cash + value);
  advanceResearch(zoo, delta);
  zoo.time += delta;
  const deceased = [];
  const matureTransfers = [];
  zoo.animals = zoo.animals.filter(animal => {
    if (animal.enteredAt !== undefined && !acclimationTime(zoo, animal)) delete animal.enteredAt;
    if (animal.nursery && zoo.time >= adulthoodTime(animal)) {
      animal.born += Math.min(delta, zoo.time - adulthoodTime(animal));
      delete animal.nursery;
      delete animal.nurserySlot;
      animal.nurseryGraduate = true;
      log(zoo, animal.name + ' ist ausgewachsen und zurück im Übergangslager.');
    } else if (isInHolding(animal)) {
      animal.born += delta;
    }
    if (zoo.time - animal.born < animal.span * DAY) {
      const adultAt = adulthoodTime(animal);
      if (animal.pen !== null && zoo.time - delta < adultAt && zoo.time >= adultAt &&
          zoo.pens.some(pen => pen.id === animal.pen && pen.storeMatured)) {
        animal.born += zoo.time - adultAt;
        matureTransfers.push(animal.id);
      }
      return true;
    }
    if (animal.pen !== null) deceased.push(animal);
    const records = animalBookEntry(zoo, animal);
    records.died = (records.died ?? 0) + 1;
    updateRecords(zoo, animal, records);
    const message = animal.name + ' ist im hohen Alter gestorben.';
    log(zoo, message);
    addDiaryEntry(zoo, 'death', message, animal.born + animal.span * DAY);
    return false;
  });
  for (const id of matureTransfers) moveToHolding(zoo, id);
  for (const animal of deceased) replaceDeceasedBreeder(zoo, animal);
  if (hadAnimals && !zoo.animals.length) {
    const support = Math.max(0, species.fox.price * 2 - zoo.tokens);
    const construction = Math.max(0, enclosurePlans.fox.basePrice - zoo.cash);
    zoo.tokens += support;
    zoo.cash += construction;
    if (support || construction) log(zoo, 'Dein Zoo hat Starthilfe für eine neue Fuchsgruppe erhalten.');
  }
  for (const animal of [...zoo.animals]) {
    if (animal.pregnancy) deliver(zoo, animal);
  }
  for (const pen of zoo.pens) advanceBreeding(zoo, pen);
}

export function advance(zoo, elapsed, report) {
  while (elapsed > 0) {
    const step = Math.min(elapsed, HOUR / 60);
    simulate(zoo, step, report);
    elapsed -= step;
  }
  simulate(zoo, 0);
}

export function tick(zoo, now = Date.now(), report) {
  const elapsed = Math.max(0, now - zoo.updated);
  zoo.updated = Math.max(now, zoo.updated);
  advance(zoo, Math.min(DAY, elapsed), report);
  if (elapsed > DAY) log(zoo, 'Winterpause beendet. Während der Pause stand der Zoo still.');
  return elapsed > DAY;
}

export function resumeZoo(zoo, now = Date.now()) {
  const elapsed = Math.max(0, now - zoo.updated);
  const report = {
    elapsed, simulated: Math.min(DAY, elapsed), tickets: 0, donations: 0, feed: 0,
    sales: Object.fromEntries(Object.keys(concessions).map(kind => [kind, 0])),
  };
  tick(zoo, now, report);
  return report;
}

export function collectReturnReport(zoo, report) {
  const previous = zoo.pendingReturnReport;
  if (!previous && report.elapsed < 1000) return null;
  if (previous) {
    for (const key of ['elapsed', 'simulated', 'tickets', 'donations', 'feed']) report[key] += previous[key];
    for (const kind of Object.keys(concessions)) report.sales[kind] += previous.sales[kind];
  }
  zoo.pendingReturnReport = report;
  return report;
}
