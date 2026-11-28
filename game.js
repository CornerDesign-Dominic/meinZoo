export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const species = {
  fox: { name: 'Rotfuchs', latin: 'Vulpes vulpes', habitat: 'Waldgehege', region: 'Wald & offene Landschaften', group: 2, capacity: 4, habitatCost: 650, price: 24, lifespan: [12, 16], adult: 1, breed: 2, appeal: 10, release: 25, feed: 5, fact: 'Rotfüchse nutzen ihr feines Gehör, um kleine Beutetiere unter Gras oder Schnee aufzuspüren.', food: 'Kleinsäuger, Insekten und Früchte' },
  meerkat: { name: 'Erdmännchen', latin: 'Suricata suricatta', habitat: 'Trockengehege', region: 'Trockengebiete im südlichen Afrika', group: 3, capacity: 7, habitatCost: 850, price: 18, lifespan: [8, 12], adult: 0.75, breed: 1.5, appeal: 8, release: 19, feed: 3, fact: 'Erdmännchen leben in Gruppen. Während einige nach Nahrung suchen, halten andere Ausschau nach Gefahr.', food: 'Vor allem Insekten und andere Wirbellose' },
  lion: { name: 'Löwe', latin: 'Panthera leo', habitat: 'Savannengehege', region: 'Savannen und offene Wälder', group: 2, capacity: 5, habitatCost: 1800, price: 65, lifespan: [25, 35], adult: 3, breed: 4, appeal: 38, release: 67, feed: 16, fact: 'Löwen leben in Rudeln. Ihre Mitglieder verteidigen gemeinsam ein Revier und jagen häufig zusammen.', food: 'Vor allem größere Huftiere' },
};
export const facilities = {
  keeper: { name: 'Tierpflege einstellen', cost: 450, description: 'Verbessert die Gehegepflege. Lohn: 15 Zoogeld je echter Stunde.' },
  kiosk: { name: 'Imbissstand bauen', cost: 550, description: 'Bringt je Gast 1 zusätzliches Zoogeld pro echter Stunde.' },
};

export function newGame(now = Date.now()) {
  return { version: 1, cash: 2400, tokens: 64, time: 0, updated: now, earned: 0, releaseReputation: 0, firstBirth: false, pens: [], animals: [], log: [], nextId: 1, keeper: false, kiosk: false };
}

export function stats(zoo) {
  const reputation = zoo.releaseReputation + zoo.animals.reduce((sum, animal) => sum + species[animal.kind].appeal, 0);
  const guests = zoo.animals.length ? 12 + Math.floor(reputation * 1.4) : 0;
  const feed = zoo.animals.reduce((sum, animal) => sum + species[animal.kind].feed, 0);
  return { reputation, guests, net: guests * (3 + Number(zoo.kiosk)) - feed - 15 * Number(zoo.keeper) };
}

export function health(zoo, pen) {
  const residents = zoo.animals.filter(animal => animal.pen === pen.id);
  if (!residents.length) return 100;
  return Math.max(0, 100 - (residents.length < species[pen.kind].group ? 15 : 0) - (pen.clean ? 0 : 30) - (zoo.cash <= 0 ? 30 : 0));
}

function log(zoo, message) {
  zoo.log.unshift({ message, time: zoo.time });
  zoo.log.length = Math.min(zoo.log.length, 20);
}

function addAnimal(zoo, pen, sex, adult) {
  const info = species[pen.kind];
  const id = zoo.nextId++;
  const span = info.lifespan[0] + Math.random() * (info.lifespan[1] - info.lifespan[0]);
  const animal = { id, kind: pen.kind, pen: pen.id, sex, bred: !adult, born: zoo.time - (adult ? info.adult * DAY : 0), span, name: info.name + ' ' + id };
  zoo.animals.push(animal);
  return animal;
}

export function build(zoo, kind) {
  const info = species[kind];
  if (!info || zoo.cash < info.habitatCost) return false;
  zoo.cash -= info.habitatCost;
  zoo.pens.push({ id: zoo.nextId++, kind, clean: true, cleaned: zoo.time, due: null });
  log(zoo, info.habitat + ' eröffnet.');
  return true;
}

export function buy(zoo, penId, sex) {
  const pen = zoo.pens.find(item => item.id === penId);
  if (!pen || !['w', 'm'].includes(sex)) return false;
  const info = species[pen.kind];
  if (zoo.tokens < info.price || zoo.animals.filter(a => a.pen === pen.id).length >= info.capacity) return false;
  if (!zoo.animals.some(animal => animal.pen === pen.id)) pen.cleaned = zoo.time;
  zoo.tokens -= info.price;
  const animal = addAnimal(zoo, pen, sex, true);
  log(zoo, animal.name + ' ist eingezogen.');
  tick(zoo, zoo.updated);
  return true;
}

export function release(zoo, id) {
  const animal = zoo.animals.find(item => item.id === id);
  if (!animal?.bred || zoo.time - animal.born < species[animal.kind].adult * DAY) return false;
  const pen = zoo.pens.find(item => item.id === animal.pen);
  if (health(zoo, pen) < 80) return false;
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
  const item = facilities[key];
  if (!item || zoo[key] || zoo.cash < item.cost) return false;
  zoo.cash -= item.cost;
  zoo[key] = true;
  log(zoo, key === 'keeper' ? 'Tierpflege eingestellt.' : 'Imbissstand eröffnet.');
  return true;
}

function simulate(zoo, delta) {
  zoo.earned += stats(zoo).net * delta / HOUR;
  const value = Math.trunc(zoo.earned);
  zoo.earned -= value;
  zoo.cash = Math.max(0, zoo.cash + value);
  zoo.time += delta;
  const hadAnimals = zoo.animals.length > 0;
  zoo.animals = zoo.animals.filter(animal => {
    if (zoo.time - animal.born < animal.span * DAY) return true;
    log(zoo, animal.name + ' ist im hohen Alter gestorben.');
    return false;
  });
  if (hadAnimals && !zoo.animals.length) {
    const support = Math.max(0, species.fox.price * 2 - zoo.tokens);
    const construction = zoo.pens.some(pen => pen.kind === 'fox') ? 0 : Math.max(0, species.fox.habitatCost - zoo.cash);
    zoo.tokens += support;
    zoo.cash += construction;
    if (support || construction) log(zoo, 'Dein Zoo hat Starthilfe für eine neue Fuchsgruppe erhalten.');
  }
  for (const pen of zoo.pens) {
    const info = species[pen.kind];
    const residents = zoo.animals.filter(animal => animal.pen === pen.id);
    if (zoo.keeper) pen.cleaned = zoo.time;
    pen.clean = !residents.length || zoo.time - pen.cleaned < 2 * DAY;
    const adults = residents.filter(animal => zoo.time - animal.born >= info.adult * DAY);
    const eligible = residents.length >= info.group && residents.length < info.capacity && health(zoo, pen) >= 85 && adults.some(a => a.sex === 'm') && adults.some(a => a.sex === 'w');
    if (!eligible) {
      pen.due = null;
      continue;
    }
    pen.due ??= zoo.time + (zoo.firstBirth ? info.breed * DAY : 90000);
    if (zoo.time < pen.due) continue;
    const baby = addAnimal(zoo, pen, Math.random() < 0.5 ? 'w' : 'm', false);
    zoo.firstBirth = true;
    pen.due = zoo.time + info.breed * DAY;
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

export function lifeStage(zoo, animal) {
  const age = (zoo.time - animal.born) / DAY;
  return age < species[animal.kind].adult ? 'Jungtier' : age >= animal.span * 0.8 ? 'Senior' : 'Erwachsen';
}
