import { lifeStage } from './game.js';

const center = 200;
const rowHeights = { small: 152, medium: 260, large: 328 };
const ground = {
  forest: ['#4b6c3b', '#759052'],
  dry: ['#b9874f', '#e2b477'],
  savanna: ['#8e813f', '#c9ac60'],
};
const fenceStyles = {
  wood: { rail: '#97663d', highlight: '#d3a36a', interval: 13, width: 4 },
  mesh: { rail: '#526357', highlight: '#b6c6ad', interval: 7, width: 2 },
  steel: { rail: '#444c4b', highlight: '#a9b7b0', interval: 10, width: 3 },
};

export function parkRow(item, index) {
  if (!item) return { height: rowHeights.small, turn: 0, size: 'entrance' };
  if (!item.area) return { height: rowHeights.small, turn: 0, size: 'stand' };
  const size = item.area <= 100 ? 'small' : item.area <= 250 ? 'medium' : 'large';
  return { size, height: rowHeights[size], turn: index % 2 ? -1 : 1 };
}

export function pathSegment(row, offset = 0) {
  const { height, turn } = row;
  if (!turn) return ' V' + (offset + height);
  const bend = center + turn * 101;
  const y = position => Math.round(offset + height * position);
  return ' C200 ' + y(0.16) + ' ' + bend + ' ' + y(0.16) + ' ' + bend + ' ' + y(0.38) +
    ' L' + bend + ' ' + y(0.62) + ' C' + bend + ' ' + y(0.84) + ' 200 ' + y(0.84) + ' 200 ' + y(1);
}

function prop(name, x, y, width, height, extra = '') {
  return '<image href="./assets/park-' + name + '.webp" x="' + x + '" y="' + y + '" width="' + width +
    '" height="' + height + '"' + extra + '/>';
}

function walkway(row) {
  const d = 'M200 0' + pathSegment(row);
  return '<g fill="none"><path d="' + d + '" stroke="#55462f" stroke-opacity=".48" stroke-width="44"/>' +
    '<path d="' + d + '" stroke="#ac8c64" stroke-width="39"/><path d="' + d + '" stroke="#d9bb8d" stroke-width="33"/>' +
    '<path d="' + d + '" stroke="#f3d6a6" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="3 8"/></g>';
}

function fenceMarkup(points, style, rear) {
  const segments = rear ? [0, 1, 2] : [3, 4, 5];
  return segments.map(index => {
    const [x, y] = points[index];
    const [ex, ey] = points[(index + 1) % points.length];
    const posts = Math.max(1, Math.ceil(Math.hypot(ex - x, ey - y) / style.interval));
    const slats = Array.from({ length: posts }, (_, step) => {
      const cx = x + (ex - x) * step / posts;
      const cy = y + (ey - y) * step / posts;
      return 'M' + cx.toFixed(1) + ' ' + (cy - 16).toFixed(1) + 'v16';
    }).join('');
    return '<path d="M' + x + ' ' + (y - 13) + 'L' + ex + ' ' + (ey - 13) + 'M' + x + ' ' + (y - 5) +
      'L' + ex + ' ' + (ey - 5) + '" stroke="' + style.rail + '" stroke-width="3.5"/>' +
      '<path d="' + slats + '" stroke="' + style.highlight + '" stroke-width="' + style.width + '" stroke-linecap="round"/>' +
      '<path d="M' + x + ' ' + (y - 18) + 'v19" stroke="' + style.rail + '" stroke-width="6" stroke-linecap="round"/>';
  }).join('');
}

function exhibit(item, row, animals, zoo) {
  const left = row.turn > 0 ? 43 : 213;
  const inset = row.size === 'small' ? 11 : row.size === 'medium' ? 5 : 0;
  const x = left + inset;
  const width = 144 - inset * 2;
  const mid = x + width / 2;
  const top = 36;
  const bottom = row.height - 20;
  const depth = bottom - top;
  const points = [[x, top + 23], [x + 21, top], [x + width - 20, top], [x + width, top + 23],
    [x + width - 12, bottom - 7], [x + 15, bottom]];
  const outline = points.map(point => point.join(',')).join(' ');
  const [soil, grass] = ground[item.climate];
  const style = fenceStyles[item.fence];
  const habitatProp = item.climate === 'forest' ? 'trees' : 'rocks';
  const shelter = animals[0]?.kind === 'meerkat' ? prop('rocks', mid - 19, top + 14, 38, 31) :
    animals[0]?.kind === 'lion' ? prop('rocks', mid - 25, top + 8, 59, 38) : '';
  const plants = Array.from({length: item.plants}, (_, i) =>
    prop(habitatProp, i ? x + width - 50 : x + 8, top + 10 + i * depth * 0.43, 43, 52)).join('');
  const water = item.water ? '<ellipse cx="' + (x + width * .72) + '" cy="' + (top + depth * .70) + '" rx="' +
    (item.water === 2 ? 17 : 8) + '" ry="' + (item.water === 2 ? 10 : 5) +
    '" fill="#81bfc3" stroke="#747e6e" stroke-width="3"/>' : '';
  const sprites = animals.slice(0, 10).map((animal, index) => {
    const size = { meerkat: 17, fox: 29, lion: 40 }[animal.kind] * (lifeStage(zoo, animal) === 'Jungtier' ? 0.66 : 1);
    const ax = x + width * (.17 + (index % 5) * .15);
    const ay = top + depth * (.38 + (index % 2) * .12 + Math.floor(index / 5) * .26);
    return '<ellipse cx="' + (ax + size / 2) + '" cy="' + (ay + size - 2) + '" rx="' + size / 2.6 +
      '" ry="3" fill="#352e2255"/><image href="./assets/' + animal.kind + '-sprite.webp" x="' + ax + '" y="' + ay +
      '" width="' + size + '" height="' + size + '"/>';
  }).join('');
  return '<polygon points="' + outline + '" fill="#312b2255" transform="translate(4 6)"/>' +
    '<polygon points="' + outline + '" fill="' + grass + '" stroke="' + soil + '" stroke-width="5"/>' +
    fenceMarkup(points, style, true) + plants + shelter + water + sprites + fenceMarkup(points, style, false);
}

export function parkArt(item, row, animals, zoo) {
  let objects;
  if (row.size === 'entrance') {
    objects = prop('trees', 28, 32, 100, 104) + prop('trees', 278, 13, 92, 106) + prop('gate', 143, 29, 114, 103);
  } else if (row.size === 'stand') {
    objects = prop('booth', 233, 21, 118, 112) + prop('trees', 62, 21, 88, 96);
  } else {
    objects = exhibit(item, row, animals, zoo);
  }
  return '<svg class="park-drawing" viewBox="0 0 400 ' + row.height +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + walkway(row) + objects + '</svg>';
}

export function parkVisitors(rows, guests) {
  if (!guests) return '';
  let offset = 0;
  const path = 'M200 0' + rows.map(row => {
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
