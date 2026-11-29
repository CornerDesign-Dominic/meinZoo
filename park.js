import { habitatEquipment } from './game.js';
import { selectAnimalPoses } from './animal-poses.js';

const center = 200;
const pathHalfWidth = 22;
const camera = '36 0 328 ';
const fenceGap = 8;
const rowHeights = { small: 152, medium: 260, large: 328 };
const fenceStyles = {
  wood: { shade: '#66462d', rail: '#95673e', face: '#c89560', cap: '#dbb589', rails: [11, 5], height: 19, postGap: 42, postWidth: 3.4 },
  mesh: { shade: '#575443', rail: '#817a5c', face: '#89866b', cap: '#b6aa8a', rails: [20, 3], height: 23, postGap: 37, postWidth: 2.6 },
  steel: { shade: '#443c31', rail: '#6d6450', face: '#817961', cap: '#a4987d', rails: [23, 13, 3], height: 26, postGap: 40, postWidth: 3.2 },
};

export function parkRow(item, index) {
  if (!item) return { height: 144, turn: 0, size: 'entrance' };
  if (!item.area) return { height: rowHeights.small, turn: 0, size: 'stand' };
  const size = item.area <= 100 ? 'small' : item.area <= 250 ? 'medium' : 'large';
  return { size, height: rowHeights[size], turn: index % 2 ? -1 : 1 };
}

const bendDistance = 67;
const approach = 7;
const curveDepth = rowHeights.small / 2;
const meander = 11;

function pathBendAt(row, y) {
  const t = Math.max(0, Math.min(1, (Math.min(y, row.height - y) - approach) / (curveDepth - approach)));
  const span = row.height - 2 * curveDepth;
  const between = span > 0 ? Math.max(0, Math.min(1, (y - curveDepth) / span)) : 0;
  return bendDistance * t * t * (3 - 2 * t) + meander * Math.sin(Math.PI * between) ** 2;
}

export function pathSegment(row, offset = 0) {
  const y = distance => offset + distance;
  if (!row.turn) return ' V' + y(row.height);
  const steps = Math.ceil(row.height / 4);
  return Array.from({ length: steps }, (_, index) => {
    const localY = row.height * (index + 1) / steps;
    return ' L' + (center + row.turn * pathBendAt(row, localY)).toFixed(2) + ' ' + y(localY).toFixed(2);
  }).join('');
}

function prop(name, x, y, width, height) {
  return '<image href="./assets/park-' + name + '.webp" x="' + x + '" y="' + y + '" width="' + width +
    '" height="' + height + '"/>';
}

function walkway(row, id, offset) {
  const entrance = row.size === 'entrance';
  const stone = 'park-stone-' + id;
  const fade = 'park-fade-' + id;
  const paving = '<pattern id="' + stone + '" patternUnits="userSpaceOnUse" y="' + -(offset % 24) + '" width="28" height="24">' +
    '<image href="./assets/park-paving.webp" width="28" height="24" preserveAspectRatio="none"/></pattern>';
  const surface = 'url(#' + stone + ')';
  const edge = '#897354';
  const curb = '#d3b78c';
  const innerEdge = '#bc9d76';
  const pavingTone = '#7d6249';
  if (entrance) {
    const lead = 18;
    const top = row.height - lead;
    const d = 'M200 ' + top + 'V' + row.height;
    return '<defs>' + paving + '<linearGradient id="' + fade + '-gradient" x2="0" y2="1">' +
      '<stop stop-color="white" stop-opacity="0"/><stop offset=".9" stop-color="white"/></linearGradient>' +
      '<mask id="' + fade + '"><rect x="176" y="' + top + '" width="48" height="' + lead +
      '" fill="url(#' + fade + '-gradient)"/></mask></defs>' +
      '<g fill="none" mask="url(#' + fade + ')">' +
      '<path d="' + d + '" stroke="' + edge + '" stroke-width="44"/>' +
      '<path d="' + d + '" stroke="' + curb + '" stroke-width="42"/>' +
      '<path d="' + d + '" stroke="' + innerEdge + '" stroke-width="36"/>' +
      '<path d="' + d + '" stroke="' + surface + '" stroke-width="34"/>' +
      '<path d="' + d + '" stroke="' + pavingTone + '" stroke-width="34" opacity=".08"/></g>';
  }
  // The lookout widens away from the fence so its footing clears the curb.
  // Its outside edges use the same profile for paving, curb and footing.
  const outlookY = row.height / 2;
  const sectionCount = Math.ceil(row.height / 2);
  const samples = Array.from({ length: sectionCount + 1 }, (_, index) => row.height * index / sectionCount);
  const edgePoint = (halfWidth, side, y) => {
    const distance = Math.abs(y - outlookY);
    const widen = row.turn && distance < 42 ? Math.cos(distance * Math.PI / 84) ** 2 : 0;
    const extension = side === row.turn ? widen * 12 : 0;
    const x = center + row.turn * pathBendAt(row, y) + side * (halfWidth + extension);
    return x.toFixed(2) + ' ' + y.toFixed(2);
  };
  const outline = halfWidth => 'M' + samples.map(y => edgePoint(halfWidth, -1, y)).join('L') +
    'L' + [...samples].reverse().map(y => edgePoint(halfWidth, 1, y)).join('L') + 'Z';
  const layer = (width, color, opacity = 1, extra = '') =>
    '<path' + extra + ' d="' + outline(width) + '" fill="' + color + '" opacity="' + opacity + '"/>';
  const access = 'park-access-' + id;
  const benchX = center + row.turn * (pathBendAt(row, 55) + pathHalfWidth);
  const mask = row.turn ? '<mask id="' + access + '" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="' +
    row.height + '"><rect width="400" height="' + row.height + '" fill="white"/><ellipse cx="' + benchX +
    '" cy="55" rx="10" ry="10" fill="black"/></mask>' : '';
  return '<defs>' + paving + mask + '</defs>' +
    layer(pathHalfWidth, surface, 1, row.turn ? ' class="park-overlook"' : '') +
    '<g' + (mask ? ' mask="url(#' + access + ')"' : '') + '>' + layer(pathHalfWidth, edge) + layer(21, curb) +
    layer(18, innerEdge) + '</g>' + layer(17, surface) + layer(17, pavingTone, .08);
}

function parkBackdrop(row) {
  if (row.size === 'entrance') return '';
  const flip = row.turn < 0 ? ' transform="translate(400 0) scale(-1 1)"' : '';
  const asset = row.size === 'stand' ? 'stand' : row.size;
  return '<g' + flip + '><image href="./assets/park-row-' + asset + '.webp" width="400" height="' +
    row.height + '" preserveAspectRatio="none"/></g>';
}

function fenceMarkup(points, kind, rear, split = 4) {
  const style = fenceStyles[kind];
  const segments = points.map((_, index) => index).filter(index => rear ? index < split : index >= split);
  const stroke = (path, color, width, opacity = 1) =>
    '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="' + width +
    '" stroke-opacity="' + opacity + '" stroke-linecap="round"/>';
  const edgeLengths = points.map(([x, y], index) => {
    const [ex, ey] = points[(index + 1) % points.length];
    return Math.hypot(ex - x, ey - y);
  });
  const distances = edgeLengths.reduce((offsets, length) => [...offsets, offsets.at(-1) + length], [0]);
  const postCount = Math.round(distances.at(-1) / style.postGap);
  const postInterval = distances.at(-1) / postCount;
  const edges = segments.map(index => {
    const [x, y] = points[index];
    const [ex, ey] = points[(index + 1) % points.length];
    const length = edgeLengths[index];
    const point = (t, height) => (x + (ex - x) * t).toFixed(1) + ' ' +
      (y + (ey - y) * t - height * .69).toFixed(1);
    const horizontal = height => 'M' + point(0, height) + 'L' + point(1, height);
    const rails = style.rails.map(horizontal).join('');
    const highlights = style.rails.map(height => horizontal(height + 0.8)).join('');
    const firstPost = Math.ceil(distances[index] / postInterval);
    const lastPost = Math.ceil(distances[index + 1] / postInterval);
    const posts = Array.from({ length: lastPost - firstPost }, (_, step) => {
      const t = ((firstPost + step) * postInterval - distances[index]) / length;
      const post = 'M' + point(t, style.height) + 'L' + point(t, 0);
      const cap = 'M' + point(t, style.height) + 'l0 .8';
      return stroke(post, style.shade, style.postWidth + .7) + stroke(post, style.rail, style.postWidth) +
        stroke(cap, style.cap, style.postWidth - 0.3);
    }).join('');
    let panel = '';
    if (kind === 'mesh') {
      const cells = Math.max(2, Math.round(length / 5));
      const wire = Array.from({ length: cells }, (_, cell) => {
        const start = cell / cells;
        const middle = (cell + 0.5) / cells;
        const end = (cell + 1) / cells;
        return 'M' + point(start, 20) + 'L' + point(end, 14) + 'L' + point(start, 8) +
          'L' + point(middle, 3) + 'M' + point(end, 20) + 'L' + point(start, 14) + 'L' + point(end, 8) +
          'L' + point(middle, 3);
      }).join('');
      panel = stroke(wire, style.face, 0.55, 0.82);
    } else if (kind === 'wood') {
      const pickets = Math.max(1, Math.round(length / 7));
      const boards = Array.from({ length: pickets }, (_, index) => {
        const t = (index + 0.5) / pickets;
        return 'M' + point(t, 14) + 'L' + point(t, 2);
      }).join('');
      panel = stroke(boards, style.shade, 4.8) + stroke(boards, style.face, 3.6) +
        stroke(boards, style.cap, 0.45, 0.75);
    }
    const structure = stroke(rails, style.shade, 2.3) + stroke(highlights, style.cap, .85, .76);
    const shadow = '<g transform="translate(3 2)">' + stroke(horizontal(0), '#392d20', 4, .24) + '</g>';
    const foundation = stroke(horizontal(-1), '#675540', 5) + stroke(horizontal(0), '#b29b77', 3.35) +
      stroke(horizontal(.75), '#dcc4a1', 1.15);
    const stoneCount = Math.max(1, Math.round(length / 8));
    const joints = Array.from({ length: stoneCount }, (_, step) => {
      const t = (step + .6) / stoneCount;
      return 'M' + point(t, 1.3) + 'L' + point(t, -1.5);
    }).join('');
    return shadow + foundation + stroke(joints, '#786549', .65, .67) +
      (kind === 'wood' ? structure + panel : panel + structure) + posts;
  }).join('');
  return '<g class="park-fence park-fence-' + kind + ' park-fence-' + (rear ? 'rear' : 'front') + '">' + edges + '</g>';
}

function enclosureFootprint(row) {
  const left = 45;
  const width = center + bendDistance - 30 - left;
  const top = 27;
  const bottom = row.height - 16;
  const face = y => center + pathBendAt(row, y) - pathHalfWidth - fenceGap;
  const mirror = x => row.turn > 0 ? x : 400 - x;
  const shoulder = 24;
  const frontage = Array.from({ length: 11 }, (_, index) => {
    const y = top + (bottom - 12 - top) * index / 10;
    return [face(y), y];
  });
  const points = [[left + 3, top + shoulder], [left + shoulder, top + 6], ...frontage,
    [left + shoulder, bottom], [left, bottom - 22]].map(([x,y]) => [mirror(x),y]);
  return { left, width, top, bottom, face, mirror, points };
}

function exhibit(item, row, animals, zoo, sceneId) {
  const { left, width, top, bottom, face, mirror, points } = enclosureFootprint(row);
  const mid = mirror(left + width / 2);
  const depth = bottom - top;
  const positionX = (fraction, y, padding = 7) => {
    const px = Math.min(left + width * fraction, face(y) - padding);
    return mirror(px);
  };
  const outline = points.map(point => point.join(',')).join(' ');
  const plotId = 'park-plot-' + sceneId;
  const habitat = {
    forest: { shelter: 'habitat-log', greenery: 'woodland', stones: '#a9a391' },
    dry: { shelter: 'habitat-den', greenery: 'desert', stones: '#cfab78' },
    savanna: { shelter: 'habitat-acacia', greenery: 'acacia', stones: '#c5a06d' },
  }[item.climate];
  const { plants: plantCount, water: waterLevel } = habitatEquipment(animals[0]?.kind ?? item.kind);
  const spacious = row.size !== 'small';
  const shelterWidth = spacious ? 90 : 63;
  const shelterHeight = spacious ? 73 : 49;
  const shelter = prop(habitat.shelter, mid - shelterWidth / 2, top + (spacious ? 9 : 0), shelterWidth, shelterHeight);
  const verge = [[.14, .69], [.84, .49], [.19, .81], [.81, .80], [.26, .35], [.77, .29]];
  const plants = verge.slice(0, plantCount * (spacious ? 3 : 2)).map(([horizontal, vertical], index) => {
    const py = top + depth * vertical;
    const px = positionX(horizontal, py, 12);
    const size = index % 2 ? 29 : 23;
    return '<g clip-path="url(#' + plotId + ')"><ellipse cx="' + px + '" cy="' + py +
      '" rx="8" ry="3" fill="#2b291f45"/>' + prop(habitat.greenery, px - size / 2, py - size, size, size) + '</g>';
  }).join('');
  const stones = [[.12, .53], [.89, .58], [.26, .85], [.80, .34]].map(([horizontal, vertical], index) =>
    '<g transform="translate(' + positionX(horizontal, top + depth * vertical, 10) + ' ' + (top + depth * vertical) + ') scale(' + (index % 2 ? .75 : 1) + ')">' +
    '<ellipse rx="8" ry="3" fill="#332a2255"/><path d="m-7 0 2-5 6-2 5 3 2 4-5 2z" fill="' + habitat.stones + '"/>' +
    '<path d="m-5-5 6-2 5 3-5 1z" fill="#fff2cf44"/><ellipse cx="9" cy="2" rx="2.8" ry="1.4" fill="' + habitat.stones + '"/></g>'
  ).join('');
  const waterY = top + depth * (spacious ? .71 : .73);
  const waterX = positionX(.69, waterY, 25);
  const water = waterLevel ? '<g transform="translate(' + waterX + ' ' + waterY + ')">' + (waterLevel === 2 ?
    '<path d="M-21 2Q-21-11-7-12Q1-16 11-10Q22-8 21 1Q22 10 8 11Q-6 16-19 7Z" fill="#302a2266" transform="translate(2 3)"/>' +
    '<path d="M-21 2Q-21-11-7-12Q1-16 11-10Q22-8 21 1Q22 10 8 11Q-6 16-19 7Z" fill="#579b95" stroke="' + habitat.stones + '" stroke-width="3"/>' +
    '<path d="M-16 1Q-11-8-3-8Q4-9 8-6M-12 5Q-6 6 0 4M4 4Q11 3 15 1" fill="none" stroke="#d1e9bf" opacity=".7" stroke-width="1.2" stroke-linecap="round"/>' :
    '<ellipse cy="3" rx="10" ry="4" fill="#332c2455"/><path d="M-9-2l2 6q7 4 14 0l2-6" fill="#6d7062"/>' +
    '<ellipse cy="-2" rx="9" ry="4" fill="#67a79f" stroke="#aea88e" stroke-width="2.1"/>' +
    '<path d="M-4-2q3-2 6-1" fill="none" stroke="#d6ede2" stroke-width=".8" stroke-linecap="round"/>') + '</g>' : '';
  const track = 'M' + mid + ' ' + (top + depth * .23) + ' Q' + (mid - 21) + ' ' + (top + depth * .42) +
    ' ' + (mid - 14) + ' ' + (top + depth * .59) + ' T' + (mid + 5) + ' ' + (top + depth * .89);
  const clearing = '<path d="' + track + '" fill="none" stroke="' + habitat.stones +
    '" stroke-width="' + (spacious ? 26 : 17) + '" stroke-linecap="round" opacity=".18" clip-path="url(#' + plotId + ')"/>';
  const focusX = .43;
  const focusY = .65;
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const poses = selectAnimalPoses(zoo, animals, Date.now(), { reducedMotion });
  const bodies = poses.map(({ animal, path, young }) => {
    const ay = top + depth * focusY;
    const size = { meerkat: 34, fox: 43, lion: 53 }[animal.kind] * (young ? .76 : 1);
    const ax = positionX(focusX, ay, size * .48);
    const turn = row.turn > 0 ? 1 : -1;
    const body = '<g transform="translate(' + ax + ' ' + ay + ')">' +
      '<ellipse cx="' + (size * .13) + '" cy="-1" rx="' + (size * .28) + '" ry="' + (size * .075) +
      '" fill="#332514" opacity=".27" transform="rotate(-12)"/>' +
      '<ellipse rx="' + (size * .15) + '" ry="1.5" fill="#302615" opacity=".48"/>' +
      '<image data-park-animal="' + animal.id + '" href="' + path + '" x="' + (-size / 2) + '" y="' + (-size) +
      '" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMax meet" transform="scale(' + turn + ' 1)"/></g>';
    return { y: ay, markup: body };
  });
  bodies.push({ y: top + (spacious ? 9 : 0) + shelterHeight, markup: shelter });
  bodies.push({ y: waterY + 4, markup: water });
  const inhabitants = bodies.sort((a, b) => a.y - b.y).map(body => body.markup).join('');
  return '<defs><clipPath id="' + plotId + '"><polygon points="' + outline + '"/></clipPath>' +
    '</defs><polygon points="' + outline + '" fill="#463f2a" opacity=".23" transform="translate(2 3)"/>' +
    '<image href="./assets/park-' + item.climate + '.webp" x="0" y="0" width="400" height="' + row.height +
    '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + plotId + ')"/>' +
    '<polygon points="' + outline + '" fill="none" stroke="#796747" stroke-width="4" stroke-linejoin="round"/>' +
    '<polygon points="' + outline + '" fill="none" stroke="#ccba8d" stroke-width="1.55" stroke-linejoin="round"/>' +
    clearing + fenceMarkup(points, item.fence, true) + stones + plants + inhabitants + fenceMarkup(points, item.fence, false) + animalCount(row, animals.length);
}

function animalCount(row, count) {
  const y = Math.round(row.height / 2);
  const x = center + row.turn * (pathBendAt(row, y) - pathHalfWidth - fenceGap - 13);
  return '<g class="park-animal-count" transform="translate(' + x + ' ' + y + ')">' +
    '<ellipse cy="7" rx="8" ry="2" fill="#43392166"/><path d="M-6-2V6M6-2V6" stroke="#725338" stroke-width="2"/>' +
    '<rect x="-10" y="-10" width="20" height="12" rx="2" fill="#775638" stroke="#d7b48a" stroke-width="1"/>' +
    '<text x="0" y="-1" fill="#fff2da" font-family="system-ui,sans-serif" font-size="9" font-weight="700" text-anchor="middle">' +
    count + '</text></g>';
}

export function parkArt(item, row, animals, zoo, offset = 0, sceneId = item?.id ?? 'entrance') {
  let objects = '';
  if (row.size === 'stand') objects = prop('booth', 254, 18, 107, 100);
  else if (item) objects = exhibit(item, row, animals, zoo, sceneId);
  else if (row.turn) {
    const { points } = enclosureFootprint(row);
    objects = '<polygon class="park-empty-plot" points="' + points.map(point => point.join(',')).join(' ') + '"/>';
  }
  return '<svg class="park-drawing" viewBox="' + camera + row.height +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
    parkBackdrop(row) + walkway(row, sceneId, offset) + objects + '</svg>';
}

export function parkVisitors(rows, guests) {
  if (!guests) return '';
  let offset = 0;
  const path = 'M' + center + ' ' + Math.round(rows[0].height * .48) + rows.map(row => {
    const segment = pathSegment(row, offset);
    offset += row.height;
    return segment;
  }).join('');
  const duration = Math.max(14, offset / 22);
  const visitors = ['guest-rust', 'guest-teal', 'guest-ochre', 'guest-teal'].slice(0, Math.min(4, Math.ceil(guests / 35)));
  return '<svg class="park-visitors" viewBox="' + camera + offset +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + visitors.map((asset, index) =>
      '<g><animateMotion path="' + path + '" dur="' + duration + 's" begin="-' + index * duration / visitors.length +
      's" repeatCount="indefinite"/><ellipse cx="1" cy="1" rx="4" ry="1.7" fill="#493321" opacity=".38"/>' +
      '<g class="park-guest-step" style="animation-delay:' + index * -.13 + 's">' +
      prop(asset, -7, -18, 14, 18) + '</g></g>').join('') + '</svg>';
}
