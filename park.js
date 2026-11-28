import { habitatEquipment, lifeStage } from './game.js';

const center = 200;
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

const bendDistance = 72;
const approach = 12;
const curveDepth = rowHeights.small / 2;

function pathBendAt(row, y) {
  const t = Math.max(0, Math.min(1, (Math.min(y, row.height - y) - approach) / (curveDepth - approach)));
  return bendDistance * t * t * (3 - 2 * t);
}

export function pathSegment(row, offset = 0, start = center, direction = 1) {
  const y = distance => offset + direction * distance;
  if (!row.turn) return ' V' + y(row.height);
  const bend = start + row.turn * bendDistance;
  const transition = (curveDepth - approach) / 3;
  return ' V' + y(approach) +
    ' C' + start + ' ' + y(approach + transition) + ' ' + bend + ' ' + y(curveDepth - transition) + ' ' + bend + ' ' + y(curveDepth) +
    ' V' + y(row.height - curveDepth) +
    ' C' + bend + ' ' + y(row.height - curveDepth + transition) + ' ' + start + ' ' + y(row.height - approach - transition) +
    ' ' + start + ' ' + y(row.height - approach) + ' V' + y(row.height);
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
  const access = 'park-access-' + id;
  const accessX = center + row.turn * (pathBendAt(row, 55) + 22);
  const mask = row.turn ? '<mask id="' + access + '" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="' +
    row.height + '"><rect width="400" height="' + row.height + '" fill="white"/><ellipse cx="' + accessX +
    '" cy="55" rx="10" ry="10" fill="black"/></mask>' : '';
  return '<defs>' + paving + mask + '</defs>' + layer(22, surface) +
    '<g' + (mask ? ' mask="url(#' + access + ')"' : '') + '>' + layer(22, edge) + layer(21, curb) +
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
    const structure = stroke(rails, style.shade, 1.9) + stroke(highlights, style.rail, 1.05);
    const shadow = '<g transform="translate(3 2)">' + stroke(horizontal(0), '#392d20', 4, .24) + '</g>';
    return shadow +
      (kind === 'wood' ? structure + panel : panel + structure) + posts;
  }).join('');
  return '<g class="park-fence park-fence-' + kind + ' park-fence-' + (rear ? 'rear' : 'front') + '">' + edges + '</g>';
}

function enclosureFootprint(row, climate) {
  const left = 45;
  const width = center + bendDistance - 30 - left;
  const top = 27;
  const bottom = row.height - 16;
  const face = y => center + pathBendAt(row, y) - 32;
  const mirror = x => row.turn > 0 ? x : 400 - x;
  const shoulder = { forest: 22, dry: 29, savanna: 17 }[climate] ?? 24;
  const frontage = Array.from({ length: 11 }, (_, index) => {
    const y = top + (bottom - 12 - top) * index / 10;
    return [face(y), y];
  });
  const points = [[left + 3, top + shoulder], [left + shoulder, top + 6], ...frontage,
    [left + shoulder, bottom], [left, bottom - 22]].map(([x,y]) => [mirror(x),y]);
  return { left, width, top, bottom, face, mirror, points };
}

function exhibit(item, row, animals, zoo, sceneId) {
  const { left, width, top, bottom, face, mirror, points } = enclosureFootprint(row, item.climate);
  const mid = mirror(left + width / 2);
  const depth = bottom - top;
  const positionX = (fraction, y, padding = 7) => {
    const px = Math.min(left + width * fraction, face(y) - padding);
    return mirror(px);
  };
  const outline = points.map(point => point.join(',')).join(' ');
  const plotId = 'park-plot-' + sceneId;
  const softMask = plotId + '-ground';
  const blur = plotId + '-soft-edge';
  const habitat = {
    forest: { shelter: 'habitat-log', greenery: 'woodland', stones: '#a9a391' },
    dry: { shelter: 'habitat-den', greenery: 'desert', stones: '#cfab78' },
    savanna: { shelter: 'habitat-acacia', greenery: 'acacia', stones: '#c5a06d' },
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

export function parkArt(item, row, animals, zoo, offset = 0, sceneId = item?.id ?? 'entrance') {
  let objects = '';
  if (row.size === 'stand') objects = prop('booth', 254, 18, 107, 100);
  else if (item) objects = exhibit(item, row, animals, zoo, sceneId);
  else if (row.turn) {
    const { points } = enclosureFootprint(row);
    objects = '<polygon class="park-empty-plot" points="' + points.map(point => point.join(',')).join(' ') + '"/>';
  }
  return '<svg class="park-drawing" viewBox="0 0 400 ' + row.height +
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
  return '<svg class="park-visitors" viewBox="0 0 400 ' + offset +
    '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + visitors.map((asset, index) =>
      '<g><animateMotion path="' + path + '" dur="' + duration + 's" begin="-' + index * duration / visitors.length +
      's" repeatCount="indefinite"/><ellipse cx="1" cy="1" rx="4" ry="1.7" fill="#493321" opacity=".38"/>' +
      '<g class="park-guest-step" style="animation-delay:' + index * -.13 + 's">' +
      prop(asset, -7, -18, 14, 18) + '</g></g>').join('') + '</svg>';
}
