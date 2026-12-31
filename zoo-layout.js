import { speciesImage } from './species-images.js';
import { chromeIcon, climateGroups, escapeText } from './zoo-view.js';

const ungroupedLabel = 'Ohne Gruppe';
const nameLimit = 40;
const allItems = zoo => [...zoo.pens, ...zoo.stands].sort((a, b) => a.id - b.id);
const itemMap = zoo => new Map(allItems(zoo).map(item => [item.id, item]));

function legacyPlacement(zoo, items) {
  if (!items.some(item => item.group) && !zoo.groupOrder?.length) {
    return { groups: [], ungrouped: items.map(item => item.id) };
  }
  // Preserve a zoo's earlier custom group arrangement, including its automatically named areas.
  const named = new Map();
  for (const item of items) {
    const name = item.group || climateGroups[item.climate] || 'Eingangsbereich';
    if (!named.has(name)) named.set(name, []);
    named.get(name).push(item.id);
  }
  const order = [...new Set([...(zoo.groupOrder ?? []), ...named.keys()])].filter(name => named.has(name));
  return { groups: order.map((name, index) => ({ id: 'g' + (index + 1), name, items: named.get(name) })), ungrouped: [] };
}

export function getZooLayout(zoo) {
  const items = itemMap(zoo);
  const saved = zoo.zooPlacement ?? legacyPlacement(zoo, [...items.values()]);
  const seen = new Set();
  const groupIds = new Set();
  const collect = ids => (Array.isArray(ids) ? ids : []).filter(id => {
    if (!items.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const groups = [];
  for (const candidate of Array.isArray(saved.groups) ? saved.groups : []) {
    if (!candidate || !/^g[1-9]\d*$/.test(candidate.id) || groupIds.has(candidate.id) ||
        typeof candidate.name !== 'string' || !candidate.name.trim()) continue;
    groupIds.add(candidate.id);
    groups.push({ id: candidate.id, name: candidate.name, items: collect(candidate.items) });
  }
  const freeItems = new Set([...items.keys()].filter(id => !seen.has(id)));
  const order = Array.isArray(saved.order) ? saved.order :
    [...groups.map(group => group.id), ...(Array.isArray(saved.ungrouped) ? saved.ungrouped : [])];
  const valid = new Set([...groupIds, ...freeItems]);
  const root = [...new Set(order.filter(key => valid.has(key)))];
  const ordered = new Set(root);
  for (const key of valid) if (!ordered.has(key)) root.push(key);
  return { groups, order: root };
}

function zooRootEntries(zoo) {
  const items = itemMap(zoo);
  const { groups, order } = getZooLayout(zoo);
  const byGroup = new Map(groups.map(group => [group.id, group]));
  return order.map(key => {
    const group = byGroup.get(key);
    return group ? { ...group, items: group.items.map(id => items.get(id)) } : items.get(key);
  });
}

export function zooLayoutSections(zoo) {
  const sections = [];
  for (const entry of zooRootEntries(zoo)) {
    if (entry.items) sections.push(entry);
    else {
      if (sections.at(-1)?.id !== '') sections.push({ id: '', name: '', items: [] });
      sections.at(-1).items.push(entry);
    }
  }
  return sections;
}

export function zooLayoutLocation(zoo, item) {
  const group = getZooLayout(zoo).groups.find(group => group.items.includes(item.id));
  return group?.name ?? ungroupedLabel;
}

function handle(key, label) {
  return '<button type="button" class="placement-grip" data-placement-handle="' + key +
    '" aria-label="' + escapeText(label + ' verschieben') +
    '" aria-describedby="placement-help">' + chromeIcon('placement-grip') + '</button>';
}

function itemRow(item, itemLabel) {
  const label = itemLabel(item);
  const image = item.area ? speciesImage(item.kind, 'pose-0') : './assets/ui-placement-' + item.kind + '.webp';
  return '<li class="placement-row" data-placement-row="' + item.id + '">' + handle(item.id, label) +
    '<button type="button" class="placement-row-action" data-placement-assignment="' + item.id +
    '" aria-label="' + escapeText('Gruppe für ' + label) + '">' +
    '<img class="placement-item-art" decoding="async" data-thumbnail="' + image + '" alt="" width="42" height="38" draggable="false">' +
    '<span class="placement-row-label"><strong>' + escapeText(label) +
    '</strong><small>' + (item.area ? 'Gehege' : 'Verkaufsstand') + '</small></span>' + chromeIcon('map-chevron') + '</button></li>';
}

function groupRow(group, itemLabel, expanded) {
  return '<li class="placement-group" data-placement-row="' + group.id + '"><div class="placement-group-head">' +
    handle(group.id, group.name) +
    '<button type="button" class="placement-row-action" data-placement-toggle="' + group.id +
    '" aria-expanded="' + expanded + '" aria-controls="placement-' + group.id + '"><span class="placement-row-label"><strong>' +
    escapeText(group.name) + '</strong><small>' + group.items.length + (group.items.length === 1 ? ' Eintrag' : ' Einträge') +
    '</small></span>' + chromeIcon('map-chevron') + '</button></div>' +
    '<div id="placement-' + group.id + '" class="placement-group-content"' + (expanded ? '' : ' hidden') + '>' +
    '<button type="button" class="secondary" data-placement-edit="' + group.id +
    '" aria-label="' + escapeText('Gruppe bearbeiten: ' + group.name) + '">Bearbeiten</button>' +
    '<ol class="placement-items" data-placement-list="' + group.id + '">' + group.items.map(item => itemRow(item, itemLabel)).join('') +
    '</ol>' + (group.items.length ? '' : '<p class="placement-empty">Diese Gruppe ist leer.</p>') + '</div></li>';
}

export function renderZooLayout(zoo, itemLabel, openGroups) {
  const rows = zooRootEntries(zoo).map(entry => entry.items ?
    groupRow(entry, itemLabel, openGroups.has(entry.id)) : itemRow(entry, itemLabel)).join('');
  return '<div class="zoo-placement enclosure-world" data-zoo-placement>' +
    '<section class="enclosure-plaque"><h1 tabindex="-1">Zoo gestalten</h1>' +
    '<p id="placement-help">Am Griff ziehen oder mit den Pfeiltasten verschieben.</p></section>' +
    '<div class="placement-entrance"><img src="./assets/ui-zoo.webp" alt="" width="36" height="36"><strong>Eingang</strong>' +
    '<small>Fester Startpunkt</small></div>' +
    '<ol class="placement-items" data-placement-list="">' + rows + '</ol>' +
    (rows ? '' : '<p class="placement-empty">Hier erscheinen deine Gehege und Verkaufsstände.</p>') +
    '<dialog class="placement-dialog" aria-labelledby="placement-dialog-title"></dialog></div>';
}

function validName(input, groups, current = '') {
  const name = input.trim().slice(0, nameLimit);
  const key = name.toLocaleLowerCase('de');
  return name && key !== ungroupedLabel.toLocaleLowerCase('de') &&
    !groups.some(group => group.id !== current && group.name.toLocaleLowerCase('de') === key) ? name : '';
}

function nextGroupId(groups) {
  const existing = new Set(groups.map(group => group.id));
  let sequence = 1;
  while (existing.has('g' + sequence)) sequence++;
  return 'g' + sequence;
}

export function bindZooLayout(root, getZoo, openGroups, onChange) {
  const editor = root.querySelector('[data-zoo-placement]');
  if (!editor || editor.dataset.placementBound) return;
  editor.dataset.placementBound = 'true';
  const dialog = editor.querySelector('.placement-dialog');
  let drag = null;
  let dialogTrigger = null;

  async function commit(layout, status, focusSelector, reveal = false) {
    if (editor.inert) return;
    editor.inert = true;
    try {
      if (!await onChange(status, layout)) return;
    } finally {
      editor.inert = false;
    }
    const control = root.querySelector(focusSelector);
    control?.focus({ preventScroll: true });
    if (reveal) control?.scrollIntoView({ block: 'center' });
  }

  function reorder(group, key, offset) {
    const zoo = getZoo();
    const layout = getZooLayout(zoo);
    const entries = group ? layout.groups.find(entry => entry.id === group)?.items : layout.order;
    if (!entries) return;
    const from = entries.indexOf(key.startsWith('g') ? key : Number(key));
    const to = from + offset;
    if (from < 0 || to < 0 || to >= entries.length || from === to) return;
    const [moved] = entries.splice(from, 1);
    entries.splice(to, 0, moved);
    commit(layout, 'Reihenfolge gespeichert.', '[data-placement-handle="' + key + '"]');
  }

  editor.addEventListener('submit', event => {
    const form = event.target;
    const zoo = getZoo();
    const layout = getZooLayout(zoo);
    const data = new FormData(form);
    event.preventDefault();
    if (form.dataset.placementCreate) {
      const id = Number(form.dataset.placementCreate);
      const index = layout.order.indexOf(id);
      if (index < 0) return;
      const name = validName(String(data.get('name') ?? ''), layout.groups);
      if (!name) {
        form.querySelector('.placement-feedback').textContent = 'Wähle einen freien Gruppennamen.';
        return;
      }
      const group = { id: nextGroupId(layout.groups), name, items: [id] };
      layout.groups.push(group);
      layout.order.splice(index, 1, group.id);
      dialog.close();
      commit(layout, 'Gruppe angelegt.', '[data-placement-toggle="' + group.id + '"]');
    } else if (form.dataset.placementRename) {
      const group = layout.groups.find(entry => entry.id === form.dataset.placementRename);
      if (!group) return;
      if (event.submitter?.value === 'dissolve') {
        layout.order.splice(layout.order.indexOf(group.id), 1, ...group.items);
        layout.groups = layout.groups.filter(entry => entry !== group);
        openGroups.delete(group.id);
        dialog.close();
        commit(layout, 'Gruppe aufgelöst.', group.items.length ?
          '[data-placement-assignment="' + group.items[0] + '"]' : 'h1');
        return;
      }
      const name = validName(String(data.get('name') ?? ''), layout.groups, group.id);
      if (!name) {
        form.querySelector('.placement-feedback').textContent = 'Wähle einen freien Gruppennamen.';
        return;
      }
      group.name = name;
      dialog.close();
      commit(layout, 'Gruppenname gespeichert.', '[data-placement-edit="' + group.id + '"]');
    } else if (form.dataset.placementMove) {
      const itemId = Number(form.dataset.placementMove);
      const source = layout.groups.find(group => group.items.includes(itemId));
      const targetId = data.get('group');
      const target = layout.groups.find(group => group.id === targetId);
      const sourceItems = source?.items ?? layout.order;
      if (!sourceItems.includes(itemId) || targetId && !target) return;
      dialog.close();
      if (source === target) return;
      sourceItems.splice(sourceItems.indexOf(itemId), 1);
      if (target) target.items.push(itemId);
      else layout.order.splice(layout.order.indexOf(source.id) + 1, 0, itemId);
      const focus = target ? '[data-placement-toggle="' + target.id + '"]' :
        '[data-placement-assignment="' + itemId + '"]';
      commit(layout, 'Gruppe geändert.', focus, true);
    }
  });

  editor.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-placement-close')) {
      dialog.close();
      return;
    }
    const { placementAssignment, placementEdit, placementCreateOpen, placementChoose, placementToggle } = button.dataset;
    if (placementToggle) {
      const expanded = !openGroups.has(placementToggle);
      if (expanded) openGroups.add(placementToggle);
      else openGroups.delete(placementToggle);
      button.setAttribute('aria-expanded', expanded);
      editor.querySelector('#placement-' + placementToggle).hidden = !expanded;
      return;
    }
    if (!placementAssignment && !placementEdit && !placementCreateOpen && !placementChoose) return;
    const { groups } = getZooLayout(getZoo());
    const close = '<button type="button" class="quiet" data-placement-close>Abbrechen</button>';
    const id = Number(placementAssignment || placementChoose || placementCreateOpen);
    const selected = groups.find(group => group.items.includes(id))?.id ?? '';
    if (placementCreateOpen) {
      dialog.innerHTML = '<h2 id="placement-dialog-title">Neue Gruppe erstellen</h2><form data-placement-create="' + id +
        '"><label>Name<input name="name" maxlength="' + nameLimit + '" required></label>' +
        '<p class="placement-feedback" role="status"></p><div class="placement-dialog-actions">' + close +
        '<button type="submit" class="primary">Erstellen</button></div></form>';
    } else if (placementAssignment && !selected) {
      dialog.innerHTML = '<h2 id="placement-dialog-title">Gruppe</h2><div class="placement-dialog-options">' +
        '<button type="button" class="secondary" data-placement-choose="' + id + '"' +
        (groups.length ? '' : ' disabled') + '>Gruppe zuweisen</button>' +
        '<button type="button" class="primary" data-placement-create-open="' + id + '">Neue Gruppe erstellen</button>' + close + '</div>';
    } else if (placementAssignment || placementChoose) {
      const options = [{ id: '', name: selected ? ungroupedLabel : 'Gruppe auswählen' }, ...groups].map(({ id, name }) =>
        '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + escapeText(name) + '</option>').join('');
      dialog.innerHTML = '<h2 id="placement-dialog-title">' + (selected ? 'Gruppe ändern' : 'Gruppe zuweisen') +
        '</h2><form data-placement-move="' + id + '"><label>Gruppe<select name="group"' + (selected ? '' : ' required') + '>' +
        options + '</select></label><div class="placement-dialog-actions">' + close +
        '<button type="submit" class="primary">Speichern</button></div></form>';
    } else {
      const group = groups.find(entry => entry.id === placementEdit);
      if (!group) return;
      dialog.innerHTML = '<h2 id="placement-dialog-title">Gruppe bearbeiten</h2><form data-placement-rename="' + group.id +
        '"><label>Name<input autofocus name="name" maxlength="' + nameLimit + '" value="' + escapeText(group.name) + '" required></label>' +
        '<p class="placement-feedback" role="status"></p><div class="placement-dialog-actions">' + close +
        '<button type="submit" class="secondary" value="dissolve" formnovalidate>Auflösen</button>' +
        '<button type="submit" class="primary" value="rename">Speichern</button></div></form>';
    }
    if (!dialog.open) {
      dialogTrigger = button;
      dialog.showModal();
    }
    dialog.querySelector('input, select, button')?.focus();
  });

  dialog.addEventListener('close', () => dialogTrigger?.isConnected && dialogTrigger.focus({ preventScroll: true }));

  editor.addEventListener('keydown', event => {
    const grip = event.target.closest('[data-placement-handle]');
    if (!grip || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const group = grip.closest('[data-placement-list]')?.dataset.placementList ?? '';
    reorder(group, grip.dataset.placementHandle, event.key === 'ArrowUp' ? -1 : 1);
  });

  function updateDropTarget() {
    if (!drag || !editor.isConnected) return;
    const { rows, from, y } = drag;
    const candidates = rows.filter((_, index) => index !== from);
    const anchor = candidates.findIndex(row => {
      const rect = row.getBoundingClientRect();
      return y < rect.top + rect.height / 2;
    });
    const to = anchor < 0 ? candidates.length : anchor;
    if (to === drag.to) return;
    drag.marker?.removeAttribute('data-placement-drop');
    drag.to = to;
    drag.marker = to === from ? null : candidates[anchor] ?? candidates.at(-1);
    drag.marker?.setAttribute('data-placement-drop', anchor < 0 ? 'after' : 'before');
  }

  function autoScroll() {
    if (!drag || !editor.isConnected) return;
    const header = document.querySelector('header')?.offsetHeight ?? 0;
    const footer = document.querySelector('nav')?.offsetHeight ?? 0;
    const edge = 66;
    const up = header + edge - drag.y;
    const down = drag.y - (window.innerHeight - footer - edge);
    const amount = up > 0 ? -Math.min(18, up / 4) : down > 0 ? Math.min(18, down / 4) : 0;
    if (amount) {
      const previous = window.scrollY;
      window.scrollBy(0, amount);
      if (window.scrollY !== previous) updateDropTarget();
    }
    drag.frame = requestAnimationFrame(autoScroll);
  }

  editor.addEventListener('pointerdown', event => {
    const grip = event.target.closest('[data-placement-handle]');
    if (!grip || !event.isPrimary || event.button !== 0 || drag) return;
    const row = grip.closest('[data-placement-row]');
    const rows = [...row.parentElement.children];
    if (rows.length < 2) return;
    grip.setPointerCapture(event.pointerId);
    drag = { grip, row, rows, from: rows.indexOf(row), y: event.clientY, startY: event.clientY,
      pointerId: event.pointerId, active: false, to: rows.indexOf(row) };
  });

  editor.addEventListener('pointermove', event => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    drag.y = event.clientY;
    if (!drag.active && Math.abs(drag.y - drag.startY) >= 6) {
      drag.active = true;
      drag.row.classList.add('placement-dragging');
      drag.frame = requestAnimationFrame(autoScroll);
    }
    if (drag.active) updateDropTarget();
  });

  function endDrag(event, apply) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const { active, from, to, row, marker, grip, frame } = drag;
    drag = null;
    cancelAnimationFrame(frame);
    row.classList.remove('placement-dragging');
    marker?.removeAttribute('data-placement-drop');
    if (apply && active) {
      const group = grip.closest('[data-placement-list]')?.dataset.placementList ?? '';
      reorder(group, grip.dataset.placementHandle, to - from);
    }
  }

  editor.addEventListener('pointerup', event => endDrag(event, true));
  editor.addEventListener('pointercancel', event => endDrag(event, false));
  editor.addEventListener('lostpointercapture', event => endDrag(event, false));
}
