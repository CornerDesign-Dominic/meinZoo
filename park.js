import { selectAnimalPoses } from './animal-poses.js';

const width = 400;
const center = width / 2;
const speciesForClimate = { dry: 'meerkat', forest: 'fox', savanna: 'lion' };

// Coordinates trace the painted rows. Each route shares the same straight connection at both ends.
const scenes = {
  entrance: { height: 196 },
  stand: { height: 185 },
  empty: { height: 176 },
  meerkat: {
    height: 262, focus: [136, .64], animalSize: 40,
    route: [[.08, 200], [.16, 224], [.26, 262], [.38, 298], [.49, 308], [.60, 300], [.72, 278], [.82, 247], [.93, 202]],
  },
  fox: {
    height: 288, bleed: 21, focus: [144, .638], animalSize: 51,
    route: [[.04, 206], [.12, 251], [.24, 294], [.38, 319], [.50, 318], [.64, 294], [.76, 258], [.86, 214], [.94, 200]],
  },
  lion: {
    height: 300, focus: [140, .66], animalSize: 72,
    route: [[.10, 200], [.19, 247], [.30, 306], [.45, 330], [.58, 326], [.70, 305], [.80, 264], [.89, 198], [.97, 200]],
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

function artwork(row) {
  // Some paintings include a transparent upper extension in the same image.
  const top = row.bleed ?? 0;
  return '<image href="./assets/zoo-scene-' + row.name + '.webp" x="0" y="' + (-top) +
    '" width="' + width + '" height="' + (row.height + top) + '" preserveAspectRatio="none"/>';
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

export function parkArt(row, animals, zoo, mode = 'scene') {
  const contents = artwork(row) + (row.focus ? animalArt(row, animals, zoo) : '');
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
