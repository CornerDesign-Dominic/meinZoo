import { parkRow, parkArt, referenceRow, referenceArt, parkVisitors, parkGround, parkCanopy, parkJoin, landscapeBackdrop, landscapeNames, landscapeVariant } from './park.js';
import { climateGroups, escapeText, groupFor, zooGroups, reorderGroup, habitatScene, standScene } from './zoo-view.js';
import { wildlife } from './wildlife.js';
import { DAY, HOUR, MONTH, species, facilities, concessions, climates, fences, stepArea, plantLevels, waterLevels, defaultConfig,
  loadGame, stats, build, demolish, buy, assign, canAssign, moveToHolding, release, returnAnimal, clean,
  facility, tick, advance, buildStand, repair, repairCost, lifeStage, residents, penName, satisfaction, penSatisfaction, configPrice, breeding } from './game.js';

const storageKey = 'meinzoo-save-v3';
const app = document.querySelector('#app');
const nav = document.querySelector('.nav-inner');
const modal = document.querySelector('#modal');
const notice = document.querySelector('#notice');
const format = new Intl.NumberFormat('de-DE');
let zoo = loadGame(readSave() ?? readSave('meinzoo-save-v2') ?? readSave('meinzoo-save-v1'));
let page = 'zoo';
const penFromHash = () => Number(window.location.hash.match(/^#gehege-(\d+)$/)?.[1]) || null;
let activePenId = penFromHash();
const collapsedGroups = new Set();
const wikiState = { query: '', climate: '', kind: null, tab: 'game' };
let view = null;
let toastTimer;

const icons = {
  zoo: '<path d="M3 20h18M5 20v-8l7-7 7 7v8M9 20v-6h6v6"/>',
  office: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3m-12 5h18m-9 0v3"/>',
  wiki: '<path d="M12 6v15m0-15c-2-2-6-3-9-2v14c3-1 7 0 9 3 2-3 6-4 9-3V4c-3-1-7 0-9 2Z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8"/>',
  token: '<path d="m12 3 8 5v8l-8 5-8-5V8zM12 9v6m-3-3h6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  guests: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m3 10v-2a6 6 0 0 0-2-4"/>',
  year: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/>',
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const money = (value, type = 'coin') => '<span class="currency ' + type + '">' + icon(type) + (typeof value === 'number' ? format.format(value) : value) + '</span>';
const img = (kind, variant, decorative = false) => '<img src="./assets/' + kind + '-' + variant + '.webp" alt="' + (decorative ? '' : species[kind].name) + '">';
const pages = { zoo: 'Zoo', wiki: 'Wiki', office: 'Büro' };
const sexes = { w: 'Weiblich', m: 'Männlich' };
const holding = () => zoo.animals.filter(animal => animal.pen === null);
const penById = id => zoo.pens.find(pen => pen.id === id);
const animalById = id => zoo.animals.find(animal => animal.id === id);

function readSave(key = storageKey) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(zoo));
  } catch {
    toast('Der Browser konnte deinen Spielstand nicht speichern.');
  }
}

function toast(message) {
  const status = modal.open ? modal.querySelector('.dialog-notice') : notice;
  status.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { status.textContent = ''; }, 3600);
}

function rows(entries) {
  return entries.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('');
}

function updateHeader() {
  const { reputation, guests } = stats(zoo);
  const calendar = Math.floor(zoo.time / MONTH);
  const columns = [
    [money(zoo.cash), money(zoo.tokens, 'token')],
    ['Jahr ' + (Math.floor(calendar / 12) + 1), 'Monat ' + (calendar % 12 + 1)],
    [money(reputation, 'star'), money(guests, 'guests')],
  ];
  const labels = [['Zoogeld', 'Tiermünzen'], ['', ''], ['Zoo-Ansehen', 'Besucher pro Monat']];
  const balances = document.querySelector('#balances');
  const content = columns.map((column, index) => '<div class="hud-column">' +
    column.map((value, row) => '<div class="hud-row" title="' + labels[index][row] + '">' +
      (labels[index][row] ? '<span class="sr-only">' + labels[index][row] + ' </span>' : '') + value + '</div>').join('') + '</div>'
  ).join('');
  if (balances.dataset.content !== content) {
    balances.innerHTML = content;
    balances.dataset.content = content;
  }
}

function zooEntry(item, row = null, offset = 0) {
  const isPen = Boolean(item.area);
  const animals = isPen ? residents(zoo, item.id) : [];
  const score = isPen ? penSatisfaction(zoo, item.id) : null;
  const name = isPen ? penName(item) : concessions[item.kind].name;
  const summary = isPen ? [item.area + ' m²', score === null ? 'Leer' : animals.length + ' Tiere · ' + score + ' % zufrieden'].join(' · ') :
    Math.round(item.condition) + ' % Zustand';
  const visualArt = row ? parkArt(item, row, animals, zoo, offset, item.id, false) : '';
  const style = row ? ' style="--row-height:' + row.height + 'px"' : '';
  const rowClass = row ? 'scene-entry park-row park-' + parkGround(item) + (row.overlapCanopy ? ' park-overlap' : '') : 'card';
  const caption = row && isPen ? '' : '<span class="zoo-entry-caption"><span><strong>' + name +
    '</strong><small>' + summary + '</small></span><span aria-hidden="true">›</span></span>';
  return '<article class="' + rowClass + ' zoo-entry"' + style + '>' + (row ? landscapeBackdrop(item, row) : '') + '<button class="zoo-entry-main" data-open="' + (isPen ? 'pen' : 'stand-detail') +
    '" data-id="' + item.id + '"' + (caption ? '' : ' aria-label="' + escapeText(name) + ' öffnen"') + '>' +
    visualArt + caption + '</button>' + (row ? parkJoin(item) + parkCanopy(row) : '') + '</article>';
}

function parkRows(groups) {
  const byClimate = {};
  let penIndex = 0;
  let precedingClimate = null;
  return new Map(groups.flatMap(([, items]) => items.map(item => {
    const row = parkRow(item, item.area ? penIndex++ : 0);
    if (item.area) {
      row.landscape = (byClimate[item.climate] ?? 0) % landscapeNames.length;
      byClimate[item.climate] = row.landscape + 1;
    }
    row.overlapCanopy = item.climate === 'forest' && precedingClimate !== null && precedingClimate !== 'forest';
    precedingClimate = item.area ? item.climate : null;
    return [item.id, row];
  })));
}

function landscapeView(pen) {
  const row = parkRows(zooGroups(zoo)).get(pen.id);
  const current = landscapeVariant(pen, row.landscape);
  const animals = residents(zoo, pen.id);
  const first = zooGroups(zoo)[0]?.[1][0];
  const reference = first?.id === pen.id && referenceRow(pen);
  return '<div class="landscape-options">' + landscapeNames.map((name, index) =>
    '<button class="card landscape-option" data-action="landscape" data-id="' + pen.id + '" data-variant="' + index +
    '" aria-pressed="' + (index === current) + '"><span class="park-row park-' + parkGround(pen) +
    '" style="--row-height:' + (reference && index === 0 ? reference.height : row.height) + 'px">' +
    (reference && index === 0 ? referenceArt(pen, animals, zoo) : parkArt({...pen, landscape: index}, row, animals, zoo, 0, 'preview-' + pen.id + '-' + index)) +
    '</span><strong>' + name + '</strong></button>').join('') + '</div>';
}

function zooPage() {
  const groups = zooGroups(zoo);
  const visual = zoo.zooLayout !== 'compact';
  const toolbar = '<div class="zoo-heading"><h1 class="page-title">Mein Zoo</h1><div class="zoo-layout" aria-label="Zoo-Ansicht">' +
    ['scene', 'compact'].map((key, index) => '<button class="secondary" data-zoo-layout="' + key + '" aria-pressed="' +
      (visual === (index === 0)) + '">' + ['Szenen', 'Kompakt'][index] + '</button>').join('') + '</div></div>';
  const firstBuild = '<div class="zoo-first-build"><button class="primary" data-open="config">Erstes Gehege bauen</button></div>';
  if (visual) {
    const entrance = parkRow(null, 0);
    const first = groups[0]?.[1][0];
    const reference = first && landscapeVariant(first) === 0 && referenceRow(first);
    const rows = [reference || entrance];
    const layouts = parkRows(groups);
    let offset = rows[0].height;
    const sections = groups.map(([name, items]) => [name, items.filter(item => !reference || item.id !== first.id)]).filter(([, items]) => items.length).map(([name, items]) => '<section class="zoo-group"><h2 class="scenic-group-name">' +
      escapeText(name) + '</h2>' + items.map(item => {
        const row = layouts.get(item.id);
        rows.push(row);
        const entry = zooEntry(item, row, offset);
        offset += row.height;
        return entry;
      }).join('') + '</section>').join('');
    const start = reference ?
      '<article class="park-row park-dry park-reference" style="--row-height:' + reference.height +
        'px"><button class="zoo-entry-main" data-open="pen" data-id="' + first.id + '" aria-label="' + escapeText(penName(first)) +
        ' öffnen">' + referenceArt(first, residents(zoo, first.id), zoo) + '</button></article>' :
      '<section class="park-row park-forest park-entrance" style="--row-height:' +
      entrance.height + 'px">' + parkArt(null, entrance, [], zoo) + '<h2 class="scenic-group-name">Haupteingang</h2></section>';
    return toolbar + '<div class="scenic-zoo park">' + start + sections + parkVisitors(rows, stats(zoo).guests) + '</div>' + (zoo.pens.length ? '' : firstBuild);
  }

  return toolbar + '<div class="zoo-groups">' + groups.map(([name, items], index) => {
    const collapsed = collapsedGroups.has(name);
    return '<section class="zoo-group"><div class="zoo-group-heading"><h2>' + escapeText(name) + '</h2><div>' +
      '<button class="quiet" data-group-order="-1" data-group="' + escapeText(name) + '" aria-label="Gruppe nach oben" ' + (index === 0 ? 'disabled' : '') + '>↑</button>' +
      '<button class="quiet" data-group-order="1" data-group="' + escapeText(name) + '" aria-label="Gruppe nach unten" ' + (index === groups.length - 1 ? 'disabled' : '') + '>↓</button>' +
      '<button class="quiet" data-collapse="' + escapeText(name) + '" aria-label="' + (collapsed ? 'Gruppe aufklappen' : 'Gruppe einklappen') +
      '" aria-expanded="' + !collapsed + '">' + (collapsed ? '›' : '⌄') + '</button></div></div>' +
      (collapsed ? '' : '<div class="zoo-entries">' + items.map(item => zooEntry(item)).join('') + '</div>') + '</section>';
  }).join('') + '</div>' + (zoo.pens.length ? '' : firstBuild);
}

function standById(id) {
  return zoo.stands.find(stand => stand.id === id);
}

function groupField(item) {
  const names = [...new Set([...Object.values(climateGroups), 'Eingangsbereich', ...zooGroups(zoo).map(([name]) => name)])];
  return '<label>Gruppe<select name="group"><option value="">Automatisch</option>' +
    names.map(name => '<option value="' + escapeText(name) + '"' + (item?.group === name ? ' selected' : '') + '>' +
      escapeText(name) + '</option>').join('') +
    '</select></label><label>Oder neue Gruppe<input name="new-group" maxlength="40" placeholder="z. B. Familienrunde"></label>';
}

function selectedGroup(form) {
  const data = new FormData(form);
  return (data.get('new-group') ?? '').trim().slice(0, 40) || data.get('group') || null;
}

function groupView(item) {
  return '<form id="group-form"><div class="fields">' + groupField(item) +
    '</div><p class="form-note">Aktuell: ' + escapeText(groupFor(item)) + '</p><button type="submit" class="primary wide">Gruppe speichern</button></form>';
}

function standView(stand) {
  return standScene(stand) + repairRow(stand) + '<button class="secondary" data-open="group" data-id="' + stand.id + '">Bereich ändern</button>';
}

function officePage() {
  const cards = [
    ['config', 'Neues Gehege', 'Klima, Größe und Zaun festlegen.', 'Konfigurieren'],
    ['research', 'Forschung', 'Tierbedürfnisse und Nachwuchs nachschlagen.', 'Öffnen'],
    ['market', 'Tiervermittlung', 'Tiere mit Tiermünzen kaufen.', 'Tiere ansehen'],
    ['holding', 'Übergangslager', holding().length + ' Tiere warten auf ein Gehege.', 'Lager öffnen'],
    ['operations', 'Zoobetrieb', 'Tierpflege und Imbissstand verwalten.', 'Verwalten'],
    ['settings', 'Einstellungen', 'Zeit vorspulen und nach Updates suchen.', 'Öffnen'],
    ['diary', 'Zoo-Tagebuch', 'Einzüge, Geburten und weitere Ereignisse.', 'Ansehen'],
  ];
  return '<h1 class="page-title">Büro</h1><div class="grid">' + cards.map(([key, title, description, action]) =>
    '<article class="card card-body office-card"><h2>' + title + '</h2><p>' + description + '</p><button class="secondary wide" data-open="' + key + '">' + action + ' <span aria-hidden="true">›</span></button></article>'
  ).join('') + '</div>';
}

const wikiSpecies = Object.entries(species).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'de'));
const wikiTabs = { game: 'Im Spiel', origin: 'Herkunft' };
const normalizeName = text => text.toLocaleLowerCase('de').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function wikiResults() {
  const query = normalizeName(wikiState.query.trim());
  const matches = wikiSpecies.filter(([, info]) =>
    (!wikiState.climate || info.climate === wikiState.climate) &&
    [info.name, info.latin].some(name => normalizeName(name).includes(query))
  );
  if (!matches.length) return '<p class="empty">Keine Tierart gefunden.</p>';
  return matches.map(([kind, info]) =>
    '<button class="card wiki-entry" data-wiki-kind="' + kind + '"><span><strong>' + info.name +
    '</strong><small>' + climates[info.climate].label + '</small></span><span aria-hidden="true">›</span></button>'
  ).join('');
}

function wikiGame(kind) {
  const info = species[kind];
  return img(kind, 'wiki') + '<div class="card-body wiki-facts"><h2>Haltung</h2><dl>' +
    rows([['Klima', climates[info.climate].label], ['Platz je Tier', info.area + ' m²'], ['Mindestgruppe', info.group],
      ['Zaun', Object.values(fences)[info.fence - 1].label], ['Bepflanzung', plantLevels[info.plants]],
      ['Wasser', waterLevels[info.water]]]) + '</dl><h2>Lebenszyklus</h2><dl>' +
    rows([['Erwachsen ab', info.adult.toLocaleString('de-DE') + ' Zoo-Jahren'],
      ['Lebensdauer', info.lifespan.join('–') + ' Zoo-Jahre'],
      ['Nachwuchs', 'Erwachsenes Paar, Mindestgruppe, freier Platz und mindestens 55 % Zufriedenheit']]) +
    '</dl><h2>Zoobetrieb</h2><dl>' +
    rows([['Kaufpreis', money(info.price, 'token')], ['Ansehen je Tier', info.appeal],
      ['Futter pro Zoo-Monat', money(info.feed * MONTH / HOUR)], ['Auswilderung', money(info.release, 'token')]]) + '</dl></div>';
}

function wikiOrigin(kind) {
  const info = wildlife[kind];
  return '<img class="range-map" src="./assets/' + kind + '-range.webp" alt="Weltkarte mit markierter natürlicher Verbreitung: ' + info.range + '">' +
    '<div class="card-body wiki-facts"><p class="map-legend"><span aria-hidden="true"></span> Natürliche Verbreitung, vereinfacht</p>' +
    '<h2>Steckbrief</h2><dl>' + rows([['Wissenschaftlicher Name', '<i>' + species[kind].latin + '</i>'],
      ['Verbreitung', info.range], ['Lebensraum', info.habitat], ['Nahrung', info.diet], ['Gewicht', info.weight],
      ['Lebenserwartung', info.lifespan]]) + '</dl><h2>Verhalten</h2><p>' + info.behavior +
    '</p><h2>Fortpflanzung</h2><p>' + info.reproduction + '</p><div class="wiki-sources">' +
    [...info.sources, ['Karte: Natural Earth', 'https://www.naturalearthdata.com/']].map(([label, url]) =>
      '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
    ).join('') + '</div></div>';
}

function wikiPage() {
  if (wikiState.kind) {
    const { kind, tab } = wikiState;
    return '<button class="quiet wiki-back" data-wiki-back>‹ Zur Artenliste</button><h1 class="page-title">' + species[kind].name +
      '</h1><div class="wiki-tabs" role="tablist" aria-label="Tierdetails">' + Object.entries(wikiTabs).map(([key, label]) =>
        '<button role="tab" id="wiki-tab-' + key + '" aria-controls="wiki-panel" aria-selected="' + (tab === key) +
        '" tabindex="' + (tab === key ? 0 : -1) + '" data-wiki-tab="' + key + '">' + label + '</button>'
      ).join('') + '</div><article class="card wiki-panel" id="wiki-panel" role="tabpanel" aria-labelledby="wiki-tab-' + tab +
      '">' + (tab === 'game' ? wikiGame(kind) : wikiOrigin(kind)) + '</article>';
  }

  return '<h1 class="page-title">Tier-Wiki</h1><div class="fields wiki-filters"><label>Tiername<input type="search" id="wiki-search" placeholder="Tier suchen" ' +
    'autocomplete="off"></label>' + selectField('wiki-climate', 'Klima', [['', 'Alle Klimazonen'], ...Object.entries(climates).map(([key, item]) =>
      [key, item.label])], wikiState.climate) + '</div><div id="wiki-results" class="wiki-list" aria-live="polite">' + wikiResults() + '</div>';
}

function renderWiki() {
  app.innerHTML = wikiPage();
  const search = app.querySelector('#wiki-search');
  if (search) search.value = wikiState.query;
}

function setWikiTab(tab) {
  wikiState.tab = tab;
  renderWiki();
  app.querySelector('#wiki-tab-' + tab)?.focus({ preventScroll: true });
}

app.addEventListener('input', event => {
  if (event.target.id !== 'wiki-search') return;
  wikiState.query = event.target.value;
  app.querySelector('#wiki-results').innerHTML = wikiResults();
});
app.addEventListener('change', event => {
  if (event.target.name !== 'wiki-climate') return;
  wikiState.climate = event.target.value;
  app.querySelector('#wiki-results').innerHTML = wikiResults();
});
app.addEventListener('keydown', event => {
  if (!event.target.dataset.wikiTab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const tab = event.key === 'Home' ? 'game' : event.key === 'End' ? 'origin' : wikiState.tab === 'game' ? 'origin' : 'game';
  setWikiTab(tab);
});

function penPage(pen) {
  return '<div class="pen-page-heading"><button class="quiet" data-pen-back>‹ Zum Zoo</button><h1 class="page-title">' +
    penName(pen) + '</h1></div>' + penView(pen);
}

function openPen(id, replace = false) {
  if (!penById(id)) return;
  closeView();
  page = 'zoo';
  activePenId = id;
  if (penFromHash() !== id) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', '#gehege-' + id);
  }
  renderPage();
  window.scrollTo(0, 0);
}

function clearPenRoute() {
  activePenId = null;
  if (penFromHash()) window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

window.addEventListener('popstate', () => {
  closeView();
  activePenId = penFromHash();
  page = 'zoo';
  renderPage();
});

function renderPage() {
  updateHeader();
  nav.innerHTML = Object.entries(pages).map(([key, label]) => '<button data-page="' + key + '" ' + (page === key ? 'aria-current="page"' : '') + '>' + icon(key) + '<span>' + label + '</span></button>').join('');
  if (page === 'wiki') renderWiki();
  else {
    const pen = page === 'zoo' && penById(activePenId);
    app.innerHTML = pen ? penPage(pen) : page === 'zoo' ? zooPage() : officePage();
  }
}

function selectField(name, label, choices, current) {
  return '<label>' + label + '<select name="' + name + '">' + choices.map(([value, text]) =>
    '<option value="' + value + '"' + (value === current ? ' selected' : '') + '>' + text + '</option>'
  ).join('') + '</select></label>';
}

function configView(pen) {
  const config = pen ?? defaultConfig;
  const fields = [
    ['Umgebung', selectField('climate', 'Klima', Object.entries(climates).map(([key, info]) => [key, info.label]), config.climate)],
    ['Fläche', '<div class="area-field" role="group" aria-labelledby="area-label"><span id="area-label">Größe</span>' +
      '<div class="area-stepper"><button type="button" class="secondary" data-area-step="-1" aria-label="Fläche verkleinern">−</button>' +
      '<output id="area-value" aria-live="polite"></output><button type="button" class="secondary" data-area-step="1" aria-label="Fläche vergrößern">+</button>' +
      '<input type="hidden" name="area" value="' + config.area + '"></div></div>'],
    ['Zaun', selectField('fence', 'Zaunart', Object.entries(fences).map(([key, info]) => [key, info.label]), config.fence)],
  ];
  return '<form id="config"><div id="config-preview" aria-label="Gehegevorschau"></div><div class="builder-tabs" aria-label="Gehege gestalten">' +
    fields.map(([label], index) => '<button class="secondary" type="button" data-builder-tab="' + index + '" aria-pressed="' + (index === 0) + '">' + label + '</button>').join('') +
    '</div>' + fields.map(([, field], index) => '<div class="fields builder-field" data-builder-panel="' + index + '"' + (index ? ' hidden' : '') + '>' + field + '</div>').join('') +
    '<p class="form-note" id="config-note"></p><button type="submit" class="primary wide" id="config-submit"></button></form>';
}

function readConfig(form) {
  const data = new FormData(form);
  return { climate: data.get('climate'), area: Number(data.get('area')), fence: data.get('fence') };
}

function updateConfig(form) {
  const config = readConfig(form);
  const preview = form.querySelector('#config-preview');
  const signature = JSON.stringify(config);
  if (preview.dataset.config !== signature) {
    preview.dataset.config = signature;
    preview.innerHTML = habitatScene(config);
  }
  const areaLabel = form.querySelector('#area-value');
  const areaText = config.area + ' m²';
  if (areaLabel.textContent !== areaText) areaLabel.textContent = areaText;
  for (const control of form.querySelectorAll('[data-area-step]')) {
    control.disabled = stepArea(config.area, Number(control.dataset.areaStep)) === config.area;
  }
  const pen = penById(view.id);
  const price = configPrice(config, pen);
  const crowded = pen && residents(zoo, pen.id).length > Math.floor(config.area / 10);
  const button = form.querySelector('#config-submit');
  button.disabled = price === null || zoo.cash < price || crowded;
  button.innerHTML = (pen ? 'Anpassen' : 'Gehege kaufen') + ' ' + money(price ?? 0);
  form.querySelector('#config-note').textContent = crowded ? 'Für die Tiere in diesem Gehege ist die Fläche zu klein.' :
    zoo.cash < price ? 'Dafür fehlt dir Zoogeld.' : pen ? 'Aufwertungen kosten den Aufpreis. Beim Rückbau gibt es keine Erstattung.' : '';
}

function animalRow(animal, action, label, id = animal.id, disabled = false) {
  const core = img(animal.kind, 'wiki', true) + '<span><strong>' + animal.name + '</strong><small>' + sexes[animal.sex] + ' · ' + lifeStage(zoo, animal) + '</small></span>';
  if (action === 'animal') return '<button class="animal animal-link" data-open="animal" data-id="' + id + '">' + core + '<span aria-hidden="true">›</span></button>';
  return '<article class="animal">' + core + '<button class="secondary" data-action="' + action + '" data-id="' + id + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button></article>';
}

function penView(pen) {
  const score = penSatisfaction(zoo, pen.id);
  const { message } = breeding(zoo, pen);
  const animals = residents(zoo, pen.id);
  return '<div class="pen-stage">' + habitatScene(pen, animals, zoo, 'detail') + '</div><div class="pen-page-content"><div class="pen-summary"><span>' + climates[pen.climate].label + ' · ' + pen.area + ' m² · ' + fences[pen.fence].label + '</span>' +
    '<strong>' + (score === null ? 'Keine Tiere' : score + ' % Zufriedenheit') + '</strong></div><p class="care">' + message + '</p>' +
    repairRow(pen) + '<div class="pen-actions"><button class="primary" data-open="assign" data-id="' + pen.id + '">Tiere zuweisen</button><button class="secondary" data-open="config" data-id="' + pen.id + '">Gehege anpassen</button><button class="secondary" data-open="group" data-id="' + pen.id + '">Bereich ändern</button></div>' +
    (pen.clean ? '' : '<button class="secondary wide" data-action="clean" data-id="' + pen.id + '" ' + (zoo.cash < 20 ? 'disabled' : '') + '>Gehege reinigen ' + money(20) + '</button>') +
    '<button class="secondary wide" data-open="landscape" data-id="' + pen.id + '">Landschaft wechseln <span aria-hidden="true">›</span></button>' +
    '<div class="animal-list">' + animals.map(animal => animalRow(animal, 'animal')).join('') + '</div>' +
    (animals.length === 0 ? '<button class="quiet" data-action="demolish" data-id="' + pen.id + '">Gehege abreißen</button>' : '') + '</div>';
}

function animalView(animal) {
  const info = species[animal.kind];
  const score = satisfaction(zoo, animal);
  const age = ((zoo.time - animal.born) / DAY).toLocaleString('de-DE', { maximumFractionDigits: 1 });
  return '<div class="animal-profile">' + img(animal.kind, 'wiki') + '<div><p>' + sexes[animal.sex] + ' · ' +
    lifeStage(zoo, animal) + '</p><p>' + age + ' Zoo-Jahre</p>' + (score ? '<strong>' + score.total + ' % Zufriedenheit</strong>' : '') + '</div></div>' +
    (score ? '<div class="need-list">' + score.categories.map(({ label, score, detail }) => '<div class="need"><div><strong>' + label +
      '</strong><span>' + score + ' %</span></div><progress aria-label="' + label + '" value="' + score + '" max="100"></progress><small>' + detail + '</small></div>').join('') + '</div>' : '') +
    (score ? '<p>Spenden pro Monat ' + money(Math.round(stats(zoo).donationsByAnimal[animal.id] ?? 0)) + '</p>' : '') +
    '<div class="pen-actions">' +
    (animal.pen !== null ? '<button class="secondary" data-action="move" data-id="' + animal.id + '">Ins Übergangslager</button>' : '') +
    (animal.bred ? '<button class="secondary" data-action="release" data-id="' + animal.id + '" ' +
      (!score || score.total < 80 || lifeStage(zoo, animal) === 'Jungtier' ? 'disabled' : '') + '>Auswildern ' + money(info.release, 'token') + '</button>' :
      '<button class="quiet" data-action="return" data-id="' + animal.id + '">Zurückgeben</button>') + '</div>';
}

function marketView() {
  return '<div class="animal-list">' + Object.entries(species).map(([kind, info]) =>
    '<article class="market-card card card-body"><div class="animal">' + img(kind, 'wiki', true) + '<span><strong>' + info.name + '</strong><small>Je Tier ' + money(info.price, 'token') + '</small></span></div>' +
    '<div class="pen-actions">' + Object.entries({ w: 'Weibchen', m: 'Männchen' }).map(([sex, label]) =>
      '<button class="primary" data-action="buy" data-kind="' + kind + '" data-sex="' + sex + '" ' + (zoo.tokens < info.price ? 'disabled' : '') + '>' + label + ' kaufen</button>').join('') +
    '</div></article>').join('') + '</div>';
}

function assignView(pen) {
  const animals = holding();
  if (!animals.length) return '<div class="empty">Im Übergangslager warten gerade keine Tiere.</div><button class="primary" data-open="market">Zur Tiervermittlung</button>';
  return '<div class="animal-list">' + animals.map(animal => animalRow(animal, 'assign', 'Zuweisen', animal.id, !canAssign(zoo, animal, pen))).join('') +
    '</div><p>Jede Tierart kann in genau einem Gehege leben. Den passenden Platzbedarf findest du im Wiki.</p>';
}

function repairRow(item) {
  const cost = repairCost(item);
  return '<div class="repair-row"><span>Zustand <strong>' + Math.round(item.condition) + ' %</strong></span>' +
    '<button class="secondary" data-action="repair" data-id="' + item.id + '" ' +
    (Math.round(item.condition) === 100 || zoo.cash < cost ? 'disabled' : '') + '>Reparieren ' + money(cost) + '</button></div>';
}

function operationsView() {
  const economy = stats(zoo);
  const fiscalRows = [
    ['Eintritt', money(economy.tickets)],
    ...Object.entries(concessions).map(([key, info]) => [info.label, money(Math.round(economy.sales[key].revenue))]),
    ['Spenden', money(Math.round(economy.donations))],
    ['Futter und Personal', money(-(economy.feed + economy.wages))],
    ['Saldo', money(Math.round(economy.net))],
  ];
  return '<article class="card card-body"><h3>Pro Zoo-Monat</h3><dl>' + rows(fiscalRows) + '</dl></article><div class="animal-list">' +
    Object.entries(concessions).map(([key, info]) => {
      const { coverage, units, perStand } = economy.sales[key];
      return '<article class="card card-body"><h3>' + info.name + '</h3><p>' + perStand.length + ' gebaut · ' +
        Math.round(coverage * 100) + ' % Nachfrage gedeckt · ' + Math.round(units) + ' Verkäufe / Monat</p>' +
        perStand.map(({ stand }) => repairRow(stand)).join('') + '<button class="primary wide" data-action="stand" data-kind="' + key + '" ' +
        (zoo.cash < info.cost ? 'disabled' : '') + '>Bauen ' + money(info.cost) + '</button></article>';
    }).join('') + Object.entries(facilities).map(([key, info]) =>
    '<article class="card card-body"><h3>' + info.name + '</h3><p>' + info.description + '</p><button class="secondary wide" data-action="facility" data-key="' + key + '" ' +
    (zoo[key] || zoo.cash < info.cost ? 'disabled' : '') + '>' + (zoo[key] ? 'Aktiv' : info.action + ' ' + money(info.cost)) + '</button></article>').join('') + '</div>';
}

function settingsView() {
  return '<div class="settings-actions"><button class="secondary" data-action="test-cash">+1.000 Zoogeld</button>' +
    '<button class="secondary" data-action="test-tokens">+100 Tiermünzen</button><button class="secondary" data-action="skip-month">2 Stunden vorspulen</button>' +
    '<button class="secondary" data-action="skip-year">24 Stunden vorspulen</button>' +
    '<button class="primary" data-action="update">Nach Updates suchen</button></div>';
}

function researchView() {
  return '<div class="animal-list"><article class="card card-body"><h3>Tierbedürfnisse</h3><p>Im Wiki findest du pro Art das passende Klima sowie den Bedarf an Platz, Pflanzen, Wasser und Gruppengröße.</p><button class="secondary" data-page="wiki">Zum Tier-Wiki</button></article>' +
    '<article class="card card-body"><h3>Fortpflanzung</h3><p>Ein erwachsenes Weibchen, ein erwachsenes Männchen und genug Platz für ein Jungtier sind Voraussetzung. Ab 55 % Gehegezufriedenheit ist Nachwuchs möglich. Je höher die Zufriedenheit, desto häufiger kann Nachwuchs kommen.</p></article></div>';
}

function diaryView() {
  return zoo.log.length ? '<ul class="diary card">' + zoo.log.map(entry => '<li><span>Jahr ' + (1 + Math.floor(entry.time / DAY)) +
    '</span><strong>' + entry.message + '</strong></li>').join('') + '</ul>' : '<div class="empty">Hier erscheinen Einzüge, Geburten und andere Ereignisse.</div>';
}

function showView(key, id = null, back = view) {
  const pen = penById(id);
  const animal = animalById(id);
  const stand = standById(id);
  const item = pen ?? stand;
  const views = {
    'stand-detail': [stand && concessions[stand.kind].name, () => standView(stand)],
    group: [item && 'Bereich ändern', () => groupView(item)],
    landscape: [pen && 'Landschaft wechseln', () => landscapeView(pen)],
    config: [pen ? 'Gehege anpassen' : 'Neues Gehege', () => configView(pen)],
    animal: [animal?.name, () => animalView(animal)],
    assign: [pen && 'Tiere zuweisen', () => assignView(pen)],
    market: ['Tiervermittlung', marketView],
    holding: ['Übergangslager', () => holding().length ?
      '<div class="animal-list">' + holding().map(item => animalRow(item, 'animal')).join('') + '</div>' :
      '<div class="empty">Dein Übergangslager ist leer.</div>'],
    operations: ['Zoobetrieb', operationsView],
    settings: ['Einstellungen', settingsView],
    research: ['Forschung', researchView],
    diary: ['Zoo-Tagebuch', diaryView],
  };
  const [title, content] = views[key] ?? [];
  if (!title) return closeView();
  view = { key, id, back };
  modal.innerHTML = '<div class="dialog-head">' + (back ? '<button class="close back" data-back aria-label="Zurück">‹</button>' : '') +
    '<h2 id="dialog-title">' + title + '</h2><button class="close" data-close aria-label="Schließen">×</button></div><div class="dialog-notice" role="status"></div>' + content();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  const form = modal.querySelector('#config');
  if (form) updateConfig(form);
}

function closeView() {
  view = null;
  modal.close();
}

function updateView() {
  if (!view) return;
  const { key, id, back } = view;
  const scroll = modal.scrollTop;
  const button = document.activeElement;
  const buttons = [...modal.querySelectorAll('button')];
  const index = buttons.indexOf(button);
  showView(key, id, back);
  modal.scrollTop = scroll;
  if (index >= 0) modal.querySelectorAll('button')[index]?.focus({ preventScroll: true });
}

modal.addEventListener('close', () => { if (!modal.open) view = null; });
modal.addEventListener('change', event => {
  const form = event.target.closest('#config');
  if (form) updateConfig(form);
});
modal.addEventListener('submit', event => {
  if (event.target.id === 'group-form') {
    event.preventDefault();
    syncTime();
    const item = penById(view.id) ?? standById(view.id);
    if (!item) return;
    item.group = selectedGroup(event.target);
    save();
    renderPage();
    const back = view.back;
    if (back) showView(back.key, back.id, back.back);
    else closeView();
    return;
  }
  if (event.target.id !== 'config') return;
  event.preventDefault();
  syncTime();
  const id = view.id;
  const success = build(zoo, readConfig(event.target), id);
  if (!success) {
    updateConfig(event.target);
    return;
  }
  save();
  openPen(id ?? zoo.pens.at(-1).id, id !== null);
  toast(id === null ? 'Gehege eröffnet.' : 'Gehege angepasst.');
});

function runAction(data) {
  const id = Number(data.id);
  const animal = animalById(id);
  switch (data.action) {
    case 'landscape': {
      const pen = penById(id);
      const variant = Number(data.variant);
      if (!pen || !Number.isInteger(variant) || variant < 0 || variant >= landscapeNames.length) return false;
      pen.landscape = variant;
      return landscapeNames[variant] + ' ausgewählt.';
    }
    case 'test-cash':
      zoo.cash += 1000;
      return '1.000 Zoogeld hinzugefügt.';
    case 'test-tokens':
      zoo.tokens += 100;
      return '100 Tiermünzen hinzugefügt.';
    case 'demolish': {
      const pen = penById(id);
      if (!pen || residents(zoo, id).length || !window.confirm(penName(pen) + ' abreißen? Der Baupreis wird nicht erstattet.')) return false;
      return demolish(zoo, id) && 'Gehege abgerissen.';
    }
    case 'skip-month':
      advance(zoo, MONTH);
      return 'Ein Zoo-Monat ist vergangen.';
    case 'skip-year':
      advance(zoo, DAY);
      return 'Ein Zoo-Jahr ist vergangen.';
    case 'stand': return buildStand(zoo, data.kind) && 'Stand eröffnet.';
    case 'repair': return repair(zoo, penById(id) ?? zoo.stands.find(stand => stand.id === id)) && 'Reparatur abgeschlossen.';
    case 'buy': return buy(zoo, data.kind, data.sex) && 'Tier wartet im Übergangslager.';
    case 'assign': return assign(zoo, id, view.id) && 'Tier wurde zugewiesen.';
    case 'move': return moveToHolding(zoo, id) && 'Tier ist im Übergangslager.';
    case 'release': return animal && window.confirm(animal.name + ' dauerhaft auswildern?') && release(zoo, id) && 'Tier ausgewildert.';
    case 'return': return animal && window.confirm(animal.name + ' an die Tiervermittlung zurückgeben? Du erhältst den Kaufpreis in Tiermünzen zurück.') &&
      returnAnimal(zoo, id) && 'Tier zurückgegeben.';
    case 'clean': return clean(zoo, id) && 'Gehege gereinigt.';
    case 'facility': return facility(zoo, data.key) && 'Ausbau abgeschlossen.';
    default: return false;
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.type === 'submit' && button.form) return;
  const data = button.dataset;
  if (data.builderTab !== undefined) {
    for (const control of button.form.querySelectorAll('[data-builder-tab]')) {
      control.setAttribute('aria-pressed', String(control === button));
    }
    for (const panel of button.form.querySelectorAll('[data-builder-panel]')) {
      panel.hidden = panel.dataset.builderPanel !== data.builderTab;
    }
    return;
  }
  if (data.zooLayout || data.groupOrder || data.collapse) {
    syncTime();
    if (data.zooLayout) zoo.zooLayout = data.zooLayout;
    if (data.groupOrder) reorderGroup(zoo, data.group, Number(data.groupOrder));
    if (data.collapse) {
      if (collapsedGroups.has(data.collapse)) collapsedGroups.delete(data.collapse);
      else collapsedGroups.add(data.collapse);
    }
    save();
    renderPage();
    return;
  }
  if (data.areaStep) {
    const area = button.form.elements.namedItem('area');
    area.value = stepArea(Number(area.value), Number(data.areaStep));
    updateConfig(button.form);
    return;
  }
  if (page === 'wiki') {
    if (data.wikiKind) {
      wikiState.kind = data.wikiKind;
      wikiState.tab = 'game';
      renderWiki();
      window.scrollTo(0, 0);
      return;
    }
    if (data.wikiTab) {
      setWikiTab(data.wikiTab);
      return;
    }
    if (data.wikiBack !== undefined) {
      const previous = wikiState.kind;
      wikiState.kind = null;
      renderWiki();
      app.querySelector('[data-wiki-kind="' + previous + '"]')?.focus();
      return;
    }
  }
  syncTime();
  if (data.penBack !== undefined) {
    clearPenRoute();
    renderPage();
    window.scrollTo(0, 0);
  } else if (data.open === 'pen') {
    openPen(Number(data.id));
  } else if (data.page) {
    closeView();
    clearPenRoute();
    page = data.page;
    if (page === 'wiki') wikiState.kind = null;
    window.scrollTo(0, 0);
    renderPage();
  } else if (data.open) {
    showView(data.open, data.id === undefined ? null : Number(data.id));
  } else if (data.close !== undefined) {
    closeView();
  } else if (data.back !== undefined && view?.back) {
    const { key, id, back } = view.back;
    showView(key, id, back);
  } else if (data.action) {
    if (data.action === 'update') {
      checkForUpdate(button);
      return;
    }
    const message = runAction(data);
    if (!message) return;
    if (data.action === 'demolish') clearPenRoute();
    save();
    renderPage();
    if (data.action === 'demolish') window.scrollTo(0, 0);
    if (['move', 'release', 'return'].includes(data.action)) {
      const back = view.back;
      if (back) showView(back.key, back.id, back.back);
      else closeView();
    } else {
      updateView();
    }
    toast(message);
  }
});

function syncTime() {
  const latest = readSave();
  if (latest?.version === 3 && latest.updated >= zoo.updated) zoo = latest;
  const wasPaused = tick(zoo);
  save();
  if (wasPaused) toast('Dein Zoo ist aus der Winterpause zurück.');
}

function refresh() {
  const snapshot = () => JSON.stringify([zoo.log[0], zoo.pens.map(pen => [pen.clean, Math.round(pen.condition)]),
    zoo.stands.map(stand => Math.round(stand.condition)), zoo.animals.map(animal => lifeStage(zoo, animal)), zoo.cash > 0]);
  const before = snapshot();
  const lastLog = zoo.log[0];
  syncTime();
  const after = snapshot();
  updateHeader();
  if (before !== after) {
    if (page !== 'wiki') renderPage();
    if (!['config', 'group'].includes(view?.key)) updateView();
    if (zoo.log[0]?.message !== lastLog?.message) toast(zoo.log[0].message);
  }
  const form = modal.querySelector('#config');
  if (view?.key === 'config' && form) updateConfig(form);
  if (view?.key === 'operations') {
    for (const button of modal.querySelectorAll('[data-key]')) {
      button.disabled = zoo[button.dataset.key] || zoo.cash < facilities[button.dataset.key].cost;
    }
  }
  if (['operations', 'pen', 'stand-detail'].includes(view?.key)) {
    for (const button of modal.querySelectorAll('[data-action="repair"]')) {
      const id = Number(button.dataset.id);
      const item = penById(id) ?? zoo.stands.find(stand => stand.id === id);
      const cost = repairCost(item);
      button.disabled = Math.round(item.condition) === 100 || zoo.cash < cost;
      button.innerHTML = 'Reparieren ' + money(cost);
    }
  }
  if (view?.key === 'operations') {
    for (const button of modal.querySelectorAll('[data-action="stand"]')) {
      button.disabled = zoo.cash < concessions[button.dataset.kind].cost;
    }
  }
  if (view?.key === 'pen') {
    const cleanButton = modal.querySelector('[data-action="clean"]');
    if (cleanButton) cleanButton.disabled = zoo.cash < 20;
  }
  if (page === 'zoo' && activePenId) {
    const pen = penById(activePenId);
    const cleanButton = app.querySelector('[data-action="clean"]');
    const repairButton = app.querySelector('[data-action="repair"]');
    if (cleanButton) cleanButton.disabled = zoo.cash < 20;
    if (repairButton && pen) {
      const cost = repairCost(pen);
      repairButton.disabled = Math.round(pen.condition) === 100 || zoo.cash < cost;
      repairButton.innerHTML = 'Reparieren ' + money(cost);
    }
  }
}

const worker = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
const registration = worker?.register('./sw.js', { updateViaCache: 'none' }).catch(() => null);
let currentController = worker?.controller;
let updateReady = false;
worker?.addEventListener('controllerchange', () => {
  if (currentController) updateReady = true;
  currentController = worker.controller;
});

async function checkForUpdate(button) {
  button.disabled = true;
  try {
    if (updateReady) {
      window.location.reload();
      return;
    }
    const reg = await registration;
    if (!reg) throw new Error('Service Worker unavailable');
    const oldWorker = worker.controller;
    await reg.update();
    const next = reg.installing ?? reg.waiting ?? (reg.active !== oldWorker ? reg.active : null);
    if (!next || !oldWorker) {
      toast('Du spielst die aktuelle Version.');
      return;
    }
    if (next.state !== 'activated') {
      await new Promise((resolve, reject) => {
        const watch = () => {
          if (next.state === 'activated' || next.state === 'redundant') {
            next.removeEventListener('statechange', watch);
            if (next.state === 'activated') resolve();
            else reject(new Error('Update installation failed'));
          }
        };
        next.addEventListener('statechange', watch);
        next.postMessage('ACTIVATE_UPDATE');
        watch();
      });
    }
    window.location.reload();
  } catch {
    toast('Update-Suche fehlgeschlagen. Prüfe deine Verbindung.');
  } finally {
    button.disabled = false;
  }
}

syncTime();
renderPage();
setInterval(() => { if (!document.hidden) refresh(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
