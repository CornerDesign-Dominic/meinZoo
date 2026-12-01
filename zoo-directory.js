import { DAY, isInHolding, animalAppeal, concessions, enclosureInfo, penName, penSatisfaction, repairCost, species, stats } from './game.js';
import { activeStandDesign, standDesigns } from './pixel-zoo.js';
import { zooLayoutSections } from './zoo-layout.js';
import { escapeText as esc } from './zoo-view.js';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const alphabetical = new Intl.Collator('de-DE', { numeric: true, sensitivity: 'base' });
const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('de-DE').replace(/ß/g, 'ss');
const matches = (query, fields) => query.every(term => fields.some(field => normalize(field).includes(term)));
const terms = input => normalize(input).trim().split(/\s+/).filter(Boolean);
const icon = name => '<img class="directory-icon" alt="" aria-hidden="true" src="./assets/ui-' + name + '.webp" width="42" height="42">';
const plannedRepairCost = item => Math.round(item.condition) < 100 ? repairCost(item) : 0;
const artwork = name => '<img class="directory-art" alt="" loading="lazy" decoding="async" src="./assets/pixel-' + name + '.webp" width="48" height="38">';
const managementTabs = { pens: 'Gehege', stands: 'Buden', animals: 'Tiere' };
const sortFields = {
  pens: { name: ['Name'], location: ['Bereich'], satisfaction: ['Zufriedenheit'], condition: ['Zustand'],
    repair: ['Reparaturkosten', true], occupancy: ['Auslastung', true], appeal: ['Ansehen', true] },
  stands: { name: ['Art'], location: ['Bereich'], condition: ['Zustand'], repair: ['Reparaturkosten', true],
    income: ['Monatseinnahmen', true] },
  animals: { name: ['Name'], kindName: ['Tierart'], age: ['Alter', true], location: ['Aufenthaltsort'],
    appeal: ['Ansehen', true] },
};
const mapState = { query: '', expanded: new Set() };
const managementState = { view: 'pens', queries: {}, sorts: {}, sortOpen: false, animalLocation: '' };

function heading(title, motif) {
  return '<div class="directory-heading">' + icon(motif) +
    '<h1 tabindex="-1">' + title + '</h1></div>';
}

function managementTabBar(current) {
  return '<div class="directory-tabs" role="group" aria-label="Verwaltungslisten">' +
    Object.entries(managementTabs).map(([key, label]) =>
      '<button type="button"' + (current === key ? ' class="primary"' : '') + ' data-directory-tab="' + key +
      '" aria-pressed="' + (current === key) + '">' + label + '</button>'
    ).join('') + '</div>';
}

function search(value, label) {
  return '<label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span>' +
    '<span class="sr-only">Suchen</span><input type="search" data-directory-search autocomplete="off" placeholder="' +
    label + '" value="' + esc(value) + '"></label>';
}

function metric(label, value) {
  return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>';
}

function currency(value) {
  return '<span class="directory-money">' + icon('coin') + number.format(Math.round(value)) + '<span class="sr-only"> Zoogeld</span></span>';
}

function mapItem(zoo, item, location) {
  if (item.area) {
    const { kind } = enclosureInfo(zoo, item);
    const kindName = species[kind].name;
    return { id: item.id, name: penName(zoo, item), kindName, location, art: kind + '-pose-0', open: 'pen' };
  }
  const key = activeStandDesign(item);
  const design = standDesigns[item.kind][key];
  return { id: item.id, name: concessions[item.kind].name, kindName: design.label, location,
    art: 'stand-european-' + key, open: 'stand-detail' };
}

function mapGroups(zoo) {
  return zooLayoutSections(zoo).map(({ id, name, items }) => ({
    id, name, items: items.map(item => mapItem(zoo, item, name || 'Ohne Gruppe')),
  }));
}

function detailButton(entry, secondaryText) {
  return '<button type="button" class="directory-entry" data-open="' + entry.open + '" data-id="' + entry.id + '">' +
    artwork(entry.art) + '<span><strong>' + esc(entry.name) + '</strong><small>' + esc(secondaryText) +
    '</small></span><span class="directory-chevron" aria-hidden="true">›</span></button>';
}

function jumpButton(id, label) {
  return '<button type="button" class="directory-map-action" data-zoo-jump="' + id + '" aria-label="' +
    esc(label + ' im Zoo zeigen') + '">' + icon('shop-area') + '</button>';
}

function mapList(items) {
  if (!items.length) return '';
  return '<ul class="directory-list">' + items.map(item => {
    const detailIcon = item.open === 'pen' ? 'tiere' : 'verwaltung';
    return '<li class="directory-map-row"><div class="directory-map-label">' + artwork(item.art) +
      '<span><strong>' + esc(item.name) + '</strong><small>' + esc(item.kindName) + '</small></span></div>' +
      '<button type="button" class="directory-map-action" data-open="' + item.open + '" data-id="' + item.id +
      '" aria-label="' + esc(item.name + ' öffnen') + '">' + icon(detailIcon) + '</button>' +
      jumpButton(item.id, item.name) + '</li>';
  }).join('') + '</ul>';
}

function groupContent(group, filtered, query) {
  const list = mapList(filtered);
  if (!group.name) return list;
  const penCount = filtered.filter(({ open }) => open === 'pen').length;
  const standCount = filtered.length - penCount;
  const counts = [
    penCount ? penCount + ' Gehege' : '',
    standCount ? standCount + (standCount === 1 ? ' Bude' : ' Buden') : '',
  ].filter(Boolean).join(' · ');
  const open = query.length || mapState.expanded.has(group.id);
  return '<details class="directory-area" data-directory-area="' + esc(group.id) + '"' + (open ? ' open' : '') +
    '><summary><span><strong>' + esc(group.name) + '</strong><small>' + esc(counts || 'Noch keine Einträge') +
    '</small></span>' + icon('map-chevron') + '</summary>' + (list || '<p class="directory-empty">' +
      (group.items.length ? 'Keine passenden Einträge.' : 'In diesem Bereich steht noch nichts.') + '</p>') + '</details>';
}

function mapResults(zoo) {
  const query = terms(mapState.query);
  const match = item => matches(query, [item.name, item.kindName, item.location]);
  const entrance = matches(query, ['Eingang', 'Eingangsbereich', 'Kasse']) ?
    '<div class="directory-entrance"><span>' + icon('zoo') + '<strong>Eingang</strong></span>' + jumpButton('entrance', 'Eingang') + '</div>' : '';
  const areas = mapGroups(zoo).map(group => {
    const filtered = group.items.filter(match);
    return filtered.length || (!query.length && group.name) || (group.name && matches(query, [group.name]))
      ? groupContent(group, filtered, query) : '';
  }).join('');
  return entrance + areas || '<p class="directory-empty">Keine Bereiche oder Einträge gefunden.</p>';
}

export function renderZooMap(zoo) {
  return '<section class="zoo-directory" data-zoo-directory="map">' + heading('Karte', 'shop-area') +
    '<div class="directory-body"><label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span>' +
    '<span class="sr-only">Karte durchsuchen</span><input type="search" data-directory-search autocomplete="off" ' +
    'placeholder="Gehege, Bude oder Gruppe suchen" value="' + esc(mapState.query) + '"></label>' +
    '<div class="directory-results" data-directory-results>' + mapResults(zoo) + '</div></div></section>';
}

function managementEntries(zoo, view) {
  const byPen = new Map(zoo.pens.map(pen => [pen.id, []]));
  for (const animal of zoo.animals) byPen.get(animal.pen)?.push(animal);
  if (view === 'animals') {
    const pens = new Map(zoo.pens.map(pen => [pen.id, penName(zoo, pen)]));
    const filter = managementState.animalLocation;
    return zoo.animals.filter(animal => !filter || (filter === 'storage' ? isInHolding(animal) : pens.has(animal.pen))).map(animal => ({
      id: animal.id, name: animal.name, kindName: species[animal.kind].name,
      location: animal.nursery ? 'Aufzuchtstation' : pens.get(animal.pen) ?? 'Übergangslager',
      art: animal.kind + '-pose-0', open: 'animal', age: (zoo.time - animal.born) / DAY, appeal: animalAppeal(animal),
    }));
  }

  const location = new Map(zooLayoutSections(zoo).flatMap(group =>
    group.items.map(item => [item.id, group.name || 'Ohne Gruppe'])
  ));
  if (view === 'pens') return zoo.pens.map(pen => {
    const animals = byPen.get(pen.id);
    const { capacity } = enclosureInfo(zoo, pen);
    return { ...mapItem(zoo, pen, location.get(pen.id)), satisfaction: penSatisfaction(zoo, pen.id),
      condition: pen.condition, repair: plannedRepairCost(pen), occupancy: animals.length / capacity,
      places: animals.length + ' / ' + capacity, appeal: animals.reduce((sum, animal) => sum + animalAppeal(animal), 0) };
  });

  const income = new Map(Object.entries(stats(zoo).sales).flatMap(([kind, sale]) =>
    sale.perStand.map(({ stand, units }) => [stand.id, units * concessions[kind].price])
  ));
  return zoo.stands.map(stand => ({ ...mapItem(zoo, stand, location.get(stand.id)), condition: stand.condition,
    repair: plannedRepairCost(stand), income: income.get(stand.id) ?? 0 }));
}

function entryMetrics(entry, view) {
  if (view === 'pens') return metric('Zufriedenheit', entry.satisfaction === null ? '–' : entry.satisfaction + ' %') +
    metric('Zustand', Math.round(entry.condition) + ' %') + metric('Reparatur', currency(entry.repair)) +
    metric('Plätze', entry.places) + metric('Ansehen', number.format(entry.appeal));
  if (view === 'stands') return metric('Zustand', Math.round(entry.condition) + ' %') +
    metric('Reparatur', currency(entry.repair)) + metric('Einnahmen / Monat', currency(entry.income));
  return metric('Alter', number.format(entry.age) + (Math.round(entry.age * 10) === 10 ? ' Zoo-Jahr' : ' Zoo-Jahre')) +
    metric('Ansehen', number.format(entry.appeal));
}

function currentSort(view) {
  return managementState.sorts[view] ?? { key: view === 'pens' ? 'satisfaction' : 'name', descending: false };
}

function compareEntries(a, b, sort) {
  const left = a[sort.key];
  const right = b[sort.key];
  if ((left === null) !== (right === null)) return left === null ? 1 : -1;
  const value = typeof left === 'number' ? left - right : alphabetical.compare(left ?? '', right ?? '');
  return (sort.descending ? -value : value) || alphabetical.compare(a.name, b.name) || a.id - b.id;
}

function managementResults(zoo) {
  const view = managementState.view;
  const query = terms(managementState.queries[view] ?? '');
  const entries = managementEntries(zoo, view).filter(entry => matches(query, [entry.name, entry.kindName, entry.location]))
    .sort((a, b) => compareEntries(a, b, currentSort(view)));
  if (!entries.length) return '<p class="directory-empty">' + (query.length || (view === 'animals' && managementState.animalLocation)
    ? 'Keine passenden Einträge gefunden.'
    : { pens: 'Es gibt noch keine Gehege.', stands: 'Es gibt noch keine Buden.', animals: 'Es gibt noch keine Tiere.' }[view]) + '</p>';

  return '<p class="directory-count">' + number.format(entries.length) + ' ' +
    ({ pens: 'Gehege', stands: entries.length === 1 ? 'Bude' : 'Buden', animals: entries.length === 1 ? 'Tier' : 'Tiere' }[view]) +
    '</p><ul class="directory-list directory-register">' +
    entries.map(entry => '<li>' + detailButton(entry, view === 'pens' ? entry.location : entry.kindName + ' · ' + entry.location) +
      '<dl>' + entryMetrics(entry, view) + '</dl></li>').join('') + '</ul>';
}

function sortControls(view) {
  const sort = currentSort(view);
  const options = Object.entries(sortFields[view]).map(([key, [label]]) =>
    '<button type="button" data-directory-sort-option="' + key + '" aria-pressed="' +
    (key === sort.key) + '">' + label + '</button>').join('');
  return '<div class="directory-sort"><details class="directory-sort-picker" data-directory-sort' +
    (managementState.sortOpen ? ' open' : '') + '><summary class="primary"><span>Sortieren nach <strong data-directory-sort-label>' +
    sortFields[view][sort.key][0] + '</strong></span>' + icon('map-chevron') + '</summary>' +
    '<div class="directory-sort-options" role="group" aria-label="Sortierkriterium">' + options + '</div></details>' +
    '<button type="button" class="primary directory-direction" data-directory-direction aria-label="Absteigend sortieren" ' +
    'aria-pressed="' + sort.descending + '">' + icon('map-chevron') + '</button></div>';
}

function animalLocationFilters() {
  const options = [['storage', 'Nur im Lager'], ['pen', 'Nur im Gehege']];
  return '<div class="directory-storage" role="group" aria-label="Aufenthaltsort">' + options.map(([key, label]) =>
    '<label><input type="checkbox" data-directory-location="' + key + '"' +
    (managementState.animalLocation === key ? ' checked' : '') + '> ' + label + '</label>').join('') + '</div>';
}

function managementBody(zoo) {
  const view = managementState.view;
  return managementTabBar(view) + '<div class="directory-filters">' +
    search(managementState.queries[view] ?? '', view === 'animals' ? 'Name, Tierart oder Gehege' : 'Name oder Bereich') +
    sortControls(view) + '</div>' + (view === 'animals' ? animalLocationFilters() : '') +
    '<div class="directory-results" data-directory-results>' + managementResults(zoo) + '</div>';
}

export function renderZooManagement(zoo) {
  return '<section class="zoo-directory" data-zoo-directory="management">' + heading('Verwaltung', 'verwaltung') +
    '<div class="directory-body" data-directory-body>' + managementBody(zoo) + '</div></section>';
}

export function bindZooDirectory(root, getZoo) {
  function refresh(section) {
    const map = section.dataset.zooDirectory === 'map';
    section.querySelector('[data-directory-results]').innerHTML = map ? mapResults(getZoo()) : managementResults(getZoo());
  }

  root.addEventListener('input', event => {
    const input = event.target.closest('[data-directory-search]');
    if (!input) return;
    const section = input.closest('[data-zoo-directory]');
    if (section.dataset.zooDirectory === 'map') mapState.query = input.value;
    else managementState.queries[managementState.view] = input.value;
    refresh(section);
  });

  root.addEventListener('change', event => {
    const input = event.target.closest('[data-directory-location]');
    if (!input) return;
    const section = input.closest('[data-zoo-directory="management"]');
    managementState.animalLocation = input.checked ? input.dataset.directoryLocation : '';
    for (const option of section.querySelectorAll('[data-directory-location]')) {
      option.checked = option.dataset.directoryLocation === managementState.animalLocation;
    }
    refresh(section);
  });

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-directory-tab], [data-directory-direction], [data-directory-sort-option]');
    if (!button) return;
    const section = button.closest('[data-zoo-directory="management"]');
    if (!section) return;
    if (button.matches('[data-directory-sort-option]')) {
      const view = managementState.view;
      const key = button.dataset.directorySortOption;
      const [label, descending = false] = sortFields[view][key];
      managementState.sorts[view] = { key, descending };
      section.querySelector('[data-directory-sort-label]').textContent = label;
      section.querySelector('[data-directory-direction]').setAttribute('aria-pressed', descending);
      const picker = button.closest('[data-directory-sort]');
      for (const option of picker.querySelectorAll('[data-directory-sort-option]')) {
        option.setAttribute('aria-pressed', option === button);
      }
      picker.open = false;
      managementState.sortOpen = false;
      picker.querySelector('summary').focus();
      refresh(section);
      return;
    }
    if (button.matches('[data-directory-direction]')) {
      const { key, descending } = currentSort(managementState.view);
      managementState.sorts[managementState.view] = { key, descending: !descending };
      button.setAttribute('aria-pressed', !descending);
      refresh(section);
      return;
    }
    const view = button.dataset.directoryTab;
    if (!Object.hasOwn(managementTabs, view) || view === managementState.view) return;
    managementState.view = view;
    managementState.sortOpen = false;
    const body = section.querySelector('[data-directory-body]');
    body.innerHTML = managementBody(getZoo());
    body.querySelector('[data-directory-tab][aria-pressed="true"]').focus({ preventScroll: true });
  });

  root.addEventListener('toggle', event => {
    const detail = event.target;
    if (detail.matches('[data-directory-sort]') && detail.isConnected) {
      managementState.sortOpen = detail.open;
      return;
    }
    if (!detail.matches('[data-directory-area]') || !detail.isConnected || terms(mapState.query).length) return;
    if (detail.open) mapState.expanded.add(detail.dataset.directoryArea);
    else mapState.expanded.delete(detail.dataset.directoryArea);
  }, true);
}
