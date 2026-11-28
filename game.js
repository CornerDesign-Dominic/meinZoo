export const HOUR = 3600000;
export const DAY = HOUR * 24;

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
  kiosk: { name: 'Imbissstand', action: 'Bauen', cost: 550, description: 'Bringt pro Gast 1 zusätzliches Zoogeld je echter Stunde.' },
};
export const plantLevels = ['Keine', 'Locker', 'Dicht'];
export const waterLevels = ['Keines', 'Tränke', 'Wasserbecken'];
export const sizes = [50, 75, 100, 150, 200, 300, 500];
export const defaultConfig = { climate: 'forest', area: 75, fence: 'wood', plants: 2, water: 1 };
const habitatNames = { forest: 'Waldgehege', dry: 'Trockengehege', savanna: 'Savannengehege' };
export const penName = pen => habitatNames[pen.climate] + ' ' + pen.id;
export const penArt = pen => Object.keys(species).find(kind => species[kind].climate === pen.climate);

export function newGame(now = Date.now()) {
  return { version: 2, cash: 2400, tokens: 64, time: 0, updated: now, earned: 0, releaseReputation: 0, firstBirth: false, pens: [], animals: [], log: [], nextId: 1, keeper: false, kiosk: false };
}

export function loadGame(saved, now = Date.now()) {
  if (saved?.version === 2) return saved;
  if (saved?.version !== 1) return newGame(now);
  return {
    ...saved,
    version: 2,
    pens: saved.pens.map(({ kind, due, ...pen }) => {
      const info = species[kind];
      return {
        ...pen,
        climate: info.climate,
        area: { fox: 100, meerkat: 150, lion: 500 }[kind],
        fence: { fox: 'wood', meerkat: 'mesh', lion: 'steel' }[kind],
        plants: info.plants,
        water: info.water,
        progress: 0,
        target: due === null ? null : Math.max(1, due - saved.time),
      };
    }),
  };
}

export function residents(zoo, id) {
  return zoo.animals.filter(animal => animal.pen === id);
}

export function stats(zoo) {
  const housed = zoo.animals.filter(animal => animal.pen !== null);
  const reputation = zoo.releaseReputation + housed.reduce((sum, animal) => sum + species[animal.kind].appeal, 0);
  const guests = housed.length ? 12 + Math.floor(reputation * 1.4) : 0;
  const feed = housed.reduce((sum, animal) => sum + species[animal.kind].feed, 0);
  return { reputation, guests, net: guests * (3 + Number(zoo.kiosk)) - feed - 15 * Number(zoo.keeper) };
}

const ratio = (actual, need) => Math.min(100, Math.round(actual / need * 100));
const average = scores => Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);

export function satisfaction(zoo, animal) {
  const pen = zoo.pens.find(item => item.id === animal.pen);
  if (!pen) return null;
  const info = species[animal.kind];
  const count = residents(zoo, pen.id).length;
  const area = Math.floor(pen.area / count);
  const categories = [
    { label: 'Platz', score: ratio(area, info.area), detail: area + ' von ' + info.area + ' m² je Tier' },
    { label: 'Bepflanzung', score: ratio(pen.plants, info.plants), detail: plantLevels[pen.plants] + ' · Bedarf: ' + plantLevels[info.plants] },
    { label: 'Wasser', score: ratio(pen.water, info.water), detail: waterLevels[pen.water] + ' · Bedarf: ' + waterLevels[info.water] },
    { label: 'Klima', score: pen.climate === info.climate ? 100 : 25, detail: climates[pen.climate].label + ' · Bedarf: ' + climates[info.climate].label },
    { label: 'Zaun', score: ratio(fences[pen.fence].strength, info.fence), detail: fences[pen.fence].label + ' · Bedarf: Stufe ' + info.fence },
    { label: 'Gruppe', score: ratio(count, info.group), detail: count + ' · mindestens ' + info.group + ' Tiere' },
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

function validConfig(config) {
  return Object.hasOwn(climates, config.climate) && sizes.includes(config.area) &&
    Object.hasOwn(fences, config.fence) && Object.hasOwn(plantLevels, config.plants) &&
    Number.isInteger(config.plants) && Number.isInteger(config.water) && config.water >= 0 && config.water < waterLevels.length;
}

export function configPrice(config, previous) {
  if (!validConfig(config)) return null;
  const prices = item => [item.area * 6, climates[item.climate].cost, fences[item.fence].cost, item.plants * 65, item.water * 70];
  const before = previous ? prices(previous) : prices({ climate: 'forest', area: 0, fence: 'wood', plants: 0, water: 0 });
  return prices(config).reduce((sum, value, index) => sum + Math.max(0, value - before[index]), 0);
}

export function build(zoo, config, id = null) {
  const pen = id === null ? null : zoo.pens.find(item => item.id === id);
  if (id !== null && !pen) return false;
  const price = configPrice(config, pen);
  if (price === null || zoo.cash < price) return false;
  if (pen && residents(zoo, id).length > Math.floor(config.area / 10)) return false;
  zoo.cash -= price;
  if (pen) {
    Object.assign(pen, config);
    log(zoo, penName(pen) + ' wurde angepasst.');
  } else {
    const newPen = { ...config, id: zoo.nextId++, clean: true, cleaned: zoo.time, progress: 0, target: null };
    zoo.pens.push(newPen);
    log(zoo, penName(newPen) + ' eröffnet.');
  }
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
  const animals = residents(zoo, pen.id);
  return animals.length < Math.floor(pen.area / 10) && (!animals.length || animals[0].kind === animal.kind);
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

export function facility(zoo, key) {
  if (!Object.hasOwn(facilities, key) || zoo[key] || zoo.cash < facilities[key].cost) return false;
  zoo.cash -= facilities[key].cost;
  zoo[key] = true;
  log(zoo, key === 'keeper' ? 'Tierpflege eingestellt.' : 'Imbissstand eröffnet.');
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
  if ((animals.length + 1) * info.area > pen.area) return { rate: 0, message: 'Für Nachwuchs fehlt Platz.' };
  if (animals.length < info.group) return { rate: 0, message: 'Für Nachwuchs ist die Gruppe zu klein.' };
  const adults = animals.filter(animal => lifeStage(zoo, animal) === 'Erwachsen');
  if (!adults.some(a => a.sex === 'm') || !adults.some(a => a.sex === 'w')) return { rate: 0, message: 'Für Nachwuchs brauchst du ein erwachsenes Weibchen und Männchen.' };
  const score = penSatisfaction(zoo, pen.id);
  if (score < 55) return { rate: 0, message: 'Für Nachwuchs muss die Zufriedenheit mindestens 55 % betragen.' };
  return { rate: (score / 100) ** 3, message: score >= 90 ? 'Gute Chancen auf Nachwuchs' : 'Nachwuchs möglich' };
}

function simulate(zoo, delta) {
  const hadAnimals = zoo.animals.length > 0;
  zoo.earned += stats(zoo).net * delta / HOUR;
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
    const construction = Math.max(0, configPrice(defaultConfig) - zoo.cash);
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

export function tick(zoo, now = Date.now()) {
  let elapsed = Math.min(DAY, Math.max(0, now - zoo.updated));
  zoo.updated = Math.max(now, zoo.updated);
  while (elapsed > 0) {
    const step = Math.min(elapsed, HOUR);
    simulate(zoo, step);
    elapsed -= step;
  }
  simulate(zoo, 0);
}
