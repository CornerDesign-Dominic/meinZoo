import { habitatLayouts } from './habitat-layouts.js';
import { foxAnimationFrame, foxAtlasColumns, foxFrameFacing, foxWalkRow } from './fox-animation.js';

for (const layout of Object.values(habitatLayouts)) {
  layout.neighbors = Object.fromEntries(Object.keys(layout.nodes).map(node => [node, []]));
  for (const [first, second] of layout.connections) {
    layout.neighbors[first].push(second);
    layout.neighbors[second].push(first);
  }
}

export const habitatDepthScale = y => .82 + (y - 48) * .0045;

export function habitatPlace(kind, index) {
  const { places, placeOrder } = habitatLayouts[kind];
  const place = places[placeOrder[index]];
  if (!place) {
    // Older saves can have more residents than the current enclosure allows.
    return { x: 34 + (index - placeOrder.length) % 4 * 11, y: 72 + Math.floor((index - placeOrder.length) / 4) % 3 * 3, facing: 1, pose: 2 };
  }
  const [x, y] = place.point;
  return { x, y, facing: x < 50 ? 1 : -1, pose: place.pose };
}

function pathBetween(neighbors, start, destination) {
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

export function createHabitatMotion(kind, count, random = Math.random) {
  const { nodes, neighbors, places, placeOrder, speed, pauses } = habitatLayouts[kind];
  const animateFox = kind === 'fox';
  const coords = node => places[node]?.point ?? nodes[node];
  const between = (min, max) => min + random() * (max - min);
  const pick = list => list[Math.floor(random() * list.length)];
  const animals = Array.from({ length: count }, (_, index) => {
    const place = placeOrder[index];
    const waiting = index % 3 === 0 ? between(.1, 1.8) : between(8, 26);
    const position = habitatPlace(kind, index);
    const animal = { ...position, node: place, place, lastPlace: place, waiting, route: [], leg: null, excursions: 0 };
    if (animateFox && place) {
      animal.walkDistance = 0;
      animal.foxAction = position.pose === 1 ? 'sit' : index % 2 ? 'sleep' : 'lie';
      animal.foxPauseDuration = waiting + 2;
    }
    return animal;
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
    return [...pathBetween(neighbors, animal.node, places[destination].access), destination];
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
      duration: length / between(...speed), length,
    };
    animal.facing = Math.sign(dx) || animal.facing;
    animal.pose = 0;
    if (animateFox) animal.foxWalkRow = foxWalkRow(dx, dy);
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
      animal.waiting = between(...pauses[place.pose]);
      if (animateFox) {
        animal.foxAction = place.pose === 1 ? 'sit' : random() < .72 ? 'sleep' : 'lie';
        animal.foxPauseDuration = animal.waiting;
      }
    } else if (animal.route.length === 0) {
      animal.pose = 1;
      animal.waiting = between(.6, 2.8);
      if (animateFox) {
        animal.foxAction = random() < .65 ? 'sniff' : 'stand';
        animal.foxPauseDuration = animal.waiting;
      }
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
    const progress = Math.min(1, leg.progress + seconds / leg.duration);
    if (animateFox) animal.walkDistance += (progress - leg.progress) * leg.length;
    leg.progress = progress;
    const curve = Math.sin(Math.PI * leg.progress);
    animal.x = leg.x + (leg.toX - leg.x) * leg.progress + leg.driftX * curve;
    animal.y = leg.y + (leg.toY - leg.y) * leg.progress + leg.driftY * curve;
    if (leg.progress === 1) arrive(animal, leg);
  }

  return { animals, update(seconds) { for (const animal of animals) advance(animal, seconds); } };
}

let frame;
let lastFrame;
let scenes = [];
const simulations = new Map();
const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function paintResident(resident, position, animateFox) {
  const { x, y, pose } = position;
  const { element, last } = resident;
  const tile = animateFox ? foxAnimationFrame(position) : undefined;
  const facing = animateFox ? foxFrameFacing(tile, position.facing) : position.facing;
  if (tile !== last.tile) {
    element.style.setProperty('--fox-column', tile % foxAtlasColumns);
    element.style.setProperty('--fox-row', Math.floor(tile / foxAtlasColumns));
    element.dataset.foxFrame = tile;
    last.tile = tile;
  }
  if (last.x === x && last.y === y && last.facing === facing && last.pose === pose) return;
  element.style.setProperty('--x', x + '%');
  element.style.setProperty('--y', y + '%');
  element.style.setProperty('--facing', facing);
  element.style.setProperty('--depth-scale', habitatDepthScale(y));
  element.style.zIndex = Math.round(y * 10);
  element.dataset.pose = pose;
  Object.assign(last, { x, y, facing, pose });
}

function updateHabitats(now = performance.now()) {
  const seconds = lastFrame === undefined ? 0 : Math.min(.1, (now - lastFrame) / 1000);
  const reduced = motionPreference?.matches;
  lastFrame = now;
  for (const { kind, motion, residents } of scenes) {
    if (!reduced) motion.update(seconds);
    for (const [index, resident] of residents.entries()) {
      const position = reduced ? habitatPlace(kind, index) : motion.animals[index];
      paintResident(resident, position, kind === 'fox');
    }
  }
  frame = scenes.length && !reduced ? requestAnimationFrame(updateHabitats) : undefined;
}

function restartAnimation() {
  if (frame !== undefined) cancelAnimationFrame(frame);
  lastFrame = undefined;
  updateHabitats();
}

export function attachHabitatResidents(root) {
  scenes = [];
  for (const scene of root.querySelectorAll('[data-habitat-kind]')) {
    const kind = scene.dataset.habitatKind;
    const elements = [...scene.querySelectorAll('.pixel-resident')];
    if (!elements.length) {
      simulations.delete(kind);
      continue;
    }
    const ids = elements.map(element => element.dataset.animalId).join(',');
    if (simulations.get(kind)?.ids !== ids) {
      simulations.set(kind, { ids, motion: createHabitatMotion(kind, elements.length) });
    }
    scenes.push({ kind, motion: simulations.get(kind).motion, residents: elements.map(element => ({ element, last: {} })) });
  }
  restartAnimation();
}

motionPreference?.addEventListener('change', restartAnimation);
