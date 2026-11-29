import { concessions } from './game.js';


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

export function standScene(stand) {
  return '<span class="stand-scene stand-' + stand.kind + '" aria-hidden="true"><span class="stand-building"><span>' +
    concessions[stand.kind].label + '</span><i></i></span></span>';
}
