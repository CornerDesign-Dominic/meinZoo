import { animations, habitatLayouts } from './habitat-layouts.js';
import { animalAnimationFrame, animalAtlasColumns, animalFrameFacing, animalWalkRow, climbTakeoff, climbLanding, usesSwimAtlas } from './animal-animation.js';

export function prepareHabitatLayout(layout) {
  layout.neighbors = Object.fromEntries(Object.keys(layout.nodes).map(node => [node, []]));
  for (const [first, second] of layout.connections) {
    layout.neighbors[first].push(second);
    layout.neighbors[second].push(first);
  }
  return layout;
}
for (const layout of Object.values(habitatLayouts)) prepareHabitatLayout(layout);

export const habitatDepthScale = y => .82 + (y - 48) * .0045;

export function habitatPlace(kind, index) {
  const { places, placeOrder } = habitatLayouts[kind];
  const place = places[placeOrder[index]];
  if (!place) {
    // Older saves can have more residents than the current enclosure allows.
    return { x: 34 + (index - placeOrder.length) % 4 * 11, y: 72 + Math.floor((index - placeOrder.length) / 4) % 3 * 3, facing: 1, pose: 2 };
  }
  const [x, y] = place.point;
  return { x, y, facing: x < 50 ? 1 : -1, pose: place.pose,
    ...(place.action && {action:place.action, waiting:3, pauseDuration:6}),
    ...(place.treeRest && {treeRest:true}),
    ...(place.depthY!==undefined && {depthY:place.depthY}) };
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

// Visual orientation follows the actual surface in the 3:2 artwork, in both directions.
export function climbVisual(dx, dy) {
  const incline = Math.atan2(Math.abs(dy),Math.abs(dx))*180/Math.PI;
  if(incline <= 20) return {climbSurface:'beam',climbAngle:Math.atan2(dy*(Math.sign(dx)||1),Math.abs(dx))*180/Math.PI,climbFacing:Math.sign(dx)||1};
  const up = dy > 0 ? -1 : 1;
  return {climbSurface:'grip',climbAngle:Math.atan2(dx*up,-dy*up)*180/Math.PI,climbFacing:Math.sign(dx*up)||1};
}
export function createHabitatMotion(kind, count, random = Math.random) {
  const { nodes, neighbors, places, placeOrder, speed, pauses, playNodes, playKinds, pauseAction, climbEdges = [], climbSpeed, climbStyle, climbNodes=[], surfaceDepth={}, playDurations = {}, nodeActions = {}, waterNodes = [], swimEdges = [], swimSpeed, swimChance = 0, waterDepth={} } = habitatLayouts[kind];
  const continuous = climbStyle === 'continuous';
  const climbEdge = (first,second) => climbEdges.some(([a,b]) => (a===first && b===second)||(a===second && b===first));
  const treeRest = name => continuous && Boolean(places[name]?.treeRest);
  const coords = node => places[node]?.point ?? nodes[node];
  const surfaceY = name => places[name]?.depthY ?? surfaceDepth[name] ?? coords(name)[1];
  const wet=new Set(waterNodes);
  const swimmingEnabled=wet.size>0;
  const landNeighbors=swimmingEnabled?Object.fromEntries(Object.entries(neighbors)
    .filter(([node])=>!wet.has(node)).map(([node,others])=>[node,others.filter(n=>!wet.has(n))])):neighbors;
  const waterNeighbors=Object.fromEntries(waterNodes.map(n=>[n,neighbors[n].filter(m=>wet.has(m))]));
  const gates=Object.keys(landNeighbors).filter(n=>neighbors[n].some(m=>wet.has(m)));
  const isSwimEdge=(a,b)=>swimEdges.some(([x,y])=>x===a&&y===b||x===b&&y===a);
  const between = (min, max) => min + random() * (max - min);
  const pick = list => list[Math.floor(random() * list.length)];
  const animals = Array.from({ length: count }, (_, index) => {
    const place = placeOrder[index];
    const waiting = index % 3 === 0 ? between(.1, 1.8) : between(8, 26);
    const position = habitatPlace(kind, index);
    const animal = { ...position, node: place, place, lastPlace: place, waiting, route: [], leg: null, excursions: 0 };
    if (place) {
      animal.walkDistance = 0;
      animal.action = places[place].action ?? (position.pose === 1 ? 'sit' : index % 2 ? 'sleep' : 'lie');
      animal.pauseDuration = waiting + 2;
    }
    return animal;
  });

  function plan(animal) {
    if (places[animal.node]) {
      animal.excursions = Math.floor(between(1, 4));
      return [places[animal.node].access];
    }
    // Swimming is opt-in. Ordinary land excursions and rest-place
    // routes never use water as a shortcut. Plan a full bank-to-bank swim.
    if (swimmingEnabled && !wet.has(animal.node) && animal.excursions &&
        gates.length >= 2 && (animal.swimDelay ?? 0) <= 0 && random()<swimChance) {
      const enter=pick(gates),exit=pick(gates.filter(n=>n!==enter));
      const entryWet=pick(neighbors[enter].filter(n=>wet.has(n)));
      const exitWet=pick(neighbors[exit].filter(n=>wet.has(n)));
      const via=pick(waterNodes.filter(n=>n!==entryWet&&n!==exitWet));
      animal.excursions--;
      animal.swimDelay=between(22,42);
      return [...pathBetween(landNeighbors,animal.node,enter),entryWet,
        ...pathBetween(waterNeighbors,entryWet,via),...pathBetween(waterNeighbors,via,exitWet),exit];
    }
    // A wet resident interrupted after a route must return via a valid gate.
    if(swimmingEnabled && wet.has(animal.node)){
      const gate=pick(gates),destination=pick(neighbors[gate].filter(n=>wet.has(n)));
      return [...pathBetween(waterNeighbors,animal.node,destination),gate];
    }
    if (animal.excursions) {
      const route = [];
      const steps = Math.floor(between(1, 4));
      let from = animal.node;
      let previous = animal.previousNode;
      for (let i = 0; i < steps; i++) {
        const options = landNeighbors[from].filter(node => node !== previous);
        previous = from;
        from = pick(options.length ? options : landNeighbors[from]);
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
    return [...pathBetween(landNeighbors, animal.node, places[destination].access), destination];
  }

  function startLeg(animal, end) {
    const [x, y] = coords(animal.node);
    const [toX, toY] = coords(end);
    const dx = toX - x;
    const dy = (toY - y) * 2 / 3;
    const length = Math.hypot(dx, dy);
    const spur = places[animal.node] || places[end];
    const climbing = climbEdge(animal.node,end) || (continuous && (treeRest(end) || treeRest(animal.node)));
    const swimming=swimmingEnabled && isSwimEdge(animal.node,end);
    const transition=swimming?(wet.has(end)?(wet.has(animal.node)?'swim':'enter'):'exit'):null;
    const drift = spur || climbing || swimming ? 0 : between(.55, 1.45);
    animal.leg = {
      end, x, y, toX, toY, progress: 0,
      ...(continuous && {depthFrom:surfaceY(animal.node),depthTo:surfaceY(end)}),
      driftX: -dy / length * drift, driftY: dx / length * drift * 1.5,
      duration: climbing && continuous && climbSpeed
        ? Math.max(.25,length / between(...climbSpeed))
        : climbing && climbSpeed
        ? Math.max(.52, Math.min(.95, length / between(...climbSpeed) / (climbLanding - climbTakeoff)))
        : climbing ? Math.max(.85, length / (between(...speed) * .78))
        : swimming ? Math.max(transition==='swim'?.45:.65,length/between(...swimSpeed))
        : length / between(...speed), length, climbing,
      ...(swimming?{swimming,transition,waterFrom:waterDepth[animal.node]??0,waterTo:waterDepth[end]??0}:{}),
    };
    animal.facing = Math.sign(dx) || animal.facing;
    animal.pose = 0;
    animal.treeRest = false;
    animal.treeHold = false;
    animal.walkRow = animalWalkRow(dx, dy);
    animal.climb = climbing ? 0 : null;
    if(continuous) Object.assign(animal,climbing?climbVisual(dx,dy):{climbSurface:null,climbAngle:0,climbFacing:null});
    if(swimming)animal.swim={phase:transition,progress:0,elapsed:0,depth:animal.leg.waterFrom};
    else if(swimmingEnabled)delete animal.swim;
  }

  function startPlay(animal) {
    const kind = playKinds.length === 1 ? playKinds[0] : pick(playKinds);
    const [x, y] = coords(animal.node);
    const duration = playDurations[kind] ?? (kind === 'pounce' ? .9 : kind === 'hop' ? .64 : 1.35);
    animal.play = { kind, x, y, progress: 0, duration };
    animal.playDelay = between(14, 28);
    animal.pose = 0;
  }

  function advancePlay(animal, seconds) {
    const play = animal.play;
    play.progress = Math.min(1, play.progress + seconds / play.duration);
    if (!animal.juvenile || play.progress === 1) {
      animal.x = play.x;
      animal.y = play.y;
      animal.lift = 0;
      animal.play = null;
      animal.pose = 1;
      animal.action = 'stand';
      animal.waiting = animal.pauseDuration = .3;
      return;
    }
    if (play.kind !== 'circle') {
      const airborne = play.kind === 'pounce' ? Math.min(1, Math.max(0, (play.progress - .24) / .56)) : play.progress;
      animal.lift = 4 * airborne * (1 - airborne) * 2.5;
      return;
    }
    const angle = 2 * Math.PI * play.progress;
    const inward = play.y >= 75 ? -1 : 1;
    const x = play.x + Math.sin(angle) * 3.6;
    const y = play.y + (1 - Math.cos(angle)) * 2.4 * inward;
    const dx = x - animal.x;
    const dy = (y - animal.y) * 2 / 3;
    if (dx || dy) {
      animal.facing = Math.sign(dx) || animal.facing;
      animal.walkRow = animalWalkRow(dx, dy);
      animal.walkDistance += Math.hypot(dx, dy);
    }
    animal.x = x;
    animal.y = y;
  }

  function arrive(animal, leg) {
    const previous = animal.node;
    const place = places[leg.end];
    animal.node = leg.end;
    animal.previousNode = previous;
    animal.leg = null;
    animal.climb = null;
    animal.lift = 0;
    animal.treeHold = continuous && climbNodes.includes(leg.end);
    animal.treeRest = treeRest(leg.end);
    if(continuous && (animal.treeRest || !animal.treeHold)){
      animal.climbAngle=0;animal.climbSurface=null;animal.climbFacing=null;
    }
    if(swimmingEnabled&&wet.has(animal.node)){
      animal.pose=0;
      animal.swim={phase:'float',progress:1,elapsed:0,depth:waterDepth[animal.node]??0};
      if(random()<.30)animal.waiting=animal.pauseDuration=between(.7,1.8);
      return;
    }
    if(swimmingEnabled)delete animal.swim;
    if (places[previous]) {
      animal.place = null;
    } else if (place) {
      animal.lastPlace = animal.place;
      animal.pose = place.pose;
      animal.waiting = between(...pauses[place.pose]);
      animal.action = place.action ?? (place.pose === 1 ? 'sit' : random() < .72 ? 'sleep' : 'lie');
      animal.pauseDuration = animal.waiting;
    }
    // Activity points are separate from reserved rest places. Animals may stop
    // mid-route for an optional gesture and then continue the original route.
    const activity = !place && nodeActions[animal.node];
    if (activity && !animals.some(other => other !== animal && other.node === animal.node && other.waiting > 0) &&
        random() < activity.chance) {
      animal.pose = 1;
      animal.action = activity.action;
      animal.walkRow = 0;
      animal.waiting = animal.pauseDuration = between(...activity.duration);
      return;
    }
    if (!places[previous] && !place && animal.route.length === 0) {
      if (animal.juvenile && animal.playDelay <= 0 && playNodes.includes(animal.node) &&
          !animals.some(other => other.play && other.node === animal.node)) {
        startPlay(animal);
        return;
      }
      animal.pose = 1;
      animal.waiting = between(.6, 2.8);
      animal.action = random() < (animations[kind].pauseChance) ? pauseAction : 'stand';
      // A cub has its own play pose instead of an adult grooming pose.
      if (animations[kind].skipJuvenileGroom && animal.juvenile && animal.action === 'groom') animal.action = 'stand';
      animal.pauseDuration = animal.waiting;
    }
  }

  function advance(animal, seconds) {
    if (!animal.node) return;
    if (animal.play) {
      advancePlay(animal, seconds);
      return;
    }
    if (animal.juvenile) animal.playDelay = (animal.playDelay ?? between(5, 14)) - seconds;
    if(swimmingEnabled)animal.swimDelay=(animal.swimDelay??0)-seconds;
    if(animal.swim)animal.swim.elapsed+=seconds;
    if (animal.waiting > 0) {
      animal.waiting -= seconds;
      return;
    }
    if (!animal.leg) {
      if (!animal.route.length) animal.route = plan(animal);
      const next = animal.route[0];
      // There is room for one climber per trunk edge at a time.
      if (continuous && climbEdge(animal.node,next) &&
        animals.some(other=>other!==animal && other.leg?.climbing &&
          ((other.node===animal.node && other.leg.end===next) ||
           (other.node===next && other.leg.end===animal.node)))) {
        animal.pose=1;
        animal.action='stand';
        animal.waiting=animal.pauseDuration=.45;
        return;
      }
      startLeg(animal, animal.route.shift());
    }
    const leg = animal.leg;
    const progress = Math.min(1, leg.progress + seconds / leg.duration);
    animal.walkDistance += (progress - leg.progress) * leg.length;
    leg.progress = progress;
    if(leg.swimming&&animal.swim){animal.swim.progress=progress;animal.swim.depth=leg.waterFrom+(leg.waterTo-leg.waterFrom)*progress;}
    let travel = progress;
    if (leg.climbing) animal.climb = progress;
    if (leg.climbing && !continuous) {
      // Gathering and landing happen on the rock, never sliding along it.
      // Only the airborne phase travels between the two footholds.
      travel = Math.max(0, Math.min(1, (progress - climbTakeoff) / (climbLanding - climbTakeoff)));
      animal.lift = 4 * travel * (1 - travel) * 1.8;
    }
    const curve = Math.sin(Math.PI * travel);
    animal.x = leg.x + (leg.toX - leg.x) * travel + leg.driftX * curve;
    animal.y = leg.y + (leg.toY - leg.y) * travel + leg.driftY * curve;
    if (continuous) animal.depthY = leg.depthFrom + (leg.depthTo - leg.depthFrom) * travel;
    if (leg.progress === 1) arrive(animal, leg);
  }

  return { animals, update(seconds) { for (const animal of animals) advance(animal, seconds); } };
}

let frame;
let lastFrame;
const scenes = new Map();
let observer;
const simulations = new Map();
const motionPreference = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function paintResident(resident, position, kind) {
  const { x, y, pose, lift = 0, depthY = y } = position;
  const { element, last } = resident;
  const tile = animalAnimationFrame(kind, position);
  const swimming=usesSwimAtlas(position);
  const climbing=kind==='koala'&&(position.climb!=null||position.treeHold)&&!position.treeRest;
  const facing = climbing?(position.climbFacing??position.facing):animalFrameFacing(tile, position.facing, swimming);
  const angle=climbing?(position.climbAngle??0):0;
  if(angle!==last.angle){element.style.setProperty('--climb-angle',angle+'deg');last.angle=angle;}
  if(animations[kind].swimming&&last.swimming!==swimming){
    const sprite=element.querySelector('.pixel-animal');
    if(sprite?.dataset.swimAtlas){
      const atlas=swimming?sprite.dataset.swimAtlas:sprite.dataset.landAtlas;
      sprite.style.setProperty('--animal-atlas','url('+atlas+')');
      if(swimming)element.dataset.swim='true';else delete element.dataset.swim;
    }
    last.swimming=swimming;
  }
  if (tile !== last.tile) {
    element.style.setProperty('--animal-column', tile % animalAtlasColumns);
    element.style.setProperty('--animal-row', Math.floor(tile / animalAtlasColumns));
    element.dataset.animalFrame = tile;
    last.tile = tile;
  }
  const play = position.play?.kind;
  if (play !== last.play) {
    if (play) element.dataset.animalPlay = play;
    else delete element.dataset.animalPlay;
    last.play = play;
  }
  if (last.x === x && last.y === y && last.depthY === depthY && last.lift === lift && last.facing === facing && last.pose === pose) return;
  element.style.setProperty('--x', x + '%');
  element.style.setProperty('--y', y - lift + '%');
  element.style.setProperty('--facing', facing);
  element.style.setProperty('--depth-scale', habitatDepthScale(depthY));
  element.style.zIndex = Math.round(depthY * 10);
  element.dataset.pose = pose;
  Object.assign(last, { x, y, depthY, lift, facing, pose });
}

function updateHabitats(now = performance.now()) {
  const seconds = lastFrame === undefined ? 0 : Math.min(.1, (now - lastFrame) / 1000);
  const reduced = motionPreference?.matches;
  lastFrame = now;
  for (const { kind, motion, residents } of scenes.values()) {
    if (!reduced) motion.update(seconds);
    for (const [index, resident] of residents.entries()) {
      const position = reduced ? habitatPlace(kind, index) : motion.animals[index];
      paintResident(resident, position, kind);
    }
  }
  frame = scenes.size && !reduced ? requestAnimationFrame(updateHabitats) : undefined;
}

function restartAnimation() {
  if (frame !== undefined) cancelAnimationFrame(frame);
  lastFrame = undefined;
  updateHabitats();
}

// Große Zoos zeichnen nur sichtbare Gehege und einen kleinen Vorlauf.
// Das pausiert ausschließlich die Grafik. Alterung und Zucht laufen in game.js.
function activateScene(scene) {
  if (scenes.has(scene)) return;
  for (const layer of scene.querySelectorAll('[data-habitat-src]')) {
    layer.src = layer.dataset.habitatSrc;
    delete layer.dataset.habitatSrc;
  }
  for (const sprite of scene.querySelectorAll('[data-atlas]')) {
    sprite.style.setProperty('--animal-atlas', 'url(' + sprite.dataset.atlas + ')');
    delete sprite.dataset.atlas;
  }
  const kind = scene.dataset.habitatKind;
  const elements = [...scene.querySelectorAll('.pixel-resident')];
  if (!elements.length) {
    simulations.delete(kind);
    return;
  }
  const ids = elements.map(element => element.dataset.animalId).join(',');
  if (simulations.get(kind)?.ids !== ids) {
    simulations.set(kind, { ids, motion: createHabitatMotion(kind, elements.length) });
  }
  const { motion } = simulations.get(kind);
  elements.forEach((element, index) => {
    motion.animals[index].juvenile = element.hasAttribute('data-juvenile');
  });
  scenes.set(scene, { kind, motion, residents: elements.map(element => ({ element, last: {} })) });
}

export function attachHabitatResidents(root) {
  observer?.disconnect();
  scenes.clear();
  observer = typeof IntersectionObserver === 'undefined' ? null :
    new IntersectionObserver((entries, source) => {
      if (source !== observer) return;
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) activateScene(target);
        else scenes.delete(target);
      }
      restartAnimation();
    }, {root: root.querySelector('.pixel-scroll'), rootMargin:'250px'});
  for (const scene of root.querySelectorAll('[data-habitat-kind]')) {
    if (observer && scene.closest('.pixel-scroll')) observer.observe(scene);
    else activateScene(scene);
  }
  restartAnimation();
}

motionPreference?.addEventListener('change', restartAnimation);
