import { speciesImage } from './species-images.js';
import { lifeStage, animalAppeal, species } from './game.js';
import { escapeText, sexes, sexIcon } from './zoo-view.js';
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

// Compact pixel façades share the selected stand's colour and product palette.
function shopArt(level,key) {
  const [trim,light]={
    lemonade:['#54813c','#ffe456'],coffee:['#844736','#ffce83'],
    bakery:['#954337','#ffc564'],grill:['#b3362e','#f58737'],
    plush:['#40788c','#ffbe95'],balloons:['#6d5087','#ee87aa'],
  }[key];
  let art='';
  const wood='#603721',cream='#ffedb9',glass='#39606b';
  function rect(x,y,w,h,fill) {
    art+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"/>';
  }
  function windowAt(x,y,w,h){
    rect(x,y,w,h,wood);rect(x+1,y+1,w-2,h-2,glass);
    rect(x+2,y+2,w-4,2,'#83bdbe');rect(x+2,y+4,2,3,'#83bdbe');
    rect(x+Math.floor(w/2),y,1,h,wood);rect(x-1,y+h,w+2,1,cream);
  }
  function awning(x,y,w){
    rect(x-1,y-1,w+2,7,wood);
    for(let i=0;i<w;i+=4){
      rect(x+i,y,4,5,i%8?cream:trim);
      rect(x+i,y+5,3,1,i%8?'#dca465':trim);
    }
  }
  function products(x,y,n){
    for(let i=0;i<n;i++){
      rect(x+i*4,y,3,4,[light,'#fa9165','#86ca7c'][i%3]);
      rect(x+i*4+1,y-1,1,1,cream);rect(x+i*4,y+2,3,1,cream);
    }
  }
  const span=[24,48,60,74,90][level-1];
  rect(48-span/2,61,span,2,'#442e2180');
  if(level===1){
    rect(36,25,24,37,wood);rect(37,26,22,34,trim);
    rect(38,27,20,4,light);rect(38,32,14,20,wood);rect(39,33,12,18,glass);
    for(const y of [34,40,46])products(39,y+1,3);
    rect(53,34,5,9,wood);rect(54,35,3,3,'#92dabc');rect(54,40,3,1,cream);
    rect(40,54,16,5,wood);rect(41,55,14,1,'#291f21');
  } else if(level===2){
    rect(29,31,2,19,wood);rect(65,31,2,19,wood);
    rect(26,44,44,13,wood);rect(27,46,42,10,trim);rect(38,48,20,5,light);
    products(32,40,8);awning(24,28,48);
    for(const x of [30,58]){rect(x,54,8,8,wood);rect(x+2,56,4,4,cream);}
  } else {
    const x=48-span/2;
    rect(x,29,span,33,wood);rect(x+1,30,span-2,30,'#d39054');
    if(level===5){
      rect(13,11,70,19,wood);rect(14,12,68,17,cream);
      for(let j=17;j<80;j+=13)windowAt(j,14,10,12);
      rect(11,7,74,5,trim);rect(15,5,66,2,light);
    }
    rect(x-1,27,span+2,5,trim);rect(x+1,25,span-2,2,light);
    for(const offset of [x+4,96-x-23])windowAt(offset,37,19,16);
    rect(39,36,18,26,wood);windowAt(41,38,14,21);
    awning(x-1,30,span+2);products(x+6,49,4);products(96-x-21,49,4);
    for(const a of [x+3,96-x-12]){rect(a,55,9,6,wood);rect(a-1,53,11,4,'#59803e');}
  }
  return '<span class="pixel-art"><svg class="pixel-painting" viewBox="0 0 96 64" aria-hidden="true" shape-rendering="crispEdges">'+art+'</svg></span>';
}

export function standScene(stand) {
  const key = activeStandDesign(stand);
  if(stand.level && stand.level!==3) return shopArt(stand.level,key);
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

export function pixelWalkway(zoo, entries) {
  const panels = entries.map(({ item, kind, name, residents }) => {
    const action = item.area ? 'pen' : 'stand-detail';
    return '<button class="pixel-panel pixel-' + kind + '" data-open="' + action + '" data-id="' + item.id +
      '" data-visitor-type="' + (item.area ? 'pen' : 'stand') + '" data-visitor-kind="' + item.kind + '" data-visitor-appeal="' + residents.reduce((sum, animal) => sum + animalAppeal(animal), 0) + '" aria-label="' + escapeText(name) + '">' + (item.area ? pixelScene(kind, residents, zoo, false, true) : standScene(item)) +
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
