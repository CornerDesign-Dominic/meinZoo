import { selectAnimalPoses } from './animal-poses.js';

const width = 400;
const center = width / 2;
const speciesForClimate = { dry: 'meerkat', forest: 'fox', savanna: 'lion' };

// Coordinates trace the painted rows. Each route shares the same straight connection at both ends.
const scenes = {
  entrance: { height: 196 },
  stand: { height: 185, overhang: [30, -14, 69, 36] },
  empty: { height: 176 },
  meerkat: {
    height: 262, focus: [136, .64], animalSize: 40, overhang: [31, -7, 59, 33],
    route: [[.075, 202], [.20, 248], [.35, 300], [.50, 316], [.65, 302], [.80, 254], [.91, 208], [.97, 200]],
  },
  fox: {
    height: 288, focus: [144, .667], animalSize: 51, overhang: [30, -18, 72, 55],
    route: [[.07, 204], [.20, 268], [.35, 312], [.50, 327], [.65, 304], [.80, 248], [.93, 204], [.97, 200]],
  },
  lion: {
    height: 300, focus: [140, .66], animalSize: 72, overhang: [22, -21, 104, 65],
    route: [[.09, 200], [.18, 248], [.27, 300], [.39, 324], [.53, 344], [.66, 320], [.77, 276], [.84, 240], [.93, 204], [.97, 200]],
  },
};

export function parkRow(item, index, animalKind) {
  const name = !item ? 'entrance' : !item.area ? 'stand' :
    animalKind ?? (Object.hasOwn(speciesForClimate, item.climate) ? speciesForClimate[item.climate] : 'fox');
  return { name, ...scenes[name], mirror: Boolean(item?.area && index % 2) };
}

export function emptyParkRow(index) {
  return { name: 'empty', ...scenes.empty, mirror: Boolean(index % 2) };
}

function artwork(name, x, y, w, h) {
  return '<image href="./assets/zoo-row-' + name + '.webp" x="' + x + '" y="' + y +
    '" width="' + w + '" height="' + h + '" preserveAspectRatio="none"/>';
}

function animalArt(row, animals, zoo) {
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const [pose] = selectAnimalPoses(zoo, animals, Date.now(), { reducedMotion });
  if (!pose) return '';
  const [x, ground] = row.focus;
  const size = row.animalSize * (pose.young ? .76 : 1);
  return '<g transform="translate(' + x + ' ' + row.height * ground + ')">' +
    '<ellipse cx="' + size * .08 + '" cy="-1" rx="' + size * .25 + '" ry="' + size * .055 + '" fill="#382714" opacity=".24"/>' +
    '<image data-park-animal="' + pose.animal.id + '" href="' + pose.path + '" x="' + (-size / 2) + '" y="' + (-size) +
    '" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMax meet"/></g>';
}

const vacantPlot = '<path class="park-empty-plot" d="M32 43Q60 27 125 36Q153 41 159 69L159 116Q153 143 119 146L65 145Q27 141 25 111L25 64Q25 49 32 43Z"/>';

export function parkArt(row, animals, zoo, mode = 'scene') {
  const contents = artwork(row.name, 0, 0, width, row.height) +
    (row.name === 'empty' ? vacantPlot : '') +
    (row.overhang && mode === 'scene' ? artwork(row.name + '-overhang', ...row.overhang) : '') +
    (row.focus ? animalArt(row, animals, zoo) : '');
  const closeWidth = 320;
  const frame = mode === 'detail' ? (row.mirror ? width - closeWidth : 0) + ' 0 ' + closeWidth : '0 0 ' + width;
  const scene = row.mirror ? '<g transform="translate(' + width + ' 0) scale(-1 1)">' + contents + '</g>' : contents;
  return '<svg class="park-drawing" viewBox="' + frame + ' ' + row.height +
    '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' + scene + '</svg>';
}

function visitorRoute(row, offset) {
  if (!row.route) return ' V' + (offset + row.height);
  return [...row.route, [1, center]].map(([step, x]) =>
    ' L' + (row.mirror ? width - x : x) + ' ' + (offset + step * row.height).toFixed(1)).join('');
}

export function parkVisitors(rows, guests) {
  if (!guests) return '';
  let offset = 0;
  const path = 'M' + center + ' ' + Math.round(rows[0].height * .58) + rows.map(row => {
    const segment = visitorRoute(row, offset);
    offset += row.height;
    return segment;
  }).join('');
  const duration = Math.max(14, offset / 22);
  const visitors = ['rust', 'teal', 'ochre', 'teal'].slice(0, Math.min(4, Math.ceil(guests / 35)));
  return '<svg class="park-visitors" viewBox="0 0 ' + width + ' ' + offset +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + visitors.map((asset, index) =>
      '<g><animateMotion path="' + path + '" dur="' + duration + 's" begin="-' + index * duration / visitors.length +
      's" repeatCount="indefinite"/><ellipse cx="1" cy="1" rx="4" ry="1.7" fill="#493321" opacity=".38"/>' +
      '<g class="park-guest-step" style="animation-delay:' + index * -.13 + 's"><image href="./assets/park-guest-' +
      asset + '.webp" x="-7" y="-18" width="14" height="18"/></g></g>').join('') + '</svg>';
}
