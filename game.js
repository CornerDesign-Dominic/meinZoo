export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const MONTH = HOUR * 2;
const visitorsPerStand = 1000;
const monthlyWear = 3;
export const concessions = {
  drinks: { name: 'Getränkestand', label: 'Getränke', demand: 0.5, price: 2, cost: 450 },
  food: { name: 'Essensstand', label: 'Essen', demand: 0.25, price: 4, cost: 550 },
  merch: { name: 'Souvenirshop', label: 'Merch', demand: 0.1, price: 6, cost: 700 },
};

export const climates = {
  forest: { label: 'Gemäßigt', cost: 0 },
  dry: { label: 'Trocken', cost: 140 },
  savanna: { label: 'Savanne', cost: 240 },
};
export const fences = {
  wood: { label: 'Holzzaun', cost: 0, strength: 1 },
  mesh: { label: 'Gitterzaun', cost: 160, strength: 2 },
  steel: { label: 'Stahlzaun', cost: 340, strength: 3 },
};
export const species = {
  fox: { name: 'Rotfuchs', latin: 'Vulpes vulpes', region: 'Wald & offene Landschaften', climate: 'forest', fence: 1, area: 25, plants: 2, water: 1, group: 2, price: 24, lifespan: [12, 16], adult: 1, breed: 2, appeal: 10, release: 25, feed: 5, fact: 'Rotfüchse nutzen ihr feines Gehör, um kleine Beutetiere unter Gras oder Schnee aufzuspüren.', food: 'Kleinsäuger, Insekten und Früchte' },
  meerkat: { name: 'Erdmännchen', latin: 'Suricata suricatta', region: 'Trockengebiete im südlichen Afrika', climate: 'dry', fence: 2, area: 15, plants: 1, water: 1, group: 3, price: 18, lifespan: [8, 12], adult: 0.75, breed: 1.5, appeal: 8, release: 19, feed: 3, fact: 'Erdmännchen leben in Gruppen. Während einige nach Nahrung suchen, halten andere Ausschau nach Gefahr.', food: 'Vor allem Insekten und andere Wirbellose' },
  lion: { name: 'Löwe', latin: 'Panthera leo', region: 'Savannen und offene Wälder', climate: 'savanna', fence: 3, area: 80, plants: 1, water: 2, group: 2, price: 65, lifespan: [25, 35], adult: 3, breed: 4, appeal: 38, release: 67, feed: 16, fact: 'Löwen leben in Rudeln. Ihre Mitglieder verteidigen gemeinsam ein Revier und jagen häufig zusammen.', food: 'Vor allem größere Huftiere' },
};
export const facilities = {
  keeper: { name: 'Tierpflege', action: 'Einstellen', cost: 450, description: 'Reinigt die Gehege automatisch. Lohn: 15 Zoogeld je echter Stunde.' },
};
export const plantLevels = ['Keine', 'Locker', 'Dicht'];
export const waterLevels = ['Keines', 'Tränke', 'Wasserbecken'];
export const enclosureArea = { min: 50, max: 500, step: 10 };
export const defaultConfig = { climate: 'forest', area: 80, fence: 'wood' };
export const enclosurePlans = {
  fox: { min: 3, max: 8, area: 80, fence: 'wood', basePrice: 480, perSlot: 150 },
  meerkat: { min: 4, max: 8, area: 80, fence: 'mesh', basePrice: 600, perSlot: 135 },
  lion: { min: 3, max: 6, area: 260, fence: 'steel', basePrice: 1850, perSlot: 480 },
};

export function habitatEquipment(kind) {
  const info = species[kind];
  return { plants: info?.plants ?? 0, water: info?.water ?? 0 };
}
const habitatNames = { forest: 'Waldgehege', dry: 'Trockengehege', savanna: 'Savannengehege' };
export const penName = pen => habitatNames[pen.climate] + ' ' + pen.id;
export const penArt = pen => Object.keys(species).find(kind => species[kind].climate === pen.climate);

export function newGame(now = Date.now()) {
  return { version: 3, cash: 2400, tokens: 64, time: 0, updated: now, earned: 0, releaseReputation: 0, firstBirth: false, pens: [], animals: [], log: [], nextId: 1, keeper: false, stands: [] };
}

export function loadGame(saved, now = Date.now()) {
  if (saved?.version === 3) return saved;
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
  return {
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
  };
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
  const kind = pen.kind ?? animals[0]?.kind ?? penArt(pen);
  const capacity = enclosureCapacity(pen, kind, animals.length);
  return { kind, capacity, max: Math.max(capacity, enclosurePlans[kind].max) };
}

export function hasEnclosure(zoo, kind) {
  return zoo.pens.some(pen => pen.kind === kind) ||
    zoo.animals.some(animal => animal.kind === kind && animal.pen !== null);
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
  // An empty former multi-purpose enclosure cannot duplicate a dedicated enclosure.
  if (!pen.kind && !residents(zoo, pen.id).length && hasEnclosure(zoo, info.kind)) return null;
  return (capacity - info.capacity) * enclosurePlans[info.kind].perSlot;
}

export function stats(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  const reputation = zoo.releaseReputation + housed.reduce((sum, animal) => sum + species[animal.kind].appeal, 0);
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

function addAnimal(zoo, kind, pen, sex, adult) {
  const info = species[kind];
  const id = zoo.nextId++;
  const span = info.lifespan[0] + Math.random() * (info.lifespan[1] - info.lifespan[0]);
  const animal = { id, kind, pen, sex, bred: !adult, born: zoo.time - (adult ? info.adult * DAY : 0), span, name: info.name + ' ' + id };
  zoo.animals.push(animal);
  return animal;
}

export function stepArea(area, direction) {
  const { min, max, step } = enclosureArea;
  const next = direction > 0 ? (Math.floor(area / step) + 1) * step : (Math.ceil(area / step) - 1) * step;
  return Math.max(min, Math.min(max, next));
}

function validConfig(config, previous) {
  const { min, max, step } = enclosureArea;
  const validArea = Number.isInteger(config.area) && config.area >= min && config.area <= max &&
    (config.area % step === 0 || config.area === previous?.area);
  return Object.hasOwn(climates, config.climate) && validArea &&
    Object.hasOwn(fences, config.fence);
}

export function configPrice(config, previous) {
  if (!validConfig(config, previous)) return null;
  const prices = item => [item.area * 6, climates[item.climate].cost, fences[item.fence].cost];
  const before = previous ? prices(previous) : prices({ climate: 'forest', area: 0, fence: 'wood' });
  return prices(config).reduce((sum, value, index) => sum + Math.max(0, value - before[index]), 0);
}

export function build(zoo, config, id = null) {
  const pen = id === null ? null : zoo.pens.find(item => item.id === id);
  if (id !== null && !pen) return false;
  if (pen?.kind) return false;
  const price = configPrice(config, pen);
  if (price === null || zoo.cash < price) return false;
  if (pen && residents(zoo, id).length > Math.floor(config.area / 10)) return false;
  zoo.cash -= price;
  const { climate, area, fence } = config;
  if (pen) {
    Object.assign(pen, { climate, area, fence });
    log(zoo, penName(pen) + ' wurde angepasst.');
  } else {
    openEnclosure(zoo, { climate, area, fence });
  }
  return true;
}

function openEnclosure(zoo, config) {
  const pen = { ...config, id: zoo.nextId++, clean: true, cleaned: zoo.time, condition: 100, progress: 0, target: null };
  zoo.pens.push(pen);
  log(zoo, penName(pen) + ' eröffnet.');
  return pen;
}

export function buildEnclosure(zoo, kind, capacity) {
  const price = enclosurePrice(kind, capacity);
  if (price === null || zoo.cash < price || hasEnclosure(zoo, kind)) return null;
  const { area, fence } = enclosurePlans[kind];
  zoo.cash -= price;
  return openEnclosure(zoo, { kind, capacity, area, fence, climate: species[kind].climate });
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
  log(zoo, penName(pen) + ' bietet jetzt Platz für ' + capacity + ' Tiere.');
  return true;
}

export function demolish(zoo, id) {
  const index = zoo.pens.findIndex(pen => pen.id === id);
  if (index === -1 || residents(zoo, id).length > 0) return false;
  const [pen] = zoo.pens.splice(index, 1);
  log(zoo, penName(pen) + ' wurde abgerissen.');
  return true;
}

export function buy(zoo, kind, sex) {
  const info = species[kind];
  if (!Object.hasOwn(species, kind) || !['w', 'm'].includes(sex) || zoo.tokens < info.price) return false;
  zoo.tokens -= info.price;
  const animal = addAnimal(zoo, kind, null, sex, true);
  log(zoo, animal.name + ' wartet im Übergangslager.');
  return true;
}

export function canAssign(zoo, animal, pen) {
  if (!animal || !pen || animal.pen !== null) return false;
  if (pen.kind && pen.kind !== animal.kind) return false;
  const animals = residents(zoo, pen.id);
  const housedElsewhere = zoo.pens.some(item => item.kind === animal.kind && item.id !== pen.id) ||
    zoo.animals.some(item => item.kind === animal.kind && item.pen !== null && item.pen !== pen.id);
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
  log(zoo, animal.name + ' ist ins Gehege eingezogen.');
  return true;
}

export function moveToHolding(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal || animal.pen === null) return false;
  animal.pen = null;
  log(zoo, animal.name + ' wurde ins Übergangslager gebracht.');
  return true;
}

export function release(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal?.bred || lifeStage(zoo, animal) === 'Jungtier' || (satisfaction(zoo, animal)?.total ?? 0) < 80) return false;
  zoo.animals = zoo.animals.filter(item => item.id !== id);
  zoo.tokens += species[animal.kind].release;
  zoo.releaseReputation += Math.ceil(species[animal.kind].appeal / 3);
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

export function lifeStage(zoo, animal) {
  const age = (zoo.time - animal.born) / DAY;
  return age < species[animal.kind].adult ? 'Jungtier' : age >= animal.span * 0.8 ? 'Senior' : 'Erwachsen';
}

export function breeding(zoo, pen) {
  const animals = residents(zoo, pen.id);
  if (!animals.length) return { rate: 0, message: 'Setze Tiere ins Gehege.' };
  const info = species[animals[0].kind];
  if (animals.length >= enclosureCapacity(pen, animals[0].kind, animals.length)) return { rate: 0, message: 'Für Nachwuchs fehlt Platz.' };
  if (animals.length < info.group) return { rate: 0, message: 'Für Nachwuchs ist die Gruppe zu klein.' };
  const adults = animals.filter(animal => lifeStage(zoo, animal) === 'Erwachsen');
  if (!adults.some(a => a.sex === 'm') || !adults.some(a => a.sex === 'w')) return { rate: 0, message: 'Für Nachwuchs brauchst du ein erwachsenes Weibchen und Männchen.' };
  const score = penSatisfaction(zoo, pen.id);
  if (score < 55) return { rate: 0, message: 'Für Nachwuchs muss die Zufriedenheit mindestens 55 % betragen.' };
  return { rate: (score / 100) ** 3, message: score >= 90 ? 'Gute Chancen auf Nachwuchs' : 'Nachwuchs möglich' };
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
  for (const pen of zoo.pens) {
    const animals = residents(zoo, pen.id);
    if (zoo.keeper || !animals.length) pen.cleaned = zoo.time;
    pen.clean = zoo.time - pen.cleaned < 2 * DAY;
    const { rate } = breeding(zoo, pen);
    if (!rate) {
      pen.progress = 0;
      pen.target = null;
      continue;
    }
    const kind = animals[0].kind;
    pen.target ??= zoo.firstBirth ? species[kind].breed * DAY * (0.75 + Math.random() * 0.5) : 90000;
    pen.progress += delta * rate;
    if (pen.progress < pen.target) continue;
    const baby = addAnimal(zoo, kind, pen.id, Math.random() < 0.5 ? 'w' : 'm', false);
    zoo.firstBirth = true;
    pen.progress = 0;
    pen.target = species[kind].breed * DAY * (0.75 + Math.random() * 0.5);
    log(zoo, baby.name + ' wurde geboren!');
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
