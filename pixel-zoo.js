import { lifeStage, animalAppeal, species } from './game.js';
import { escapeText, sexes, sexIcon } from './zoo-view.js';
import { habitatDepthScale, habitatPlace } from './habitat-motion.js';
import { habitatLayouts } from './habitat-layouts.js';
import { animalAnimationFrame, animalAtlasColumns } from './animal-animation.js';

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
  const appearance = animal.kind === 'lion' ? (young ? 'lion-cub' : animal.sex === 'w' ? 'lioness' : 'lion') : animal.kind;
  return appearance + (animal.albino ? '-albino' : '');
}

const portraitStages = { Jungtier: 'juvenile', Erwachsen: 'adult', Senior: 'senior' };

export function pixelPortrait(zoo, animal, { showHabitat = true, compact = false } = {}) {
  const stage = lifeStage(zoo, animal);
  const habitatName = ['fox', 'meerkat'].includes(animal.kind) ? animal.kind : animal.kind + '-habitat';
  const habitat = showHabitat ? '<img class="portrait-habitat" src="' + asset(habitatName) + '" alt="">' : '';
  const label = [species[animal.kind].name, sexes[animal.sex], stage, animal.albino ? 'Albino' : 'Normale Fellfarbe'].join(', ');
  const portrait = animal.kind + '-' + animal.sex + '-' + portraitStages[stage] + (animal.albino ? '-albino' : '');
  return '<span class="detail-portrait' + (compact ? ' detail-portrait-compact' : '') + '" role="img" aria-label="' + escapeText(label) + '">' + habitat +
    '<img class="portrait-animal" src="./assets/portraits/' + portrait + '.webp" alt="" decoding="async"' +
    (compact ? ' loading="lazy"' : '') + '><span class="portrait-sex" aria-hidden="true">' + sexIcon(animal.sex) + '</span></span>';
}

function habitatAnimals(kind, residents, zoo, interactive) {
  return residents.map((animal, index) => {
    const position = habitatPlace(kind, index);
    const { x, y, facing, pose } = position;
    const young = lifeStage(zoo, animal) === 'Jungtier';
    const appearance = animalAppearance(animal, young);
    const ageScale = young ? .64 : 1;
    const tag = interactive ? 'button' : 'span';
    const action = interactive ? ' type="button" data-open="animal" data-id="' + animal.id +
      '" aria-label="' + escapeText(animal.name) + ' ansehen"' : '';
    const frame = animalAnimationFrame(kind, position);
    const frameStyle = ';--animal-column:' + (frame % animalAtlasColumns) + ';--animal-row:' + Math.floor(frame / animalAtlasColumns);
    const artwork = '<span class="pixel-sprite pixel-animal pixel-animal-' + appearance + '" style="--animal-atlas:url(' + asset(appearance + '-animation') + ')" aria-hidden="true"></span>';
    return '<' + tag + ' class="pixel-resident" data-animal-id="' + animal.id + '"' + action +
      ' data-pose="' + pose + '" data-animal-frame="' + frame + '"' + (young ? ' data-juvenile' : '') + ' style="--x:' + x +
      '%;--y:' + y + '%;--age-scale:' + ageScale + ';--depth-scale:' + habitatDepthScale(y) + ';--facing:' + facing +
      ';z-index:' + Math.round(y * 10) + frameStyle + '">' + artwork + '</' + tag + '>';
  }).join('');
}

export function pixelScene(kind, residents = [], zoo = null, interactive = false) {
  if (!Object.hasOwn(habitatLayouts, kind)) {
    return '<span class="pixel-art"><img class="pixel-painting" src="' + asset(kind) + '" alt="" draggable="false"></span>';
  }
  const { glassTop, residentWidth } = habitatLayouts[kind];
  const painting = asset(kind + '-habitat');
  return '<span class="pixel-art pixel-habitat" data-habitat-kind="' + kind + '" style="--glass-top:' + glassTop +
    '%;--resident-width:' + residentWidth + '%">' +
    '<img class="pixel-painting habitat-background" src="' + painting + '" alt="" draggable="false">' +
    habitatAnimals(kind, residents, zoo, interactive) +
    '<img class="pixel-painting habitat-glass" src="' + painting + '" alt="" draggable="false"></span>';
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
