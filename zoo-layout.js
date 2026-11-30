import { climateGroups, escapeText } from './zoo-view.js';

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
  const ungrouped = collect(saved.ungrouped);
  for (const id of items.keys()) if (!seen.has(id)) ungrouped.push(id);
  return { groups, ungrouped };
}

export function zooLayoutSections(zoo) {
  const items = itemMap(zoo);
  const { groups, ungrouped } = getZooLayout(zoo);
  return [...groups, { id: '', name: groups.length ? ungroupedLabel : '', items: ungrouped }]
    .map(section => ({ ...section, items: section.items.map(id => items.get(id)) }));
}

export function zooLayoutLocation(zoo, item) {
  const group = getZooLayout(zoo).groups.find(group => group.items.includes(item.id));
  return group?.name ?? ungroupedLabel;
}

function handle(key, label, scope) {
  return '<button type="button" class="placement-grip" data-placement-handle="' + key +
    '" data-placement-scope="' + scope + '" aria-label="' + escapeText(label + ' verschieben') +
    '" aria-describedby="placement-help"><span aria-hidden="true">⠿</span></button>';
}

function itemList(section, itemLabel, hasGroups) {
  const rows = section.items.map(item => {
    const label = itemLabel(item);
    return '<li class="placement-row" data-placement-row="' + item.id + '">' + handle(item.id, label, 'items') +
      '<span><strong>' + escapeText(label) + '</strong><small>' + (item.area ? 'Gehege' : 'Bude') + '</small></span>' +
      (hasGroups ? '<button type="button" class="secondary" data-placement-assignment="' + item.id +
        '" aria-label="' + escapeText('Gruppe ändern für ' + label) + '">Gruppe ändern</button>' : '') + '</li>';
  }).join('');
  return '<ol class="placement-items" data-placement-list="' + section.id + '">' + rows + '</ol>' +
    (rows ? '' : '<p class="placement-empty">' + (section.id ? 'Diese Gruppe ist leer.' : 'Hier ist noch nichts eingeordnet.') + '</p>');
}

export function renderZooLayout(zoo, itemLabel) {
  const sections = zooLayoutSections(zoo);
  const ungrouped = sections.pop();
  const groups = sections.map(section =>
    '<li class="placement-group" data-placement-row="' + section.id + '"><div class="placement-group-head">' +
    handle(section.id, section.name, 'groups') +
    '<h3>' + escapeText(section.name) + ' <small>' + section.items.length + '</small></h3>' +
    '<button type="button" class="secondary" data-placement-edit="' + section.id +
    '" aria-label="' + escapeText('Gruppe bearbeiten: ' + section.name) + '">Bearbeiten</button></div>' +
    itemList(section, itemLabel, true) + '</li>').join('');
  return '<div class="zoo-placement enclosure-world" data-zoo-placement>' +
    '<section class="enclosure-plaque"><h1 tabindex="-1">Zoo-Aufbau</h1>' +
    '<p id="placement-help">Am Griff ziehen oder mit den Pfeiltasten verschieben.</p></section>' +
    '<div class="placement-entrance"><img src="./assets/ui-zoo.webp" alt="" width="36" height="36"><strong>Eingang</strong>' +
    '<small>Fester Startpunkt</small></div>' +
    '<form class="placement-add"><label>Neue Gruppe<input name="name" maxlength="' + nameLimit + '" required></label>' +
    '<button type="submit" class="primary">Anlegen</button><p class="placement-feedback" role="status"></p></form>' +
    '<ol class="placement-groups" data-placement-group-list>' + groups + '</ol>' +
    (sections.length ? '<h2 class="placement-ungrouped-title">Ohne Gruppe</h2>' : '') +
    itemList(ungrouped, itemLabel, Boolean(sections.length)) +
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

export function bindZooLayout(root, getZoo, onChange) {
  const editor = root.querySelector('[data-zoo-placement]');
  if (!editor || editor.dataset.placementBound) return;
  editor.dataset.placementBound = 'true';
  const dialog = editor.querySelector('.placement-dialog');
  let drag = null;
  let dialogTrigger = null;

  function commit(zoo, layout, status, focusSelector, reveal = false) {
    zoo.zooPlacement = layout;
    onChange(status);
    const control = root.querySelector(focusSelector);
    control?.focus({ preventScroll: true });
    if (reveal) control?.scrollIntoView({ block: 'center' });
  }

  function reorder(scope, group, key, offset) {
    const zoo = getZoo();
    const layout = getZooLayout(zoo);
    const entries = scope === 'groups' ? layout.groups :
      group ? layout.groups.find(entry => entry.id === group)?.items : layout.ungrouped;
    if (!entries) return;
    const from = scope === 'groups' ? entries.findIndex(entry => entry.id === key) : entries.indexOf(Number(key));
    const to = from + offset;
    if (from < 0 || to < 0 || to >= entries.length || from === to) return;
    const [moved] = entries.splice(from, 1);
    entries.splice(to, 0, moved);
    commit(zoo, layout, 'Reihenfolge gespeichert.', '[data-placement-handle="' + key + '"]');
  }

  editor.addEventListener('submit', event => {
    const form = event.target;
    const zoo = getZoo();
    const layout = getZooLayout(zoo);
    const data = new FormData(form);
    event.preventDefault();
    if (form.classList.contains('placement-add')) {
      const name = validName(String(data.get('name') ?? ''), layout.groups);
      if (!name) {
        form.querySelector('.placement-feedback').textContent = 'Wähle einen freien Gruppennamen.';
        return;
      }
      layout.groups.push({ id: nextGroupId(layout.groups), name, items: [] });
      commit(zoo, layout, 'Gruppe angelegt.', '.placement-add input');
    } else if (form.dataset.placementRename) {
      const group = layout.groups.find(entry => entry.id === form.dataset.placementRename);
      if (!group) return;
      if (event.submitter?.value === 'dissolve') {
        layout.ungrouped.push(...group.items);
        layout.groups = layout.groups.filter(entry => entry !== group);
        dialog.close();
        commit(zoo, layout, 'Gruppe aufgelöst.', '.placement-add input');
        return;
      }
      const name = validName(String(data.get('name') ?? ''), layout.groups, group.id);
      if (!name) {
        form.querySelector('.placement-feedback').textContent = 'Wähle einen freien Gruppennamen.';
        return;
      }
      group.name = name;
      dialog.close();
      commit(zoo, layout, 'Gruppenname gespeichert.', '[data-placement-edit="' + group.id + '"]');
    } else if (form.dataset.placementMove) {
      const itemId = Number(form.dataset.placementMove);
      const source = layout.groups.find(group => group.items.includes(itemId))?.items ?? layout.ungrouped;
      const groupId = data.get('group');
      const target = groupId ? layout.groups.find(group => group.id === groupId)?.items : layout.ungrouped;
      if (!target || !source.includes(itemId)) return;
      dialog.close();
      if (source === target) return;
      source.splice(source.indexOf(itemId), 1);
      target.push(itemId);
      commit(zoo, layout, 'Gruppe geändert.', '[data-placement-assignment="' + itemId + '"]', true);
    }
  });

  editor.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-placement-close')) {
      dialog.close();
      return;
    }
    if (!button.dataset.placementAssignment && !button.dataset.placementEdit) return;
    const { groups } = getZooLayout(getZoo());
    const close = '<button type="button" class="quiet" data-placement-close>Abbrechen</button>';
    if (button.dataset.placementAssignment) {
      const itemId = Number(button.dataset.placementAssignment);
      const selected = groups.find(group => group.items.includes(itemId))?.id ?? '';
      const options = [{ id: '', name: ungroupedLabel }, ...groups].map(({ id, name }) =>
        '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + escapeText(name) + '</option>').join('');
      dialog.innerHTML = '<h2 id="placement-dialog-title">Gruppe ändern</h2><form data-placement-move="' + itemId +
        '"><label>Gruppe<select autofocus name="group">' + options + '</select></label>' +
        '<div class="placement-dialog-actions">' + close + '<button type="submit" class="primary">Speichern</button></div></form>';
    } else {
      const group = groups.find(entry => entry.id === button.dataset.placementEdit);
      if (!group) return;
      dialog.innerHTML = '<h2 id="placement-dialog-title">Gruppe bearbeiten</h2><form data-placement-rename="' + group.id +
        '"><label>Name<input autofocus name="name" maxlength="' + nameLimit + '" value="' + escapeText(group.name) + '" required></label>' +
        '<p class="placement-feedback" role="status"></p><div class="placement-dialog-actions">' + close +
        '<button type="submit" class="secondary" value="dissolve" formnovalidate>Auflösen</button>' +
        '<button type="submit" class="primary" value="rename">Speichern</button></div></form>';
    }
    dialogTrigger = button;
    dialog.showModal();
  });

  dialog.addEventListener('close', () => dialogTrigger?.isConnected && dialogTrigger.focus({ preventScroll: true }));

  editor.addEventListener('keydown', event => {
    const grip = event.target.closest('[data-placement-handle]');
    if (!grip || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const group = grip.closest('[data-placement-list]')?.dataset.placementList ?? '';
    reorder(grip.dataset.placementScope, group, grip.dataset.placementHandle, event.key === 'ArrowUp' ? -1 : 1);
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
      const { placementScope, placementHandle } = grip.dataset;
      const group = grip.closest('[data-placement-list]')?.dataset.placementList ?? '';
      reorder(placementScope, group, placementHandle, to - from);
    }
  }

  editor.addEventListener('pointerup', event => endDrag(event, true));
  editor.addEventListener('pointercancel', event => endDrag(event, false));
  editor.addEventListener('lostpointercapture', event => endDrag(event, false));
}
