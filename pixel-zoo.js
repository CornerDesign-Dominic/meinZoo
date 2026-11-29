import { lifeStage } from './game.js';
import { escapeText } from './zoo-view.js';

const animals = {
  lion: { x: 55, y: 70, size: 29 },
  fox: { x: 55, y: 78, size: 22 },
  meerkat: { x: 56, y: 80, size: 17 },
};
const cashier = { x: 53, y: 77.5, size: 19 };

const asset = name => './assets/pixel-' + name + '.webp';

function sprite(name, count, { x, y, size }, extra = '') {
  const frames = Array.from({ length: count }, (_, frame) =>
    '<img src="' + asset(name + '-' + frame) + '" alt="" draggable="false">').join('');
  return '<span class="pixel-sprite ' + extra + '" style="--x:' + x + '%;--y:' + y +
    '%;--size:' + size + '%" aria-hidden="true">' + frames + '</span>';
}

export function pixelScene(kind, residents = [], zoo = null) {
  const animal = residents[0];
  const resident = animal && animals[kind] ? sprite(kind + '-pose', 3, animals[kind],
    'pixel-animal' + (lifeStage(zoo, animal) === 'Jungtier' ? ' pixel-young' : '')) : '';
  return '<span class="pixel-art"><img class="pixel-painting" src="' + asset(kind) + '" alt="" draggable="false">' +
    (kind === 'entrance' ? sprite('cashier', 3, cashier, 'pixel-cashier') + '<span class="pixel-ticket-sign">Kasse</span>' : '') + resident + '</span>';
}

export function pixelWalkway(zoo, entries, guests) {
  const panels = entries.map(({ item, kind, name, residents }) => {
    const action = item.area ? 'pen' : 'stand-detail';
    return '<button class="pixel-panel" data-open="' + action + '" data-id="' + item.id +
      '" aria-label="' + escapeText(name) + '">' + pixelScene(kind, residents, zoo) +
      '<span class="pixel-plaque">' + escapeText(name) + '</span></button>';
  }).join('');
  return '<div class="pixel-backdrop" aria-hidden="true"></div><div class="pixel-scroll" tabindex="0" role="region" aria-label="Zooweg, nach links und rechts wischen">' +
    '<div class="pixel-track"><div class="pixel-panels">' +
    '<div class="pixel-panel pixel-entrance" aria-label="Kasse">' + pixelScene('entrance') + '</div>' + panels +
    '<div class="pixel-panel pixel-plot">' + pixelScene('empty') +
    '<button class="primary pixel-build" data-open="config">+ Gehege bauen</button></div></div>' +
    '<div class="pixel-path" aria-hidden="true"></div>' +
    (guests ? '<div class="pixel-guest" aria-hidden="true">' +
      sprite('visitor', 4, { x: 50, y: 100, size: 100 }, 'pixel-walker') + '</div>' : '') +
    '</div></div><div class="pixel-verge" aria-hidden="true"><img src="' + asset('grass') +
    '" alt=""><img src="' + asset('grass') + '" alt=""></div>';
}
