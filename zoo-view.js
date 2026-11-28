import { concessions, lifeStage } from './game.js';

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

export function habitatScene(config, animals = [], zoo = null, interactive = false, visitors = false) {
  const size = Math.round(68 + 28 * (config.area - 50) / 450);
  const vegetation = Array.from({ length: config.plants * 3 }, (_, index) =>
    '<i class="scene-plant" style="--x:' + [18, 78, 34, 62, 23, 87][index] + '%;--y:' + [50, 43, 57, 51, 62, 56][index] + '%"></i>'
  ).join('');
  const creatures = animals.slice(0, 12).map((animal, index) => {
    const young = lifeStage(zoo, animal) === 'Jungtier';
    const tag = interactive ? 'button' : 'span';
    const data = interactive ? ' type="button" data-open="animal" data-id="' + animal.id + '" aria-label="' + escapeText(animal.name) + '"' : ' aria-hidden="true"';
    return '<' + tag + data + ' class="scene-animal' + (young ? ' is-young' : '') +
      '" style="--x:' + (23 + index % 6 * 10.5 + Math.floor(index / 6) * 3) + '%;--y:' + (63 - Math.floor(index / 6) * 13 + index % 2 * 5) +
      '%;--delay:' + (-index * 0.8) + 's"><img src="./assets/' + animal.kind + '-sprite.webp" alt=""></' + tag + '>';
  }).join('');
  return '<span class="habitat-scene scene-' + config.climate + (interactive ? ' habitat-detail' : '') +
    '" style="--plot-width:' + size + '%">' + vegetation +
    (config.water ? '<i class="scene-water water-' + config.water + '" aria-hidden="true"></i>' : '') +
    creatures + (visitors ? '<span class="scene-path" aria-hidden="true"><i></i><i></i></span>' : '') +
    '<span class="scene-fence fence-' + config.fence + '" aria-hidden="true"></span>' +
    (animals.some(animal => lifeStage(zoo, animal) === 'Jungtier') ? '<span class="scene-young">Jungtiere</span>' : '') + '</span>';
}

export function standScene(stand) {
  return '<span class="stand-scene stand-' + stand.kind + '" aria-hidden="true"><span class="stand-building"><span>' +
    concessions[stand.kind].label + '</span><i></i></span></span>';
}
