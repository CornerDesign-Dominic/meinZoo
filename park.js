import { lifeStage } from './game.js';

const center = 200;
const rowHeights = { small: 152, medium: 260, large: 328 };
const ground = {
  forest: ['#4b6c3b', '#759052'],
  dry: ['#b9874f', '#e2b477'],
  savanna: ['#8e813f', '#c9ac60'],
};
const fenceStyles = {
  wood: { rail: '#795332', face: '#c59059', rails: [12, 5], height: 18, interval: 8, post: 6 },
  mesh: { rail: '#596864', face: '#cad0ba', rails: [21, 3], height: 23, interval: 5, post: 4 },
  steel: { rail: '#303d42', face: '#88999d', rails: [24, 17, 10, 3], height: 26, interval: 12, post: 5 },
};

export function parkRow(item, index) {
  if (!item) return { height: 174, turn: 0, size: 'entrance' };
  if (!item.area) return { height: rowHeights.small, turn: 0, size: 'stand' };
  const size = item.area <= 100 ? 'small' : item.area <= 250 ? 'medium' : 'large';
  return { size, height: rowHeights[size], turn: index % 2 ? -1 : 1 };
}

export function pathSegment(row, offset = 0) {
  const { height, turn } = row;
  if (!turn) return ' V' + (offset + height);
  const bend = center + turn * 101;
  const y = position => Math.round(offset + height * position);
  return ' C200 ' + y(0.21) + ' ' + bend + ' ' + y(0.13) + ' ' + bend + ' ' + y(0.41) +
    ' L' + bend + ' ' + y(0.59) + ' C' + bend + ' ' + y(0.87) + ' 200 ' + y(0.79) + ' 200 ' + y(1);
}

function prop(name, x, y, width, height) {
  return '<image href="./assets/park-' + name + '.webp" x="' + x + '" y="' + y + '" width="' + width +
    '" height="' + height + '"/>';
}

function walkway(row, id) {
  const entrance = row.size === 'entrance';
  const d = entrance ? 'M200 ' + (row.height - 36) + 'V' + row.height : 'M200 0' + pathSegment(row);
  const stone = 'park-stone-' + id;
  const fade = 'park-fade-' + id;
  return '<defs><pattern id="' + stone + '" patternUnits="userSpaceOnUse" width="28" height="24">' +
    '<image href="./assets/park-paving.webp" width="28" height="24" preserveAspectRatio="none"/></pattern>' +
    (entrance ? '<linearGradient id="' + fade + '-gradient" x2="0" y2="1" gradientUnits="objectBoundingBox">' +
      '<stop stop-color="white" stop-opacity="0"/><stop offset=".8" stop-color="white"/></linearGradient><mask id="' + fade +
      '"><rect width="400" height="36" y="' + (row.height - 36) + '" fill="url(#' + fade + '-gradient)"/></mask>' : '') + '</defs>' +
    '<g fill="none" stroke-linejoin="round"' + (entrance ? ' mask="url(#' + fade + ')"' : '') + '>' +
    '<path d="' + d + '" stroke="#493829" stroke-opacity=".42" stroke-width="46"/>' +
    '<path d="' + d + '" stroke="#8e765a" stroke-width="42"/>' +
    '<path d="' + d + '" stroke="#ead1aa" stroke-width="38"/>' +
    '<path d="' + d + '" stroke="url(#' + stone + ')" stroke-width="33"/></g>';
}

const decorModels = {
  'bench-wood': { type: 'bench', asset: 'bench' },
  'lamp-iron': { type: 'lamp', asset: 'lamp' },
  'planter-flower': { type: 'planter', asset: 'planter' },
  'trees-green': { type: 'landscape', asset: 'trees' },
  'rocks-sand': { type: 'landscape', asset: 'rocks' },
};

function landscapeDecor(item, row, zoo) {
  if (row.size === 'entrance') return '';
  const isStand = row.size === 'stand';
  const mirror = row.turn < 0;
  const scenery = item.climate === 'forest' || isStand ? 'trees-green' : 'rocks-sand';
  const slots = [
    ['path-bench', 'bench-wood', isStand ? 122 : 330, row.height * .50, 35, 26],
    ['path-lamp', 'lamp-iron', isStand ? 159 : 359, row.height * .28, 18, 38],
    ['path-flowers', 'planter-flower', isStand ? 233 : 351, row.height * .71, 25, 23],
    ['edge-back', scenery, 7, row.height * .11, 47, 52],
    ['edge-front', scenery, isStand ? 32 : 13, row.height * .68, 47, 42],
  ];
  return slots.map(([slot, fallback, x, y, width, height]) => {
    const original = decorModels[fallback];
    const selected = decorModels[zoo.parkDecor?.[item.id]?.[slot]];
    const model = selected?.type === original.type ? selected : original;
    return '<g data-decor-slot="' + slot + '">' +
      prop(model.asset, mirror ? 400 - x - width : x, Math.round(y), width, height) + '</g>';
  }).join('');
}

function fenceMarkup(points, kind, rear) {
  const style = fenceStyles[kind];
  const segments = rear ? [0, 1, 2] : [3, 4, 5];
  return segments.map(index => {
    const [x, y] = points[index];
    const [ex, ey] = points[(index + 1) % points.length];
    const sections = Math.max(1, Math.ceil(Math.hypot(ex - x, ey - y) / style.interval));
    const point = (step, height) => (x + (ex - x) * step / sections).toFixed(1) + ' ' +
      (y + (ey - y) * step / sections - height).toFixed(1);
    const rails = style.rails.map(height => 'M' + point(0, height) + 'L' + point(sections, height)).join('');
    let infill = '';
    if (kind === 'mesh') {
      infill = Array.from({ length: sections }, (_, step) =>
        'M' + point(step, 21) + 'L' + point(step + 1, 3) + 'M' + point(step, 3) + 'L' + point(step + 1, 21)).join('');
    } else if (kind === 'wood') {
      infill = Array.from({ length: sections }, (_, step) => 'M' + point(step, 16 - step % 2 * 2) + 'L' + point(step, 2)).join('');
    }
    return '<path d="M' + point(0, -2) + 'L' + point(sections, -2) + '" stroke="#362a204d" stroke-width="5"/>' +
      (infill ? '<path d="' + infill + '" stroke="' + style.face + '" stroke-width="' + (kind === 'wood' ? 4 : 0.8) +
        '" stroke-linecap="round"/>' : '') +
      '<path d="' + rails + '" stroke="' + style.rail + '" stroke-width="3"/>' +
      '<path d="M' + point(0, style.height) + 'L' + point(0, -1) + '" stroke="' + style.rail + '" stroke-width="' +
      style.post + '" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (y - style.height) +
      '" r="' + style.post / 2 + '" fill="' + style.face + '"/>';
  }).join('');
}

function exhibit(item, row, animals, zoo) {
  const left = row.turn > 0 ? 43 : 213;
  const inset = row.size === 'small' ? 6 : row.size === 'medium' ? 3 : 0;
  const x = left + inset;
  const width = 144 - inset * 2;
  const mid = x + width / 2;
  const top = 34;
  const bottom = row.height - 13;
  const depth = bottom - top;
  const points = [[x, top + 27], [x + 24, top + 3], [x + width - 19, top], [x + width, top + 24],
    [x + width - 15, bottom - 10], [x + 22, bottom]];
  const outline = points.map(point => point.join(',')).join(' ');
  const [soil, grass] = ground[item.climate];
  const plotId = 'park-plot-' + item.id;
  const shadeId = plotId + '-shade';
  const habitatProp = item.climate === 'forest' ? 'trees' : 'rocks';
  const kind = animals[0]?.kind;
  const shelter = kind === 'meerkat' ? prop('rocks', mid - 19, top + 10, 44, 37) :
    kind === 'lion' ? prop('rocks', mid - 23, top + 9, 61, 46) :
    kind === 'fox' ? prop('rocks', mid - 20, top + 15, 33, 26) : '';
  const plants = Array.from({length: item.plants}, (_, i) =>
    prop(habitatProp, i ? x + width - 48 : x + 9, top + 14 + i * depth * .34, 47, 48)).join('');
  const waterX = x + width * .72;
  const waterY = top + depth * .72;
  const rx = item.water === 2 ? 17 : 8;
  const ry = item.water === 2 ? 10 : 5;
  const water = item.water ? '<ellipse cx="' + waterX + '" cy="' + waterY + '" rx="' + rx + '" ry="' + ry +
    '" fill="#447e84" stroke="#9b927b" stroke-width="3"/><ellipse cx="' + (waterX - rx / 5) +
    '" cy="' + (waterY - ry / 4) + '" rx="' + rx * .68 + '" ry="' + ry * .56 + '" fill="#91c5c3"/>' : '';
  const positions = [[.29,.68],[.58,.51],[.43,.79],[.71,.63],[.19,.57],[.54,.66],[.33,.49],[.66,.79],[.22,.78],[.48,.56]];
  const sprites = animals.slice(0, 10).map((animal, index) => {
    const size = { meerkat: 23, fox: 32, lion: 42 }[animal.kind] * (lifeStage(zoo, animal) === 'Jungtier' ? .72 : 1);
    const [horizontal, vertical] = positions[index];
    const ax = x + width * horizontal;
    const ay = top + depth * vertical;
    return '<ellipse cx="' + ax + '" cy="' + ay + '" rx="' + size / 2.6 +
      '" ry="3" fill="#352e2266"/><image href="./assets/' + animal.kind + '-sprite.webp" x="' + (ax - size / 2) + '" y="' + (ay - size) +
      '" width="' + size + '" height="' + size + '"/>';
  }).join('');
  return '<defs><clipPath id="' + plotId + '"><polygon points="' + outline + '"/></clipPath>' +
    '<linearGradient id="' + shadeId + '" x2="0" y2="1"><stop stop-color="#3f3527" stop-opacity=".34"/>' +
    '<stop offset=".34" stop-color="#3f3527" stop-opacity="0"/><stop offset=".76" stop-color="#3f3527" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#3f3527" stop-opacity=".23"/></linearGradient></defs>' +
    '<polygon points="' + outline + '" fill="#312b225a" transform="translate(3 5)"/>' +
    '<polygon points="' + outline + '" fill="' + grass + '" stroke="' + soil + '" stroke-width="3"/>' +
    '<image href="./assets/park-' + item.climate + '.webp" x="' + x + '" y="' + top + '" width="' + width + '" height="' + depth +
    '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + plotId + ')"/>' +
    '<polygon points="' + outline + '" fill="url(#' + shadeId + ')"/>' +
    fenceMarkup(points, item.fence, true) + plants + shelter + water + sprites + fenceMarkup(points, item.fence, false);
}

export function parkArt(item, row, animals, zoo) {
  let objects;
  if (row.size === 'entrance') {
    objects = '';
  } else if (row.size === 'stand') {
    objects = prop('booth', 254, 18, 107, 100);
  } else {
    objects = exhibit(item, row, animals, zoo);
  }
  return '<svg class="park-drawing" viewBox="0 0 400 ' + row.height +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + walkway(row, item?.id ?? 'entrance') + landscapeDecor(item, row, zoo) + objects + '</svg>';
}

export function parkVisitors(rows, guests) {
  if (!guests) return '';
  let offset = 0;
  const path = 'M200 ' + Math.round(rows[0].height * .48) + rows.map(row => {
    const segment = pathSegment(row, offset);
    offset += row.height;
    return segment;
  }).join('');
  const duration = Math.max(14, offset / 22);
  const visitors = ['#9d4f37', '#416c85', '#b38940', '#625075'].slice(0, Math.min(4, Math.ceil(guests / 35)));
  return '<svg class="park-visitors" viewBox="0 0 400 ' + offset +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + visitors.map((color, index) =>
      '<g><ellipse cy="6" rx="5" ry="2.8" fill="#59453877"/><rect x="-3" y="0" width="6" height="7" rx="2" fill="#3e4543"/>' +
      '<rect x="-4.5" y="-5" width="9" height="8" rx="3" fill="' + color + '"/><circle cy="-7" r="3.6" fill="#d5a57c"/>' +
      '<animateMotion path="' + path + '" dur="' + duration + 's" begin="-' + index * duration / visitors.length +
      's" repeatCount="indefinite"/></g>').join('') + '</svg>';
}

export function parkGround(item) {
  return item?.area ? item.climate : 'forest';
}
