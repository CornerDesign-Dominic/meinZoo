export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const MONTH = HOUR * 2;
const visitorsPerStand = 1000;
const monthlyWear = 3;
const realDays = days => Math.round(days * DAY / 365);
const zooBreedingBonus = 10;
const breedingUpgradeBonus = 5;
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
  wood: { label: 'Holzzaun', cost: 0, strength: 1 },
  mesh: { label: 'Gitterzaun', cost: 160, strength: 2 },
  steel: { label: 'Stahlzaun', cost: 340, strength: 3 },
};
export const species = {
  fox: { name: 'Rotfuchs', enclosureName: 'Rotfuchsgehege', latin: 'Vulpes vulpes', region: 'Wald & offene Landschaften', climate: 'forest', fence: 1, area: 25, plants: 2, water: 1, group: 2, price: 24, lifespan: [12, 16], adult: { w: 10 / 12, m: 10 / 12 }, reproduction: { attempts: 1, base: 25, maxBonus: 10, gestation: realDays(52), birthInterval: DAY, litter: [4, 6] }, appeal: 10, release: 25, feed: 5, fact: 'Rotfüchse nutzen ihr feines Gehör, um kleine Beutetiere unter Gras oder Schnee aufzuspüren.', food: 'Kleinsäuger, Insekten und Früchte' },
  meerkat: { name: 'Erdmännchen', enclosureName: 'Erdmännchengehege', latin: 'Suricata suricatta', region: 'Trockengebiete im südlichen Afrika', climate: 'dry', fence: 2, area: 15, plants: 1, water: 1, group: 3, price: 18, lifespan: [8, 12], adult: { w: 1.5, m: 1.5 }, reproduction: { attempts: 2, base: 50, maxBonus: 20, gestation: realDays(70), birthInterval: 4 * MONTH, litter: [3, 4] }, appeal: 8, release: 19, feed: 3, fact: 'Erdmännchen leben in Gruppen. Während einige nach Nahrung suchen, halten andere Ausschau nach Gefahr.', food: 'Vor allem Insekten und andere Wirbellose' },
  lion: { name: 'Löwe', enclosureName: 'Löwengehege', latin: 'Panthera leo', region: 'Savannen und offene Wälder', climate: 'savanna', fence: 3, area: 80, plants: 1, water: 2, group: 2, price: 65, lifespan: [25, 35], adult: { w: 2, m: 2.5 }, reproduction: { attempts: 1, base: 10, maxBonus: 10, gestation: realDays(110), birthInterval: 20 * MONTH, litter: [1, 4] }, appeal: 38, release: 67, feed: 16, fact: 'Löwen leben in Rudeln. Ihre Mitglieder verteidigen gemeinsam ein Revier und jagen häufig zusammen.', food: 'Vor allem größere Huftiere' },
};
export const facilities = {
  keeper: { name: 'Tierpflege', action: 'Einstellen', cost: 450, description: 'Reinigt die Gehege automatisch. Lohn: 15 Zoogeld je echter Stunde.' },
};
export const plantLevels = ['Keine', 'Locker', 'Dicht'];
export const waterLevels = ['Keines', 'Tränke', 'Wasserbecken'];
export const enclosurePlans = {
  fox: { min: 3, max: 8, area: 80, fence: 'wood', basePrice: 480, perSlot: 150 },
  meerkat: { min: 4, max: 8, area: 80, fence: 'mesh', basePrice: 600, perSlot: 135 },
  lion: { min: 3, max: 6, area: 260, fence: 'steel', basePrice: 1850, perSlot: 480 },
};

function habitatEquipment(kind) {
  const info = species[kind];
  return { plants: info?.plants ?? 0, water: info?.water ?? 0 };
}
function penKind(zoo, pen) {
  return pen.kind ?? residents(zoo, pen.id)[0]?.kind ?? Object.keys(species).find(kind => species[kind].climate === pen.climate);
}

export const penName = (zoo, pen) => species[penKind(zoo, pen)].enclosureName;

export function newGame(now = Date.now()) {
  return { version: 3, cash: 2400, tokens: 64, time: 0, updated: now, earned: 0, releaseReputation: 0, breedingUpgrades: {}, pens: [], animals: [], log: [], nextId: 1, keeper: false, stands: [] };
}

export function loadGame(saved, now = Date.now()) {
  if (saved?.version === 3) {
    if (saved.breedingUpgrades && saved.pens.every(pen => pen.kind)) return saved;
    return { ...saved, breedingUpgrades: {}, pens: saved.pens.map(({ progress, target, ...pen }) => ({
      ...pen, kind: penKind(saved, pen),
    })), animals: saved.animals.map(animal => ({
      ...animal, genes: geneQuality(animal), carrier: animal.carrier ?? (animal.id % 10 === 1),
      ...(animal.sex === 'm' && animal.pen !== null && {
        nextAttempt: Math.max(saved.time, animal.born + adultAge(animal)) + MONTH / species[animal.kind].reproduction.attempts,
      }),
    })) };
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
        progress: 0,
        target: due === null ? null : Math.max(1, due - saved.time),
      }),
      condition: 100,
    })),
  }, now);
}

export function residents(zoo, id) {
  return zoo.animals.filter(animal => animal.pen === id);
}

function enclosureCapacity(pen, kind, count) {
  // Old saves keep their usable space as well as any already housed animals.
  return pen.capacity ?? Math.max(1, count, Math.floor(pen.area / species[kind].area));
}

export function enclosureInfo(zoo, pen) {
  const animals = residents(zoo, pen.id);
  const kind = penKind(zoo, pen);
  const capacity = enclosureCapacity(pen, kind, animals.length);
  return { kind, capacity, max: Math.max(capacity, enclosurePlans[kind].max) };
}

export function hasEnclosure(zoo, kind) {
  return zoo.pens.some(pen => penKind(zoo, pen) === kind) ||
    zoo.animals.some(animal => animal.kind === kind && animal.pen !== null);
}

export function canBuildEnclosure(zoo, animal) {
  return animal?.pen === null && Object.hasOwn(enclosurePlans, animal.kind) && !hasEnclosure(zoo, animal.kind);
}

export function enclosurePrice(kind, capacity) {
  if (!Object.hasOwn(enclosurePlans, kind)) return null;
  const plan = enclosurePlans[kind];
  if (!Number.isInteger(capacity) || capacity < plan.min || capacity > plan.max) return null;
  return plan.basePrice + (capacity - plan.min) * plan.perSlot;
}

export function enclosureUpgradePrice(zoo, pen, capacity) {
  const info = enclosureInfo(zoo, pen);
  if (!Number.isInteger(capacity) || capacity <= info.capacity || capacity > info.max) return null;
  return (capacity - info.capacity) * enclosurePlans[info.kind].perSlot;
}

export function stats(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  const reputation = zoo.releaseReputation + housed.reduce((sum, animal) => sum + animalAppeal(animal), 0);
  const guests = housed.length ? (12 + Math.floor(reputation * 1.4)) * (MONTH / HOUR) : 0;
  const feed = housed.reduce((sum, animal) => sum + species[animal.kind].feed, 0) * (MONTH / HOUR);
  const wages = 15 * Number(zoo.keeper) * (MONTH / HOUR);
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
    const weights = residents(zoo, pen.id).map(animal => {
      const happiness = satisfaction(zoo, animal).total / 100;
      return [animal.id, (happiness * pen.condition / 100) ** 3];
    });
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
  return { reputation, guests, tickets, sales, donations, donationsByAnimal, feed, wages,
    net: tickets + concessionRevenue + donations - feed - wages };
}

const ratio = (actual, need) => Math.min(100, Math.round(actual / need * 100));
const average = scores => Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);

export function satisfaction(zoo, animal) {
  const pen = zoo.pens.find(item => item.id === animal.pen);
  if (!pen) return null;
  const info = species[animal.kind];
  const count = residents(zoo, pen.id).length;
  const area = Math.floor(pen.area / count);
  const space = pen.capacity === undefined ?
    { score: ratio(area, info.area), detail: area + ' von ' + info.area + ' m² je Tier' } :
    { score: ratio(pen.capacity, count), detail: count + ' von ' + pen.capacity + ' Tierplätzen belegt' };
  const { plants, water } = habitatEquipment(animal.kind);
  const categories = [
    { label: 'Platz', ...space },
    { label: 'Bepflanzung', score: ratio(plants, info.plants), detail: plantLevels[plants] + ' · Bedarf: ' + plantLevels[info.plants] },
    { label: 'Wasser', score: ratio(water, info.water), detail: waterLevels[water] + ' · Bedarf: ' + waterLevels[info.water] },
    { label: 'Klima', score: pen.climate === info.climate ? 100 : 25, detail: climates[pen.climate].label + ' · Bedarf: ' + climates[info.climate].label },
    { label: 'Zaun', score: ratio(fences[pen.fence].strength, info.fence), detail: fences[pen.fence].label + ' · Bedarf: Stufe ' + info.fence },
    { label: 'Gruppe', score: ratio(count, info.group), detail: count + ' · mindestens ' + info.group + ' Tiere' },
    { label: 'Instandhaltung', score: Math.round(pen.condition), detail: Math.round(pen.condition) + ' % Gehegezustand' },
    { label: 'Pflege', score: (pen.clean ? 100 : 40) - (zoo.cash <= 0 ? 30 : 0), detail: pen.clean ? 'Gehege sauber' : 'Gehege reinigen' },
  ];
  return { total: average(categories.map(item => item.score)), categories };
}

export function penSatisfaction(zoo, id) {
  const animals = residents(zoo, id);
  return animals.length ? average(animals.map(animal => satisfaction(zoo, animal).total)) : null;
}

function log(zoo, message) {
  zoo.log.unshift({ message, time: zoo.time });
  zoo.log.length = Math.min(zoo.log.length, 20);
}

function addAnimal(zoo, kind, pen, sex, parents = null) {
  const info = species[kind];
  const id = zoo.nextId++;
  const span = info.lifespan[0] + Math.random() * (info.lifespan[1] - info.lifespan[0]);
  const traits = parents ? inheritTraits(...parents) : { genes: randomInt(35, 75), albino: false, carrier: Math.random() < 0.1 };
  const born = parents ? zoo.time : zoo.time - info.adult[sex] * DAY;
  const animal = { id, kind, pen, sex, bred: Boolean(parents), born, span, name: info.name + ' ' + id, ...traits,
    ...(parents && { parentNames: parents.map(parent => parent.name) }),
  };
  zoo.animals.push(animal);
  return animal;
}

function openEnclosure(zoo, config) {
  const pen = { ...config, id: zoo.nextId++, clean: true, cleaned: zoo.time, condition: 100 };
  zoo.pens.push(pen);
  log(zoo, penName(zoo, pen) + ' eröffnet.');
  return pen;
}

export function buildEnclosure(zoo, animalId, capacity) {
  const animal = zoo.animals.find(item => item.id === animalId);
  if (!canBuildEnclosure(zoo, animal)) return null;
  const { kind } = animal;
  const price = enclosurePrice(kind, capacity);
  if (price === null || zoo.cash < price) return null;
  const { area, fence } = enclosurePlans[kind];
  zoo.cash -= price;
  const pen = openEnclosure(zoo, { kind, capacity, area, fence, climate: species[kind].climate });
  assign(zoo, animalId, pen.id);
  return pen;
}

export function upgradeEnclosure(zoo, penId, capacity) {
  const pen = zoo.pens.find(item => item.id === penId);
  if (!pen) return false;
  const price = enclosureUpgradePrice(zoo, pen, capacity);
  if (price === null || zoo.cash < price) return false;
  const { kind } = enclosureInfo(zoo, pen);
  zoo.cash -= price;
  pen.kind = kind;
  pen.capacity = capacity;
  log(zoo, penName(zoo, pen) + ' bietet jetzt Platz für ' + capacity + ' Tiere.');
  return true;
}

export function demolish(zoo, id) {
  const index = zoo.pens.findIndex(pen => pen.id === id);
  if (index === -1 || residents(zoo, id).length > 0) return false;
  const [pen] = zoo.pens.splice(index, 1);
  log(zoo, penName(zoo, pen) + ' wurde abgerissen.');
  return true;
}

export function buy(zoo, kind, sex) {
  const info = species[kind];
  if (!Object.hasOwn(species, kind) || !['w', 'm'].includes(sex) || zoo.tokens < info.price) return false;
  zoo.tokens -= info.price;
  const animal = addAnimal(zoo, kind, null, sex);
  log(zoo, animal.name + ' wartet im Übergangslager.');
  return true;
}

export function canAssign(zoo, animal, pen) {
  if (!animal || !pen || animal.pen !== null) return false;
  if (penKind(zoo, pen) !== animal.kind) return false;
  const animals = residents(zoo, pen.id);
  const housedElsewhere = zoo.animals.some(item => item.kind === animal.kind && item.pen !== null && item.pen !== pen.id);
  return !housedElsewhere && animals.length < enclosureCapacity(pen, animal.kind, animals.length) &&
    (!animals.length || animals[0].kind === animal.kind);
}

export function assign(zoo, id, penId) {
  const animal = zoo.animals.find(item => item.id === id);
  const pen = zoo.pens.find(item => item.id === penId);
  if (!canAssign(zoo, animal, pen)) return false;
  if (!residents(zoo, pen.id).length) {
    pen.cleaned = zoo.time;
    pen.clean = true;
  }
  animal.pen = pen.id;
  if (animal.sex === 'm') animal.nextAttempt = Math.max(zoo.time, animal.born + adultAge(animal)) + MONTH / species[animal.kind].reproduction.attempts;
  log(zoo, animal.name + ' ist ins Gehege eingezogen.');
  return true;
}

export function moveToHolding(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || animal.pen === null) return false;
  animal.pen = null;
  delete animal.nextAttempt;
  log(zoo, animal.name + ' wurde ins Übergangslager gebracht.');
  return true;
}

export function release(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal?.bred || lifeStage(zoo, animal) === 'Jungtier' || (satisfaction(zoo, animal)?.total ?? 0) < 80) return false;
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.tokens += species[animal.kind].release;
  zoo.releaseReputation += Math.ceil(animalAppeal(animal) / 3);
  log(zoo, animal.name + ' wurde ausgewildert.');
  return true;
}

export function returnAnimal(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || animal.bred) return false;
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.tokens += species[animal.kind].price;
  log(zoo, animal.name + ' wurde an die Tiervermittlung zurückgegeben.');
  return true;
}

export function clean(zoo, id) {
  const pen = zoo.pens.find(item => item.id === id);
  if (!pen || pen.clean || zoo.cash < 20) return false;
  zoo.cash -= 20;
  pen.clean = true;
  pen.cleaned = zoo.time;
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

export function facility(zoo, key) {
  if (!Object.hasOwn(facilities, key) || zoo[key] || zoo.cash < facilities[key].cost) return false;
  zoo.cash -= facilities[key].cost;
  zoo[key] = true;
  log(zoo, 'Tierpflege eingestellt.');
  return true;
}

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const adultAge = animal => species[animal.kind].adult[animal.sex] * DAY;
export const geneQuality = animal => animal.genes ?? 50;
export const albinoContribution = animal => animal.albino ? 40 : animal.carrier ? 5 : 0;
export const albinoChance = (a, b) => albinoContribution(a) + albinoContribution(b);

export function animalAppeal(animal) {
  return species[animal.kind].appeal * (geneQuality(animal) / 50) * (animal.albino ? 1.5 : 1);
}

export function inheritTraits(mother, father) {
  const chance = albinoChance(mother, father);
  const albino = chance > 0 && Math.random() * 100 < chance;
  const albinoParents = [mother, father].filter(parent => parent.albino);
  const lower = Math.min(geneQuality(mother), geneQuality(father));
  const upper = Math.max(geneQuality(mother), geneQuality(father));
  let genes;
  if (albino && albinoParents.length === 0) {
    genes = Math.round((lower + upper) / 2) - randomInt(10, 20);
  } else if (albino && albinoParents.length === 1) {
    genes = geneQuality(albinoParents[0]) + randomInt(-2, 2);
  } else {
    const extension = Math.random() < 0.2 ? 5 : 0;
    genes = randomInt(Math.max(0, lower - extension), Math.min(100, upper + extension));
  }
  const carrier = albino || albinoParents.length > 0 || (chance > 0 && Math.random() < (chance === 10 ? 0.75 : 0.5));
  return { genes: Math.max(0, Math.min(100, genes)), albino, carrier, parents: [mother.id, father.id] };
}

export function lifeStage(zoo, animal) {
  const age = zoo.time - animal.born;
  return age < adultAge(animal) ? 'Jungtier' : age >= animal.span * DAY * 0.8 ? 'Senior' : 'Erwachsen';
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
  const bonus = zoo.breedingUpgrades[kind] ?? 0;
  return { base, zooBonus: zooBreedingBonus, bonus, maxBonus, chance: base + zooBreedingBonus + bonus,
    cost: bonus < maxBonus ? 250 * (1 + bonus / breedingUpgradeBonus) : null };
}

export function upgradeBreeding(zoo, pen) {
  if (!pen) return false;
  const kind = penKind(zoo, pen);
  const { cost, bonus } = breedingUpgrade(zoo, kind);
  if (cost === null || zoo.cash < cost) return false;
  zoo.cash -= cost;
  zoo.breedingUpgrades[kind] = bonus + breedingUpgradeBonus;
  return true;
}

export function setBreedingAutomation(pen, setting) {
  if (!pen || !['storeYoung', 'refillBreeders'].includes(setting)) return false;
  pen[setting] = !pen[setting];
  return true;
}

export function breeding(zoo, pen) {
  const animals = residents(zoo, pen.id);
  const kind = penKind(zoo, pen);
  if (!animals.length) return { rate: 0, message: 'Setze Tiere ins Gehege.' };
  if (!pen.storeYoung && animals.length >= enclosureCapacity(pen, kind, animals.length)) {
    return { rate: 0, message: 'Für Nachwuchs fehlt Platz.' };
  }
  if (animals.length < species[kind].group) return { rate: 0, message: 'Für Nachwuchs ist die Gruppe zu klein.' };
  const males = animals.filter(animal => animal.sex === 'm' && lifeStage(zoo, animal) === 'Erwachsen');
  const pairs = males.map(male => breedingPartners(zoo, male));
  if (!pairs.some(pair => pair.partners.length)) {
    return { rate: 0, message: pairs.some(pair => pair.familyOnly) ? 'Kein Zuchtpaar · Nur enge Familie im Gehege.' :
      'Für Nachwuchs brauchst du ein erwachsenes Weibchen und Männchen.' };
  }
  if (penSatisfaction(zoo, pen.id) < 55) return { rate: 0, message: 'Für Nachwuchs muss die Zufriedenheit mindestens 55 % betragen.' };
  if (!pairs.some(pair => pair.partners.some(female => readyToConceive(zoo, female)))) {
    return { rate: 0, message: 'Aktuell ist kein Weibchen zuchtbereit.' };
  }
  return { rate: breedingUpgrade(zoo, kind).chance / 100, message: 'Zuchtversuche laufen automatisch.' };
}

function refillBreeders(zoo, pen, kind) {
  const animals = residents(zoo, pen.id);
  const adults = animals.filter(animal => lifeStage(zoo, animal) === 'Erwachsen');
  const available = zoo.animals.filter(animal => animal.kind === kind && animal.pen === null &&
    lifeStage(zoo, animal) === 'Erwachsen').sort((a, b) => geneQuality(b) - geneQuality(a));
  const pool = [...adults, ...available];
  const missing = Math.max(0, species[kind].group - adults.length);
  const open = enclosureCapacity(pen, kind, animals.length) - animals.length;
  let best = null;
  for (const male of pool.filter(animal => animal.sex === 'm')) {
    for (const female of pool.filter(animal => animal.sex === 'w')) {
      if (closeFamily(male, female)) continue;
      const additions = [male, female].filter(animal => animal.pen === null);
      if (additions.length > open || (best && best.length <= additions.length)) continue;
      best = additions;
    }
  }
  if (!best || missing > open || missing > available.length) return;
  const remaining = available.filter(animal => !best.includes(animal));
  for (const animal of [...best, ...remaining.slice(0, Math.max(0, missing - best.length))]) assign(zoo, animal.id, pen.id);
}

function deliver(zoo, mother) {
  const { due, father } = mother.pregnancy;
  if (due > zoo.time) return;
  const pen = zoo.pens.find(item => item.id === mother.pen);
  const { reproduction } = species[mother.kind];
  const count = randomInt(...reproduction.litter);
  const destination = pen && !pen.storeYoung ? pen.id : null;
  for (let n = 0; n < count; n++) {
    const baby = addAnimal(zoo, mother.kind, destination, Math.random() < 0.5 ? 'w' : 'm', [mother, father]);
    baby.born = due;
  }
  delete mother.pregnancy;
  mother.recoveryUntil = due + reproduction.birthInterval - reproduction.gestation;
  log(zoo, mother.name + ' hat ' + count + ' Jungtiere bekommen' + (destination === null ? ' · im Übergangslager.' : '!'));
}

function advanceBreeding(zoo, pen) {
  const kind = penKind(zoo, pen);
  const { reproduction } = species[kind];
  const interval = MONTH / reproduction.attempts;
  const animals = residents(zoo, pen.id);
  if (pen.storeYoung) {
    for (const animal of animals.filter(animal => lifeStage(zoo, animal) === 'Jungtier')) moveToHolding(zoo, animal.id);
  }
  if (pen.refillBreeders) refillBreeders(zoo, pen, kind);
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
    const { id, name, genes, albino, carrier } = male;
    mother.pregnancy = { due: zoo.time + reproduction.gestation, father: { id, name, genes, albino, carrier } };
    log(zoo, mother.name + ' ist trächtig.');
  }
}

function simulate(zoo, delta) {
  const hadAnimals = zoo.animals.length > 0;
  const share = delta / MONTH;
  if (share) {
    const economy = stats(zoo);
    zoo.earned += economy.net * share;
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
  zoo.time += delta;
  zoo.animals = zoo.animals.filter(animal => {
    if (animal.pen === null) animal.born += Math.max(0, Math.min(delta, zoo.time - animal.born - adultAge(animal)));
    if (zoo.time - animal.born < animal.span * DAY) return true;
    log(zoo, animal.name + ' ist im hohen Alter gestorben.');
    return false;
  });
  if (hadAnimals && !zoo.animals.length) {
    const support = Math.max(0, species.fox.price * 2 - zoo.tokens);
    const construction = Math.max(0, enclosurePrice('fox', enclosurePlans.fox.min) - zoo.cash);
    zoo.tokens += support;
    zoo.cash += construction;
    if (support || construction) log(zoo, 'Dein Zoo hat Starthilfe für eine neue Fuchsgruppe erhalten.');
  }
  for (const animal of [...zoo.animals]) {
    if (animal.pregnancy) deliver(zoo, animal);
  }
  for (const pen of zoo.pens) {
    const animals = residents(zoo, pen.id);
    if (zoo.keeper || !animals.length) pen.cleaned = zoo.time;
    pen.clean = zoo.time - pen.cleaned < 2 * DAY;
    advanceBreeding(zoo, pen);
  }
}

export function advance(zoo, elapsed) {
  while (elapsed > 0) {
    const step = Math.min(elapsed, HOUR / 60);
    simulate(zoo, step);
    elapsed -= step;
  }
  simulate(zoo, 0);
}

export function tick(zoo, now = Date.now()) {
  const elapsed = Math.max(0, now - zoo.updated);
  zoo.updated = Math.max(now, zoo.updated);
  advance(zoo, Math.min(DAY, elapsed));
  if (elapsed > DAY) log(zoo, 'Winterpause beendet. Während der Pause stand der Zoo still.');
  return elapsed > DAY;
}
