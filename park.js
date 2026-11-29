import { selectAnimalPoses } from './animal-poses.js';

const width = 400;
const center = width / 2;
const detailWidth = 264;
const rowHeights = { entrance: 144, small: 152, medium: 260, large: 328, stand: 152 };
// Insets follow the inside curb of the painted backdrop, allowing for each habitat's silhouette.
const plotLayouts = {
  small: { x: 12, y: 14, width: 202, height: 119 },
  medium: { x: 12, y: 31, width: 237, height: 196 },
  large: { x: 12, y: 36, width: 239, height: 254 },
};
const habitats = {
  dry: { focus: [.42, .69], size: 42 },
  forest: { focus: [.43, .66], size: 50 },
  savanna: { focus: [.56, .61], size: 62 },
};
// The waypoints trace the centre of the path painted into each backdrop.
const routes = {
  small: [[0, 200], [.15, 216], [.30, 261], [.47, 290], [.54, 287], [.67, 258], [.85, 215], [1, 200]],
  medium: [[0, 200], [.10, 223], [.23, 277], [.38, 286], [.51, 304], [.64, 293], [.76, 277], [.86, 246], [1, 200]],
  large: [[0, 200], [.12, 247], [.25, 283], [.36, 286], [.50, 304], [.67, 288], [.79, 278], [.87, 253], [1, 200]],
};

export function parkRow(item, index) {
  if (!item) return { height: rowHeights.entrance, turn: 0, size: 'entrance' };
  if (!item.area) return { height: rowHeights.stand, turn: 0, size: 'stand' };
  const size = item.area <= 100 ? 'small' : item.area <= 250 ? 'medium' : 'large';
  return { size, height: rowHeights[size], turn: index % 2 ? -1 : 1 };
}

function paintedImage(name, x, y, w, h) {
  return '<image href="./assets/park-painted-' + name + '.webp" x="' + x + '" y="' + y +
    '" width="' + w + '" height="' + h + '" preserveAspectRatio="none"/>';
}

function facing(row, content) {
  return row.turn < 0 ? '<g transform="translate(' + width + ' 0) scale(-1 1)">' + content + '</g>' : content;
}

function enclosure(row, item, animals, zoo) {
  const plot = plotLayouts[row.size];
  const art = paintedImage(item.climate, plot.x, plot.y, plot.width, plot.height);
  const { focus, size } = habitats[item.climate];
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const [pose] = selectAnimalPoses(zoo, animals, Date.now(), { reducedMotion });
  if (!pose) return art;
  const x = plot.x + plot.width * focus[0];
  const y = plot.y + plot.height * focus[1];
  const scale = size * (pose.young ? .76 : 1);
  return art + '<g transform="translate(' + x + ' ' + y + ')">' +
    '<ellipse cy="-1" rx="' + (scale * .26) + '" ry="' + (scale * .07) + '" fill="#372816" opacity=".24"/>' +
    '<image data-park-animal="' + pose.animal.id + '" href="' + pose.path + '" x="' + (-scale / 2) + '" y="' + (-scale) +
    '" width="' + scale + '" height="' + scale + '" preserveAspectRatio="xMidYMax meet"/></g>';
}

const vacantPlot = '<path class="park-empty-plot" d="M30 28Q51 18 124 21Q150 21 167 37L201 63Q220 77 204 93Q179 115 155 126Q132 134 47 132Q14 131 14 108L14 51Q14 36 30 28Z"/>';

export function parkArt(item, row, animals, zoo, closeUp = false) {
  const backdrop = paintedImage(row.size, 0, 0, width, row.height);
  const plot = row.turn ? (item ? enclosure(row, item, animals, zoo) : vacantPlot) : '';
  const frame = closeUp ? (row.turn < 0 ? width - detailWidth : 0) + ' 0 ' + detailWidth + ' ' : '0 0 ' + width + ' ';
  return '<svg class="park-drawing" viewBox="' + frame + row.height +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + facing(row, backdrop + plot) + '</svg>';
}

function visitorRoute(row, offset) {
  const waypoints = routes[row.size];
  if (!waypoints) return ' V' + (offset + row.height);
  return waypoints.slice(1).map(([step, x]) =>
    ' L' + (center + row.turn * (x - center)) + ' ' + (offset + step * row.height).toFixed(1)).join('');
}

export function parkVisitors(rows, guests) {
  if (!guests) return '';
  let offset = 0;
  const path = 'M' + center + ' ' + Math.round(rows[0].height * .48) + rows.map(row => {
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
