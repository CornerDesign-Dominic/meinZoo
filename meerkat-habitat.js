// Coordinates are percentages of the artwork. Each rest point has a private
// spur off the clockwise circuit. Rear places come first, left to right.
const places = [
  { rest: [18, 37], junction: [18, 49], bend: [18, 42], pose: 1 },
  { rest: [42, 38], junction: [42, 49], pose: 2 },
  { rest: [64, 32], junction: [64, 49], bend: [63, 42], pose: 1 },
  { rest: [84, 36], junction: [84, 49], bend: [84, 42], pose: 1 },
  { rest: [85, 78], junction: [85, 68], pose: 2, turn: [[92, 51], [95, 57], [95, 61], [92, 66]] },
  { rest: [63, 75], junction: [63, 68], bend: [65.5, 73.6], pose: 1 },
  { rest: [39, 77], junction: [39, 68], pose: 1 },
  { rest: [15, 79], junction: [15, 68], pose: 2 },
];

const roundDuration = 9;
const spurDuration = 1.25;
const leftTurn = [[8, 66], [5, 61], [5, 57], [8, 51]];

function route(points) {
  let length = 0;
  const segments = points.slice(1).map((end, index) => {
    const [x, y] = points[index];
    const dx = end[0] - x;
    const dy = end[1] - y;
    const start = length;
    length += Math.hypot(dx, dy * 2 / 3);
    return { x, y, dx, dy, start, end: length };
  });
  return { length, segments };
}

const spurs = places.map(({ junction, bend, rest }) => route(bend ? [junction, bend, rest] : [junction, rest]));
const circuit = places.map(({ junction }, index) => {
  const next = places[(index + 1) % places.length];
  const turn = next.turn ?? (index === places.length - 1 ? leftTurn : []);
  return route([junction, ...turn, next.junction]);
});

function walk(path, progress, reverse = false, facing = 1) {
  const distance = path.length * (reverse ? 1 - progress : progress);
  const segment = path.segments.find(({ end }) => distance <= end) ?? path.segments.at(-1);
  const fraction = (distance - segment.start) / (segment.end - segment.start);
  return {
    x: segment.x + segment.dx * fraction,
    y: segment.y + segment.dy * fraction,
    facing: Math.sign(segment.dx) * (reverse ? -1 : 1) || facing,
    pose: 0,
  };
}

export function meerkatPlace(index, count) {
  if (index >= places.length) {
    // Older saves can have more residents than the current enclosure allows.
    return { x: 23 + (index - places.length) % 5 * 13, y: 58 + Math.floor((index - places.length) / 5) % 3 * 3, facing: 1, pose: 2 };
  }
  const slot = Math.floor(index * places.length / Math.min(count, places.length));
  const { rest: [x, y], pose } = places[slot];
  return { x, y, facing: slot < 4 ? 1 : -1, pose };
}

export function meerkatPosition(index, count, seconds) {
  if (index >= places.length) return meerkatPlace(index, count);
  const round = Math.floor(seconds / roundDuration);
  const elapsed = seconds % roundDuration;
  const slot = Math.floor(index * places.length / Math.min(count, places.length));
  const position = (slot + round) % places.length;
  const facing = position < 4 ? 1 : -1;
  const pauses = (index + round % 7) % 2 === 0;
  const restDuration = 2.4 + (slot % 3) * .35;
  const departure = pauses ? 2 * spurDuration + restDuration : 0;

  // In each round, each animal owns a different circuit section and its spur.
  // The spur is released before the animal behind can reach that junction.
  if (pauses && elapsed < departure) {
    if (elapsed < spurDuration) return walk(spurs[position], elapsed / spurDuration, false, facing);
    if (elapsed >= departure - spurDuration) {
      return walk(spurs[position], (elapsed - departure + spurDuration) / spurDuration, true, facing);
    }
    const { rest: [x, y], pose } = places[position];
    return { x, y, facing, pose };
  }
  return walk(circuit[position], (elapsed - departure) / (roundDuration - departure), false, facing);
}

let frame;
let animals = [];
const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function updateMeerkats() {
  const seconds = Date.now() / 1000;
  for (const { element, index, count } of animals) {
    const { x, y, facing, pose } = motionPreference?.matches
      ? meerkatPlace(index, count)
      : meerkatPosition(index, count, seconds);
    element.style.setProperty('--x', x + '%');
    element.style.setProperty('--y', y + '%');
    element.style.setProperty('--facing', facing);
    element.style.setProperty('--depth-scale', .8 + (y - 32) * .005);
    element.style.zIndex = Math.round(y * 10);
    element.dataset.pose = pose;
  }
  frame = animals.length && !motionPreference?.matches ? requestAnimationFrame(updateMeerkats) : undefined;
}

export function attachMeerkats(root) {
  if (frame !== undefined) cancelAnimationFrame(frame);
  animals = [...root.querySelectorAll('[data-meerkat-count]')].flatMap(scene => {
    const count = Number(scene.dataset.meerkatCount);
    return [...scene.querySelectorAll('.pixel-resident')].map((element, index) => ({ element, index, count }));
  });
  updateMeerkats();
}

motionPreference?.addEventListener('change', () => {
  if (frame !== undefined) cancelAnimationFrame(frame);
  updateMeerkats();
});
