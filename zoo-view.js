export const climateGroups = { forest: 'Wald', dry: 'Wüste', savanna: 'Savanne' };
export const escapeText = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export const sexes = { w: 'Weiblich', m: 'Männlich' };
export const lifePhaseIcons = { Jungtier: 'juvenile', Erwachsen: 'adult', Senior: 'senior' };
export const chromeIcon = name => '<img class="chrome-icon" src="./assets/ui-' + name + '.webp" alt="" width="40" height="40" draggable="false">';

export function sexIcon(sex) {
  return '<span class="wiki-sex wiki-sex-' + sex + '" aria-hidden="true">' + (sex === 'w' ? '♀' : '♂') + '</span>';
}

export function animalBadge(symbol, label, value = '') {
  const artwork = symbol === 'male' || symbol === 'female' ? sexIcon(symbol === 'female' ? 'w' : 'm') :
    symbol === 'carrier' ? '<span class="animal-carrier-icon" aria-hidden="true">' + chromeIcon('genes') + '</span>' : chromeIcon(symbol);
  return '<span class="animal-badge animal-badge-' + symbol + '" title="' + escapeText(label) + '">' +
    (value === label ? '' : '<span class="sr-only">' + escapeText(label) + ' </span>') + artwork +
    (value ? '<span>' + escapeText(value) + '</span>' : '') + '</span>';
}

export function standImage(stand) {
  return './assets/stand-' + stand.kind + '-' + (stand.level ?? 1) + '.webp';
}

