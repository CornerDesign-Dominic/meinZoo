// Coordinates are percentages of the artwork. Only the access branch of a
// place can reach that place. Routes between the open-ground nodes bypass it.
const nodes = {
  leftBack: [29, 62], back: [53, 58.8], rightBack: [73, 60.5],
  left: [13, 65.8], innerLeft: [38, 68], middle: [55, 66.5], farRight: [87, 66],
  leftEdge: [10, 82], leftFront: [26, 83.5], innerFront: [44, 80],
  front: [61, 79], rightFront: [77, 79], rightEdge: [88, 75.5],
};
const connections = [
  ['leftBack', 'back'], ['back', 'rightBack'], ['leftBack', 'left'],
  ['leftBack', 'innerLeft'], ['back', 'middle'], ['rightBack', 'middle'],
  ['rightBack', 'farRight'], ['left', 'innerLeft'], ['left', 'leftEdge'],
  ['leftEdge', 'leftFront'], ['leftFront', 'innerFront'], ['innerLeft', 'middle'],
  ['innerLeft', 'innerFront'], ['middle', 'front'], ['innerFront', 'front'],
  ['front', 'rightFront'], ['farRight', 'rightEdge'], ['rightEdge', 'rightFront'],
];
const places = {
  burrow: { point: [29, 56.5], access: 'leftBack', pose: 1 },
  farSand: { point: [41, 56.7], access: 'back', pose: 2 },
  lookout: { point: [72, 66.1], access: 'rightBack', pose: 1 },
  root: { point: [20.5, 73.6], access: 'left', pose: 1 },
  rootSand: { point: [32.5, 73.5], access: 'innerLeft', pose: 2 },
  frontSand: { point: [49.5, 84.3], access: 'innerFront', pose: 2 },
  rightSand: { point: [86, 82.5], access: 'rightEdge', pose: 2 },
  sunnySand: { point: [53, 72.7], access: 'middle', pose: 2 },
};
const placeOrder = ['burrow', 'rightSand', 'frontSand', 'lookout', 'root', 'sunnySand', 'farSand', 'rootSand'];
const neighbors = Object.fromEntries(Object.keys(nodes).map(node => [node, []]));
for (const [first, second] of connections) {
  neighbors[first].push(second);
  neighbors[second].push(first);
}

const coords = node => places[node]?.point ?? nodes[node];
export const meerkatDepthScale = y => .82 + (y - 48) * .0045;

export function meerkatPlace(index) {
  const place = places[placeOrder[index]];
  if (!place) {
    // Older saves can have more residents than the current enclosure allows.
    return { x: 34 + (index - placeOrder.length) % 4 * 11, y: 72 + Math.floor((index - placeOrder.length) / 4) % 3 * 3, facing: 1, pose: 2 };
  }
  const [x, y] = place.point;
  return { x, y, facing: x < 50 ? 1 : -1, pose: place.pose };
}

function pathBetween(start, destination) {
  const paths = [[start]];
  const seen = new Set([start]);
  for (const path of paths) {
    const node = path.at(-1);
    if (node === destination) return path.slice(1);
    for (const next of neighbors[node]) {
      if (seen.has(next)) continue;
      paths.push([...path, next]);
      seen.add(next);
    }
  }
}

export function createMeerkatHabitat(count, random = Math.random) {
  const between = (min, max) => min + random() * (max - min);
  const pick = list => list[Math.floor(random() * list.length)];
  const animals = Array.from({ length: count }, (_, index) => {
    const place = placeOrder[index];
    const waiting = index % 3 === 0 ? between(.1, 1.8) : between(8, 26);
    return { ...meerkatPlace(index), node: place, place, lastPlace: place, waiting, route: [], leg: null, excursions: 0 };
  });

  function plan(animal) {
    if (places[animal.node]) {
      animal.excursions = Math.floor(between(1, 4));
      return [places[animal.node].access];
    }
    if (animal.excursions) {
      const route = [];
      const steps = Math.floor(between(1, 4));
      let from = animal.node;
      let previous = animal.previousNode;
      for (let i = 0; i < steps; i++) {
        const options = neighbors[from].filter(node => node !== previous);
        previous = from;
        from = pick(options.length ? options : neighbors[from]);
        route.push(from);
      }
      animal.excursions--;
      return route;
    }
    const free = placeOrder.filter(place => !animals.some(other => other.place === place));
    const alternatives = free.filter(place => place !== animal.lastPlace);
    const destination = pick(alternatives.length ? alternatives : free);
    // Reserve on departure so another animal cannot set out for the same spot.
    animal.place = destination;
    return [...pathBetween(animal.node, places[destination].access), destination];
  }

  function startLeg(animal, end) {
    const [x, y] = coords(animal.node);
    const [toX, toY] = coords(end);
    const dx = toX - x;
    const dy = (toY - y) * 2 / 3;
    const length = Math.hypot(dx, dy);
    const spur = places[animal.node] || places[end];
    const drift = spur ? 0 : between(.55, 1.45);
    animal.leg = {
      end, x, y, toX, toY, progress: 0,
      driftX: -dy / length * drift, driftY: dx / length * drift * 1.5,
      duration: length / between(5.5, 9.5),
    };
    animal.facing = Math.sign(dx) || animal.facing;
    animal.pose = 0;
  }

  function arrive(animal, leg) {
    const previous = animal.node;
    const place = places[leg.end];
    animal.node = leg.end;
    animal.previousNode = previous;
    animal.leg = null;
    if (places[previous]) {
      animal.place = null;
    } else if (place) {
      animal.lastPlace = animal.place;
      animal.pose = place.pose;
      animal.waiting = place.pose === 2 ? between(20, 45) : between(12, 30);
    } else if (animal.route.length === 0) {
      animal.pose = 1;
      animal.waiting = between(.6, 2.8);
    }
  }

  function advance(animal, seconds) {
    if (!animal.node) return;
    if (animal.waiting > 0) {
      animal.waiting -= seconds;
      return;
    }
    if (!animal.leg) {
      if (!animal.route.length) animal.route = plan(animal);
      startLeg(animal, animal.route.shift());
    }
    const leg = animal.leg;
    leg.progress = Math.min(1, leg.progress + seconds / leg.duration);
    const curve = Math.sin(Math.PI * leg.progress);
    animal.x = leg.x + (leg.toX - leg.x) * leg.progress + leg.driftX * curve;
    animal.y = leg.y + (leg.toY - leg.y) * leg.progress + leg.driftY * curve;
    if (leg.progress === 1) arrive(animal, leg);
  }

  return { animals, update(seconds) { for (const animal of animals) advance(animal, seconds); } };
}

let frame;
let lastFrame;
let residents = [];
let residentIds;
let habitat;
const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function updateMeerkats(now = performance.now()) {
  const seconds = lastFrame === undefined ? 0 : Math.min(.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (residents.length && !motionPreference?.matches) habitat.update(seconds);
  for (const [index, element] of residents.entries()) {
    const { x, y, facing, pose } = motionPreference?.matches ? meerkatPlace(index) : habitat.animals[index];
    element.style.setProperty('--x', x + '%');
    element.style.setProperty('--y', y + '%');
    element.style.setProperty('--facing', facing);
    element.style.setProperty('--depth-scale', meerkatDepthScale(y));
    element.style.zIndex = Math.round(y * 10);
    element.dataset.pose = pose;
  }
  frame = residents.length && !motionPreference?.matches ? requestAnimationFrame(updateMeerkats) : undefined;
}

function restartAnimation() {
  if (frame !== undefined) cancelAnimationFrame(frame);
  lastFrame = undefined;
  updateMeerkats();
}

export function attachMeerkats(root) {
  residents = [...root.querySelectorAll('.meerkat-habitat .pixel-resident')];
  const ids = residents.map(element => element.dataset.animalId).join(',');
  if (ids && ids !== residentIds) {
    residentIds = ids;
    habitat = createMeerkatHabitat(residents.length);
  }
  restartAnimation();
}

motionPreference?.addEventListener('change', restartAnimation);
