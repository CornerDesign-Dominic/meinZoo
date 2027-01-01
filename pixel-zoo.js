import { standWidth } from './balance.js';
import { speciesImage } from './species-images.js';
import { lifeStage, animalAppeal, species } from './game.js';
import { standImage, escapeText, sexes, sexIcon } from './zoo-view.js';
import { habitatDepthScale, habitatPlace } from './habitat-motion.js';
import { animations, habitatLayouts } from './habitat-layouts.js';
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

const portraitStages = { Jungtier: 'juvenile', Erwachsen: 'adult', Senior: 'senior' };

export function pixelPortrait(zoo, animal, { showHabitat = true, compact = false } = {}) {
  const stage = lifeStage(zoo, animal);
  const habitatName = animations[animal.kind].portraitBackground ?? 'habitat';
  const habitat = showHabitat ? '<img class="portrait-habitat" ' + (compact ? 'data-thumbnail' : 'src') + '="' + speciesImage(animal.kind, habitatName) + '" alt="">' : '';
  const label = [species[animal.kind].name, sexes[animal.sex], stage, animal.albino ? 'Albino' : 'Normale Fellfarbe'].join(', ');
  const portrait = animal.sex + '-' + portraitStages[stage] + (animal.albino ? '-albino' : '');
  return '<span class="detail-portrait' + (compact ? ' detail-portrait-compact' : '') + '" role="img" aria-label="' + escapeText(label) + '">' + habitat +
    '<img class="portrait-animal" ' + (compact ? 'data-thumbnail' : 'src') + '="' + speciesImage(animal.kind, portrait) + '" alt="" decoding="async"' +
    (compact ? ' loading="lazy"' : '') + '><span class="portrait-sex" aria-hidden="true">' + sexIcon(animal.sex) + '</span></span>';
}

function habitatAnimals(kind, residents, zoo, interactive, defer) {
  return residents.map((animal, index) => {
    const position = habitatPlace(kind, index);
    const { x, y, facing, pose } = position;
    const young = lifeStage(zoo, animal) === 'Jungtier';
    const variants = animations[kind];
    const variant = young ? variants.juvenile : animal.sex === 'w' ? variants.female : null;
    const appearance = (variant || kind) + (animal.albino ? '-albino' : '');
    const atlas = speciesImage(kind,(variant ? variant+'-' : '')+(animal.albino?'albino-':'')+'animation');
    // Juvenile atlas size is independent of adult sexual dimorphism.
    const ageScale = young ? (variants.juvenileScale ?? .64) : animal.sex === 'w' ? (variants.femaleScale ?? 1) : 1;
    const tag = interactive ? 'button' : 'span';
    const action = interactive ? ' type="button" data-open="animal" data-id="' + animal.id +
      '" aria-label="' + escapeText(animal.name) + ' ansehen"' : '';
    const frame = animalAnimationFrame(kind, position);
    const frameStyle = ';--animal-column:' + (frame % animalAtlasColumns) + ';--animal-row:' + Math.floor(frame / animalAtlasColumns);
    const swimAtlas=variants.swimming?speciesImage(kind,(variant?variant+'-':'')+(animal.albino?'albino-':'')+'swim-animation'):null;
    const swimAttributes=swimAtlas?' data-land-atlas="'+atlas+'" data-swim-atlas="'+swimAtlas+'"':'';
    const artwork = '<span class="pixel-sprite pixel-animal pixel-animal-' + appearance + '" ' + (defer ? 'data-atlas="'+atlas+'"' : 'style="--animal-atlas:url('+atlas+')"') + swimAttributes + ' aria-hidden="true"></span>';
    return '<' + tag + ' class="pixel-resident" data-animal-id="' + animal.id + '"' + action +
      ' data-pose="' + pose + '" data-animal-frame="' + frame + '"' + (young ? ' data-juvenile' : '') + ' style="--x:' + x +
      '%;--y:' + y + '%;--age-scale:' + ageScale + ';--depth-scale:' + habitatDepthScale(position.depthY ?? y) + ';--facing:' + facing +
      ';z-index:' + Math.round((position.depthY ?? y) * 10) + frameStyle + '">' + artwork + '</' + tag + '>';
  }).join('');
}

export function pixelScene(kind, residents = [], zoo = null, interactive = false, defer = false) {
  if (!Object.hasOwn(habitatLayouts, kind)) {
    return '<span class="pixel-art"><img class="pixel-painting" src="' + asset(kind) + '" alt="" draggable="false"></span>';
  }
  const { glassTop, residentWidth } = habitatLayouts[kind];
  const painting = speciesImage(kind,'habitat');
  const src = defer ? 'data-habitat-src' : 'src';
  return '<span class="pixel-art pixel-habitat" data-habitat-kind="' + kind + '" style="--glass-top:' + glassTop +
    '%;--resident-width:' + residentWidth + '%">' +
    '<img class="pixel-painting habitat-background" ' + src + '="' + painting + '" alt="" draggable="false">' +
    habitatAnimals(kind, residents, zoo, interactive, defer) +
    '<img class="pixel-painting habitat-glass" ' + src + '="' + painting + '" alt="" draggable="false"></span>';
}

export function entranceScene(design) {
  const key = activeEntranceDesign(design);
  return '<span class="pixel-art"><img class="pixel-painting" src="' + asset('entrance-' + key) + '" alt="" draggable="false">' +
    sprite('cashier', 3, entranceDesigns[key].cashier, 'pixel-cashier') + '</span>';
}

// Die alten Design-IDs bleiben für bestehende lokale und Cloud-Spielstände gültig.
function orientations(normal, reverse) {
  return { [normal]: {label:'Original'}, [reverse]: {label:'Gespiegelt', mirror:true} };
}
export const standDesigns = {
  merch: orientations('plush','balloons'),
  drinks: orientations('lemonade','coffee'),
  food: orientations('bakery','grill'),
};

const previousAlternatives = { drinks: 'coffee', food: 'grill' };

export function activeStandDesign(stand) {
  const designs = standDesigns[stand.kind];
  if (Object.hasOwn(designs, stand.design)) return stand.design;
  return (stand.design === 'alternative' && previousAlternatives[stand.kind]) || Object.keys(designs)[0];
}

export function standScene(stand) {
  const {mirror}=standDesigns[stand.kind][activeStandDesign(stand)];
  return '<span class="pixel-art stand-art"><img class="pixel-painting'+(mirror?' mirrored':'')+
    '" src="'+standImage(stand)+'" alt="" draggable="false"></span>';
}

export function standAttributes(stand) {
  return ' data-stand-level="'+(stand.level??1)+'" style="--stand-width:'+standWidth(stand.level)+'"';
}

const walkwaySign = name => '<span class="pixel-plaque" aria-hidden="true">' + escapeText(name) + '</span>';

export function pixelWalkway(zoo, entries) {
  const panels = entries.map(({ item, kind, name, residents }) => {
    const action = item.area ? 'pen' : 'stand-detail';
    return '<button class="pixel-panel pixel-' + kind + '" data-open="' + action + '" data-id="' + item.id +
      '" ' + (item.area ? '' : standAttributes(item)) + ' data-visitor-type="' + (item.area ? 'pen' : 'stand') + '" data-visitor-kind="' + item.kind + '" data-visitor-appeal="' + residents.reduce((sum, animal) => sum + animalAppeal(animal), 0) + '" aria-label="' + escapeText(name) + '">' + (item.area ? pixelScene(kind, residents, zoo, false, true) : standScene(item)) +
      (item.area ? walkwaySign(species[kind].name) : '') + '</button>';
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
