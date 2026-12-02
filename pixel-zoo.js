import { lifeStage, animalAppeal, species } from './game.js';
import { escapeText } from './zoo-view.js';
import { meerkatPlace } from './meerkat-habitat.js';

const habitats = {
  lion: { scale: 1.23, spots: [[52, 73], [68, 79], [30, 79], [80, 73], [21, 82], [45, 82]] },
  fox: { scale: .67, spots: [[52, 81], [65, 78], [41, 81], [58, 85], [27, 82], [74, 85], [34, 86], [82, 80]] },
};
const poseCycle = 54;
export const entranceDesigns = {
  lion: { label: 'Holzkasse mit Löwenstatue', cashier: { x: 53.5, y: 70.7, size: 19 } },
  fox: { label: 'Grüne Kasse mit Fuchsrelief', cashier: { x: 44.1, y: 70.5, size: 19 } },
  meerkat: { label: 'Sandsteinkasse mit Erdmännchen', cashier: { x: 51.3, y: 71.4, size: 19 } },
};

export const activeEntranceDesign = design => Object.hasOwn(entranceDesigns, design) ? design : 'lion';

const asset = name => './assets/pixel-' + name + '.webp';

function sprite(name, count, { x, y, size }, extra = '') {
  const frames = Array.from({ length: count }, (_, frame) =>
    '<img src="' + asset(name + '-' + frame) + '" alt="" draggable="false">').join('');
  return '<span class="pixel-sprite ' + extra + '" style="--x:' + x + '%;--y:' + y +
    '%;--size:' + size + '%" aria-hidden="true">' + frames + '</span>';
}

function animalAppearance(animal, young) {
  if (animal.kind !== 'lion') return animal.kind;
  return young ? 'lion-cub' : animal.sex === 'w' ? 'lioness' : 'lion';
}

export function pixelPortrait(zoo, animal, { showHabitat = true } = {}) {
  const young = lifeStage(zoo, animal) === 'Jungtier';
  const appearance = animalAppearance(animal, young);
  const habitat = showHabitat ? '<img class="portrait-habitat" src="' + asset(animal.kind) + '" alt="">' : '';
  return '<span class="detail-portrait" aria-hidden="true">' + habitat +
    '<img class="portrait-animal' + (animal.albino ? ' animal-albino' : '') + '" src="' + asset(appearance + '-pose-0') + '" alt=""></span>';
}

function habitatAnimals(kind, residents, zoo, interactive) {
  const habitat = habitats[kind];
  const meerkats = kind === 'meerkat';
  if (!residents.length || (!habitat && !meerkats)) return '';
  const elapsed = Date.now() / 1000;
  const positions = residents.map((animal, index) => {
    if (meerkats) return { animal, ...meerkatPlace(index, residents.length) };
    // The first places are near the clearings. Older large saves can use the rest of the ground.
    const [x, y] = habitat.spots[index] ?? [
      18 + ((index * 17) % 65), 76 + Math.floor((index - habitat.spots.length) / 5) % 9,
    ];
    return { animal, x, y };
  });
  if (!meerkats) positions.sort((a, b) => a.y - b.y);
  return positions.map(({ animal, x, y, facing, pose }) => {
    const young = lifeStage(zoo, animal) === 'Jungtier';
    const appearance = animalAppearance(animal, young);
    const depth = .8 + (y - 70) * .012;
    const ageScale = young ? .64 : 1;
    const scale = meerkats ? '--age-scale:' + ageScale + ';--depth-scale:' + (.8 + (y - 32) * .005) +
      ';--facing:' + facing + ';z-index:' + Math.round(y * 10) : '--animal-scale:' + (habitat.scale * depth * ageScale).toFixed(3);
    const offset = -((elapsed + animal.id * 7.1) % poseCycle);
    const tag = interactive ? 'button' : 'span';
    const action = interactive ? ' type="button" data-open="animal" data-id="' + animal.id +
      '" aria-label="' + escapeText(animal.name) + ' ansehen"' : '';
    const poseAttribute = meerkats ? ' data-pose="' + pose + '"' : '';
    return '<' + tag + ' class="pixel-resident" data-animal-id="' + animal.id + '"' + action + poseAttribute +
      ' style="--x:' + x + '%;--y:' + y + '%;' + scale + ';--pose-cycle:' + poseCycle +
      's;--pose-offset:' + offset.toFixed(1) + 's">' +
      sprite(appearance + '-pose', 3, { x: 50, y: 100, size: 100 }, 'pixel-animal' + (animal.albino ? ' animal-albino' : '')) + '</' + tag + '>';
  }).join('');
}

export function pixelScene(kind, residents = [], zoo = null, interactive = false) {
  const animals = habitatAnimals(kind, residents, zoo, interactive);
  if (kind === 'meerkat') {
    const painting = asset('meerkat-habitat');
    return '<span class="pixel-art meerkat-habitat" data-meerkat-count="' + residents.length + '">' +
      '<img class="pixel-painting meerkat-background" src="' + painting + '" alt="" draggable="false">' + animals +
      '<img class="pixel-painting meerkat-glass" src="' + painting + '" alt="" draggable="false"></span>';
  }
  return '<span class="pixel-art"><img class="pixel-painting" src="' + asset(kind) + '" alt="" draggable="false">' +
    animals + '</span>';
}

export function entranceScene(design) {
  const key = activeEntranceDesign(design);
  return '<span class="pixel-art"><img class="pixel-painting" src="' + asset('entrance-' + key) + '" alt="" draggable="false">' +
    sprite('cashier', 3, entranceDesigns[key].cashier, 'pixel-cashier') + '</span>';
}

export const standDesigns = {
  merch: {
    plush: { label: 'Plüschtierbude', menu: 'Kuscheltiere aus dem Zoo', hatch: [28, 51, 44, 24], vendor: 'woman' },
    balloons: { label: 'Ballonbude', menu: 'Bunte Luftballons und Tierballons', hatch: [27, 45, 45, 27], vendor: 'man' },
  },
  drinks: {
    lemonade: { label: 'Limonadenstand', menu: 'Zitronenlimonade und Zitronenwasser', hatch: [24, 39, 50, 29], vendor: 'woman' },
    coffee: { label: 'Kaffee & Kakao', menu: 'Kaffee, Espresso und heißer Kakao', hatch: [33, 50, 37, 21], vendor: 'man' },
  },
  food: {
    bakery: { label: 'Brezelbude', menu: 'Brezeln und frische Brötchen', hatch: [33, 51, 34, 21], vendor: 'woman' },
    grill: { label: 'Bratwurst & Pommes', menu: 'Bratwurst vom Grill und Pommes', hatch: [28, 49, 39, 24], vendor: 'man' },
  },
};

const previousAlternatives = { drinks: 'coffee', food: 'grill' };

export function activeStandDesign(stand) {
  const designs = standDesigns[stand.kind];
  if (Object.hasOwn(designs, stand.design)) return stand.design;
  return (stand.design === 'alternative' && previousAlternatives[stand.kind]) || Object.keys(designs)[0];
}

export function standScene(stand) {
  const key = activeStandDesign(stand);
  const { hatch, vendor } = standDesigns[stand.kind][key];
  const [x, y, width, height] = hatch;
  const phase = -((Date.now() / 1000 + stand.id * 3.7) % 24);
  const worker = vendor === 'woman' ? asset('cashier-0') : asset('stand-vendor');
  return '<span class="pixel-art"><img class="pixel-painting" src="' + asset('stand-european-' + key) +
    '" alt="" draggable="false"><span class="stand-window" aria-hidden="true" style="--window-x:' + x +
    '%;--window-y:' + y + '%;--window-width:' + width + '%;--window-height:' + height +
    '%;--vendor-phase:' + phase.toFixed(1) + 's"><img class="stand-vendor" src="' + worker +
    '" alt="" draggable="false"></span></span>';
}

const walkwaySign = name => '<span class="pixel-plaque" aria-hidden="true">' + escapeText(name) + '</span>';

export function pixelWalkway(zoo, entries, guests) {
  const panels = entries.map(({ item, kind, name, residents }) => {
    const action = item.area ? 'pen' : 'stand-detail';
    return '<button class="pixel-panel pixel-' + kind + '" data-open="' + action + '" data-id="' + item.id +
      '" data-visitor-type="' + (item.area ? 'pen' : 'stand') + '" data-visitor-kind="' + item.kind + '" data-visitor-appeal="' + residents.reduce((sum, animal) => sum + animalAppeal(animal), 0) + '" aria-label="' + escapeText(name) + '">' + (item.area ? pixelScene(kind, residents, zoo) : standScene(item)) +
      walkwaySign(item.area ? species[kind].name : name) + '</button>';
  }).join('');
  return '<div class="pixel-backdrop" aria-hidden="true"></div><div class="pixel-midground" aria-hidden="true"></div><div class="pixel-scroll" tabindex="0" role="region" aria-label="Zooweg, nach links und rechts wischen">' +
    '<div class="pixel-track"><div class="pixel-panels">' +
    '<button type="button" class="pixel-panel pixel-entrance" data-page="office" aria-label="Kasse – Büro öffnen">' + entranceScene(zoo.entranceDesign) + walkwaySign('Kasse') + '</button>' + panels +
    '<div class="pixel-panel pixel-plot">' + pixelScene('empty') +
    '<button class="primary pixel-build" data-open="build">+ Gehege</button></div></div>' +
    '<div class="pixel-path" aria-hidden="true"></div>' +
    '<div class="visitor-layer" aria-hidden="true"></div>' +
    '</div></div><div class="pixel-verge" aria-hidden="true"><img src="' + asset('grass') +
    '" alt=""><img src="' + asset('grass') + '" alt=""></div>';
}
