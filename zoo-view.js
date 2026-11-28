import { selectAnimalPoses } from './animal-poses.js';
import { concessions, habitatEquipment, lifeStage } from './game.js';

export const climateGroups = { forest: 'Wald', dry: 'Wüste', savanna: 'Savanne' };
export const escapeText = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function groupFor(item) {
  return item.group || climateGroups[item.climate] || 'Eingangsbereich';
}

export function zooGroups(zoo) {
  const groups = new Map();
  const items = [...zoo.pens, ...zoo.stands].sort((a, b) => a.id - b.id);
  for (const item of items) {
    const name = groupFor(item);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  const order = [...new Set([...(zoo.groupOrder ?? []), ...groups.keys()])];
  return order.filter(name => groups.has(name)).map(name => [name, groups.get(name)]);
}

export function reorderGroup(zoo, name, direction) {
  const order = zooGroups(zoo).map(([label]) => label);
  const index = order.indexOf(name);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= order.length) return false;
  [order[index], order[next]] = [order[next], order[index]];
  zoo.groupOrder = order;
  return true;
}

export function habitatScene(config, animals = [], zoo = null, mode = 'preview') {
  const { plants, water } = habitatEquipment(animals[0]?.kind ?? config.kind);
  const interactive = mode === 'detail';
  const illustrated = mode !== 'preview';
  const size = Math.round(68 + 28 * (config.area - 50) / 450);
  const vegetation = Array.from({ length: plants * 3 }, (_, index) =>
    '<i class="scene-plant" style="--x:' + [18, 78, 34, 62, 23, 87][index] + '%;--y:' + [50, 43, 57, 51, 62, 56][index] + '%"></i>'
  ).join('');
  const poses = animals.length ? selectAnimalPoses(zoo, animals, Date.now(),
    { reducedMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false }) : [];
  const creatures = poses.map(({animal, path, young}, index) => {
    const tag = interactive ? 'button' : 'span';
    const data = interactive ? ' type="button" data-open="animal" data-id="' + animal.id + '" aria-label="' + escapeText(animal.name) + '"' : ' aria-hidden="true"';
    return '<' + tag + data + ' class="scene-animal critter-' + animal.kind + (young ? ' is-young' : '') +
      '" style="--x:' + (index ? 64 : 39) + '%;--y:' + (index ? 59 : 68) +
      '%"><img data-park-animal="' + animal.id + '" src="' + path + '" alt=""></' + tag + '>';
  }).join('');
  return '<span class="habitat-scene scene-' + config.climate + (illustrated ? ' illustrated illustrated-' + mode : '') +
    '" style="--plot-width:' + size + '%">' + (illustrated ? '' : vegetation) +
    (water ? '<i class="scene-water water-' + water + '" aria-hidden="true"></i>' : '') +
    creatures + (illustrated ? '' : '<span class="scene-fence fence-' + config.fence + '" aria-hidden="true"></span>') +
    (animals.some(animal => lifeStage(zoo, animal) === 'Jungtier') ? '<span class="scene-young">Jungtiere</span>' : '') + '</span>';
}

export function standScene(stand) {
  return '<span class="stand-scene stand-' + stand.kind + '" aria-hidden="true"><span class="stand-building"><span>' +
    concessions[stand.kind].label + '</span><i></i></span></span>';
}
