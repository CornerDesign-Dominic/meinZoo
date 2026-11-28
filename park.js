import { habitatEquipment, lifeStage } from './game.js';

const center = 200;
const rowHeights = { small: 152, medium: 260, large: 328 };
const fenceStyles = {
  wood: { shade: '#66462d', rail: '#95673e', face: '#c89560', cap: '#dbb589', rails: [11, 5], height: 19, postGap: 42, postWidth: 3.4 },
  mesh: { shade: '#575443', rail: '#817a5c', face: '#89866b', cap: '#b6aa8a', rails: [20, 3], height: 23, postGap: 37, postWidth: 2.6 },
  steel: { shade: '#443c31', rail: '#6d6450', face: '#817961', cap: '#a4987d', rails: [23, 13, 3], height: 26, postGap: 40, postWidth: 3.2 },
};

export function parkRow(item, index, landscape = 0) {
  if (!item) return { height: 144, turn: 0, size: 'entrance' };
  if (!item.area) return { height: rowHeights.small, turn: 0, size: 'stand' };
  const size = item.area <= 100 ? 'small' : item.area <= 250 ? 'medium' : 'large';
  const turn = index % 2 ? -1 : 1;
  if (size === 'small' && item.climate === 'dry' && landscapeVariant(item, landscape) === 0) {
    return { size, height: 245, turn, landscape, illustratedExhibit: true };
  }
  return { size, height: rowHeights[size], turn, landscape };
}

const bendDistance = 72;
const pathLead = .08;
const pathMiddle = .5;
const benchAnchor = row => row.turn ? .34 : .58;
const benchHeight = 27;
const furnitureGround = (row, anchor, height) => Math.max(height + 7, Math.min(row.height - 9, Math.round(row.height * anchor)));

function pathBendAt(fraction) {
  const progress = Math.max(0, 1 - Math.abs(fraction - pathMiddle) / (pathMiddle - pathLead));
  return bendDistance * progress * progress * (3 - 2 * progress);
}

export function pathSegment(row, offset = 0, start = center, direction = 1) {
  const { height, turn } = row;
  const y = fraction => offset + direction * height * fraction;
  if (!turn) return ' V' + y(1);
  if (row.illustratedExhibit) {
    const x = distance => start + turn * distance;
    return ' V' + y(.065) + ' C' + start + ' ' + y(.22) + ' ' + x(78) + ' ' + y(.25) + ' ' + x(78) + ' ' + y(.53) +
      ' C' + x(78) + ' ' + y(.78) + ' ' + start + ' ' + y(.82) + ' ' + start + ' ' + y(.94) + ' V' + y(1);
  }
  const bend = start + turn * bendDistance;
  return ' V' + y(pathLead) + ' C' + start + ' ' + y(.22) + ' ' + bend + ' ' + y(.36) + ' ' + bend + ' ' + y(pathMiddle) +
    ' C' + bend + ' ' + y(.64) + ' ' + start + ' ' + y(.78) + ' ' + start + ' ' + y(1 - pathLead) + ' V' + y(1);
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
  const edge = '#a89476';
  const curb = '#ead3ae';
  const innerEdge = '#bda381';
  const pavingTone = '#6e583a';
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
  // Draw both sides from the route rather than offsetting a thick stroke.
  // The inside curb cannot fold onto itself at the tightest bend.
  const outline = halfWidth => 'M' + (center - halfWidth) + ' 0' + pathSegment(row, 0, center - halfWidth) +
    ' H' + (center + halfWidth) + pathSegment(row, row.height, center + halfWidth, -1) + ' Z';
  const layer = (width, color, opacity = 1) =>
    '<path d="' + outline(width) + '" fill="' + color + '" opacity="' + opacity + '"/>';
  const accessY = furnitureGround(row, benchAnchor(row), benchHeight);
  const side = row.turn || -1;
  const edgeX = center + row.turn * pathBendAt(accessY / row.height) + side * 22;
  const access = 'park-access-' + id;
  const mask = '<mask id="' + access + '" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="' + row.height +
    '"><rect width="400" height="' + row.height + '" fill="white"/><ellipse cx="' + edgeX + '" cy="' +
    accessY + '" rx="8" ry="11" fill="black"/></mask>';
  return '<defs>' + paving + mask + '</defs>' + layer(22, surface) +
    '<g mask="url(#' + access + ')">' + layer(22, edge) + layer(21, curb) + layer(18, innerEdge) +
    '</g>' + layer(17, surface) + layer(17, pavingTone, .08);
}

const decorModels = {
  'bench-wood': { type: 'bench', asset: 'bench' },
  'lamp-iron': { type: 'lamp', asset: 'lamp' },
  'planter-flower': { type: 'planter', asset: 'planter' },
  'trees-green': { type: 'landscape', asset: 'trees' },
  'trees-woodland': { type: 'landscape', asset: 'woodland' },
};

export const landscapeNames = ['Naturpfad', 'Gartenpfad', 'Wildpfad'];

// Each artwork contains three complete rows, stacked by height.
const landscapeOffsets = { small: 0, medium: rowHeights.small, large: rowHeights.small + rowHeights.medium };
const landscapeAtlasHeight = rowHeights.small + rowHeights.medium + rowHeights.large;

export function landscapeVariant(item, fallback = 0) {
  return Number.isInteger(item.landscape) && item.landscape >= 0 && item.landscape < landscapeNames.length ?
    item.landscape : fallback;
}

// Coordinates describe a bend on the right. The left-hand version mirrors the
// complete arrangement so furniture is anchored in the same part of each layout.
const bendFurniture = [
  ['path-bench', 'bench-wood', 0, .34, 30, benchHeight],
  ['path-lamp', 'lamp-iron', 0, .64, 16, 37],
];
const standDecor = [
  ['path-bench', 'bench-wood', 0, .58, 30, benchHeight],
  ['path-lamp', 'lamp-iron', 0, .34, 16, 37],
  ['path-flowers', 'planter-flower', 232, .78, 28, 27],
  ['edge-back', 'trees-woodland', 49, .43, 68, 77],
  ['edge-front', 'trees-green', 10, .91, 66, 81],
  ['edge-outer', 'trees-woodland', 359, .93, 41, 54],
];

function landscapeImage(item, row) {
  const variant = landscapeVariant(item, row.landscape ?? 0);
  const image = './assets/park-landscape-' + (item.climate === 'savanna' ? 'forest' : item.climate) + '-' + variant + '.webp';
  const mirror = row.turn < 0 ? ' transform="translate(400 0) scale(-1 1)"' : '';
  return '<g' + mirror + '><image href="' + image + '" x="0" y="' + -landscapeOffsets[row.size] +
    '" width="400" height="' + landscapeAtlasHeight + '"/></g>';
}

const landscapeEdge = (item, row) => (item.climate === 'forest' || item.climate === 'savanna') ? Math.max(9, Math.round(row.height * .085)) : 9;
const joinDepth = 32;

export function landscapeBackdrop(item, row) {
  if (!item?.area) return '';
  if (row.illustratedExhibit) {
    const flip = row.turn < 0 ? ' transform="translate(400 0) scale(-1 1)"' : '';
    return '<svg class="park-backdrop" width="400" height="' + row.height + '" viewBox="0 0 400 ' + row.height + '" preserveAspectRatio="none"><g' + flip +
      '><image href="./assets/park-reference-meerkat.webp" width="400" height="' + row.height +
      '" preserveAspectRatio="none"/></g></svg>';
  }
  const atlasEdge = landscapeEdge(item, row);
  return '<svg class="park-backdrop" width="400" height="' + row.height +
    '" viewBox="0 ' + atlasEdge + ' 400 ' + (row.height - atlasEdge * 2) +
    '" preserveAspectRatio="none" overflow="hidden">' + landscapeImage(item, row) + '</svg>';
}

export function parkJoin(item, row) {
  if (!item.area) return '';
  const climate = row.illustratedExhibit || item.climate === 'savanna' ? 'forest' : item.climate;
  const fade = 'park-join-' + item.id;
  const bank = 'M0 0H178V32H0Z M222 0H400V32H222Z';
  return '<svg class="park-join" viewBox="0 0 400 ' + joinDepth + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<defs><linearGradient id="' + fade + '" x2="0" y1="0" y2="1">' +
    '<stop stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="white" stop-opacity=".88"/>' +
    '<stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>' +
    '<mask id="' + fade + '-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="' + joinDepth + '">' +
    '<path d="' + bank + '" fill="url(#' + fade + ')"/></mask></defs>' +
    '<image href="./assets/park-' + climate + '.webp" width="400" height="' + joinDepth +
    '" preserveAspectRatio="xMidYMid slice" mask="url(#' + fade + '-mask)"/></svg>';
}

function furniture(item, row, zoo, sceneId) {
  if (row.size === 'entrance') return '';
  const slots = row.size === 'stand' ? standDecor : bendFurniture;
  return [...slots].sort((a, b) => a[3] - b[3]).map(([slot, fallback, x, anchor, width, height]) => {
    const original = decorModels[fallback];
    const selected = decorModels[zoo.parkDecor?.[item.id]?.[slot]];
    const isFurniture = slot === 'path-bench' || slot === 'path-lamp';
    const model = isFurniture && selected?.type === original.type ? selected : original;
    const groundY = furnitureGround(row, anchor, height);
    if (!isFurniture) return prop(model.asset, x, groundY - height, width, height);

    const side = row.turn || -1;
    const alongPath = groundY / row.height;
    const pathEdge = center + row.turn * pathBendAt(alongPath) + side * 22;
    const bench = slot === 'path-bench';
    const baseX = pathEdge + side * (bench ? 11 : 6);
    const tangentX = row.turn * (pathBendAt(alongPath + .005) - pathBendAt(alongPath - .005));
    const tangent = Math.atan2(row.height * .01, tangentX) * 180 / Math.PI;
    const authoredAxis = side > 0 ? 34 : 146;
    const rotation = bench ? tangent - authoredAxis : 0;
    const flip = bench && side > 0 ? ' scale(-1 1)' : '';
    const paving = 'url(#park-stone-' + sceneId + ')';
    const base = bench ?
      '<path d="M' + pathEdge + ' ' + (groundY - 15) + 'Q' + (baseX + side * 12) + ' ' + (groundY - 9) +
      ' ' + (baseX + side * 9) + ' ' + groundY + 'Q' + (baseX + side * 7) + ' ' + (groundY + 10) +
      ' ' + pathEdge + ' ' + (groundY + 11) + 'L' + (pathEdge - side * 4) + ' ' + (groundY + 11) +
      'V' + (groundY - 15) + 'Z" fill="' + paving + '"/>' :
      '<ellipse cx="' + baseX + '" cy="' + groundY + '" rx="4" ry="2.2" fill="#baab96" stroke="#7f715d" stroke-width=".6"/>';
    return '<g data-decor-slot="' + slot + '">' + base +
      '<g transform="translate(' + baseX + ' ' + groundY + ') rotate(' + rotation + ')' + flip + '">' +
      '<ellipse cx="1" cy="0" rx="' + (bench ? 11 : 3) + '" ry="' + (bench ? 3.3 : 1.5) + '" fill="#241b1548"/>' +
      prop(model.asset, -width / 2, -height, width, height) + '</g></g>';
  }).join('');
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
    const structure = stroke(rails, style.shade, 1.9) + stroke(highlights, style.rail, 1.05);
    const shadow = '<g transform="translate(3 2)">' + stroke(horizontal(0), '#392d20', 4, .24) + '</g>';
    return shadow +
      (kind === 'wood' ? structure + panel : panel + structure) + posts;
  }).join('');
  return '<g class="park-fence park-fence-' + kind + ' park-fence-' + (rear ? 'rear' : 'front') + '">' + edges + '</g>';
}

function exhibit(item, row, animals, zoo, sceneId) {
  const inset = row.size === 'small' ? 6 : row.size === 'medium' ? 3 : 0;
  const left = 43 + inset;
  const width = center + bendDistance - 30 - left;
  const x = row.turn > 0 ? left : 400 - left - width;
  const mid = x + width / 2;
  const top = 34;
  const bottom = row.height - 13;
  const depth = bottom - top;
  const face = y => center + pathBendAt(y / row.height) - 33;
  const frontage = Array.from({ length: 9 }, (_, index) => {
    const y = top + (bottom - 10 - top) * index / 8;
    return [face(y), y];
  });
  const points = [[left, top + 27], [left + 24, top + 3], ...frontage, [left + 22, bottom]]
    .map(([px, py]) => [row.turn > 0 ? px : 400 - px, py]);
  const positionX = (fraction, y, padding = 7) => {
    const px = Math.min(left + width * fraction, face(y) - padding);
    return row.turn > 0 ? px : 400 - px;
  };
  const outline = points.map(point => point.join(',')).join(' ');
  const plotId = 'park-plot-' + sceneId;
  const softMask = plotId + '-ground';
  const blur = plotId + '-soft-edge';
  const habitat = {
    forest: { shelter: 'habitat-log', stones: '#a9a391', leaves: ['#35552b', '#6d8d42', '#9fa653'] },
    dry: { shelter: 'habitat-den', stones: '#cfab78', leaves: ['#777649', '#9d9958', '#b8a468'] },
    savanna: { shelter: 'habitat-acacia', stones: '#c5a06d', leaves: ['#5c6534', '#89934a', '#ba9e50'] },
  }[item.climate];
  const { plants: plantCount, water: waterLevel } = habitatEquipment(animals[0]?.kind);
  const spacious = row.size !== 'small';
  const shelterWidth = spacious ? 90 : 63;
  const shelterHeight = spacious ? 73 : 49;
  const shelter = prop(habitat.shelter, mid - shelterWidth / 2, top + (spacious ? 9 : 0), shelterWidth, shelterHeight);
  const verge = [[.14, .69], [.84, .49], [.19, .81], [.81, .80], [.26, .35], [.77, .29]];
  const plants = verge.slice(0, plantCount * (spacious ? 3 : 2)).map(([horizontal, vertical], index) => {
    const py = top + depth * vertical;
    const px = positionX(horizontal, py, 12);
    const colors = habitat.leaves;
    return '<g transform="translate(' + px + ' ' + py + ') scale(' + (index % 2 ? 1 : .78) + ')">' +
      '<ellipse rx="10" ry="4" fill="#2b291f50"/>' +
      '<path d="M-8 0Q-13-11-12-14Q-6-12-2-4Q-6-13-1-20Q3-15 3-5Q6-15 12-15Q11-9 6-4Q14-10 15-5Q13-1 5 1Z" fill="' + colors[0] + '"/>' +
      '<path d="M-4 0Q-9-12-10-12Q-3-14 0-2Q0-13 3-15Q6-10 4-1Q9-10 12-9Q12-4 6 1Z" fill="' + colors[1] + '"/>' +
      '<path d="M-3-2Q-4-8-7-10M3-2Q7-7 9-8" fill="none" stroke="' + colors[2] + '" stroke-width="1.2" stroke-linecap="round"/></g>';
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
  const positions = [[.31, .64], [.55, .81], [.39, .88], [.50, .63], [.22, .79], [.59, .51], [.30, .50], [.69, .92], [.20, .62], [.48, .73]];
  const bodies = animals.slice(0, 10).map((animal, index) => {
    const [horizontal, vertical] = positions[index];
    const ay = top + depth * vertical;
    const size = { meerkat: 18, fox: 27, lion: 37 }[animal.kind] *
      (lifeStage(zoo, animal) === 'Jungtier' ? .68 : 1) * (.86 + vertical * .16);
    const ax = positionX(horizontal, ay, size * .48);
    const turn = (index % 2 === 0) === (row.turn > 0) ? 1 : -1;
    const body = '<g transform="translate(' + ax + ' ' + ay + ')">' +
      '<ellipse cx="' + (size * .13) + '" cy="-1" rx="' + (size * .28) + '" ry="' + (size * .075) +
      '" fill="#332514" opacity=".27" transform="rotate(-12)"/>' +
      '<ellipse rx="' + (size * .15) + '" ry="1.5" fill="#302615" opacity=".48"/>' +
      '<image href="./assets/' + animal.kind + '-sprite.webp" x="' + (-size / 2) + '" y="' + (-size) +
      '" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMax meet" transform="scale(' + turn + ' 1)"/></g>';
    return { y: ay, markup: body };
  });
  bodies.push({ y: top + (spacious ? 9 : 0) + shelterHeight, markup: shelter });
  bodies.push({ y: waterY + 4, markup: water });
  const inhabitants = bodies.sort((a, b) => a.y - b.y).map(body => body.markup).join('');
  return '<defs><clipPath id="' + plotId + '"><polygon points="' + outline + '"/></clipPath>' +
    '<filter id="' + blur + '" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="4"/></filter>' +
    '<mask id="' + softMask + '" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="' + row.height +
    '"><polygon points="' + outline + '" fill="white" stroke="white" stroke-width="9" filter="url(#' + blur + ')"/></mask></defs>' +
    '<image href="./assets/park-' + item.climate + '.webp" x="0" y="0" width="400" height="' + row.height +
    '" preserveAspectRatio="xMidYMid slice" mask="url(#' + softMask + ')"/>' +
    clearing + fenceMarkup(points, item.fence, true) + stones + plants + inhabitants + fenceMarkup(points, item.fence, false);
}

export function parkArt(item, row, animals, zoo, offset = 0, sceneId = item?.id ?? 'entrance', showBackdrop = true) {
  let objects;
  if (row.size === 'entrance') {
    objects = '';
  } else if (row.size === 'stand') {
    objects = prop('booth', 254, 18, 107, 100);
  } else if (row.illustratedExhibit) {
    objects = illustratedExhibit(item, row, animals, zoo);
  } else {
    objects = exhibit(item, row, animals, zoo, sceneId);
  }
  return '<svg class="park-drawing" viewBox="0 0 400 ' + row.height +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + (showBackdrop ? landscapeBackdrop(item, row) : '') + (row.illustratedExhibit ? '' : walkway(row, sceneId, offset) + furniture(item, row, zoo, sceneId)) + objects + '</svg>';
}

function illustratedExhibit(pen, row, animals, zoo) {
  const mirror = x => row.turn > 0 ? x : 400 - x;
  const points = [[35, 72], [49, 55], [74, 45], [105, 41], [148, 41], [174, 45], [194, 51],
    [207, 64], [212, 84], [215, 111], [216, 139], [213, 163], [203, 181], [184, 193],
    [157, 200], [117, 201], [80, 198], [53, 190], [38, 177], [31, 160], [29, 139], [29, 113], [31, 89]]
    .map(([x,y]) => [mirror(x),y]);
  const positions = [[111,105], [159,116], [123,154], [78,141], [95,170], [170,149]];
  const bodies = animals.slice(0, positions.length).map((animal, index) => {
    const [rawX,y] = positions[index];
    const x = mirror(rawX);
    const size = ({ fox: 26, meerkat: 19, lion: 32 })[animal.kind] * (lifeStage(zoo, animal) === 'Jungtier' ? .66 : 1);
    return {y, art: '<ellipse cx="' + x + '" cy="' + y + '" rx="6" ry="2" fill="#3c291f66"/>' +
      '<image href="./assets/' + animal.kind + '-sprite.webp" x="' + (x - size / 2) + '" y="' + (y - size) +
      '" width="' + size + '" height="' + size + '" preserveAspectRatio="xMidYMax meet"/>'};
  }).sort((a,b) => a.y - b.y).map(body => body.art).join('');
  const decor = zoo.parkDecor?.[pen.id];
  const asset = (slot, type) => {
    const model = decorModels[decor?.[slot]];
    return model?.type === type ? model.asset : type;
  };
  const { water } = habitatEquipment(animals[0]?.kind);
  return fenceMarkup(points, pen.fence, true, 10) +
    (water ? '<ellipse cx="' + mirror(81) + '" cy="156" rx="' + (water === 2 ? 15 : 7) +
      '" ry="' + (water === 2 ? 7 : 3) + '" fill="#7baaa4" stroke="#bc9e73" stroke-width="2"/>' : '') +
    bodies + fenceMarkup(points, pen.fence, false, 10) +
    '<g transform="translate(' + mirror(318) + ' 151)' + (row.turn > 0 ? ' scale(-1 1)' : '') +
    '"><ellipse rx="11" ry="3" fill="#40281955"/>' + prop(asset('path-bench','bench'), -15,-27,30,27) + '</g>' +
    prop(asset('path-lamp','lamp'), mirror(318) - 8, 76, 16, 35);
}

export function parkCanopy(row) {
  if (!row.overlapCanopy) return '';
  const x = row.turn > 0 ? 7 : 321;
  return '<svg class="park-canopy" viewBox="0 0 400 76" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
    prop('trees', x, 0, 72, 76) + '</svg>';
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
  return '<svg class="park-visitors" viewBox="0 0 400 ' + offset +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + visitors.map((asset, index) =>
      '<g><animateMotion path="' + path + '" dur="' + duration + 's" begin="-' + index * duration / visitors.length +
      's" repeatCount="indefinite"/><ellipse cx="1" cy="1" rx="4" ry="1.7" fill="#493321" opacity=".38"/>' +
      '<g class="park-guest-step" style="animation-delay:' + index * -.13 + 's">' +
      prop(asset, -7, -18, 14, 18) + '</g></g>').join('') + '</svg>';
}

export function parkGround(item) {
  return item?.area ? item.climate : 'forest';
}
