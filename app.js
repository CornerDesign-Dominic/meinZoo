import { DAY, species, facilities, newGame, stats, health, build, buy, release, returnAnimal, clean, facility, tick, lifeStage } from './game.js';

const storageKey = 'meinzoo-save-v1';
const app = document.querySelector('#app');
const nav = document.querySelector('.nav-inner');
const modal = document.querySelector('#modal');
const notice = document.querySelector('#notice');
const format = new Intl.NumberFormat('de-DE');
let zoo;
try {
  zoo = JSON.parse(localStorage.getItem(storageKey));
} catch {
  zoo = null;
}
if (zoo?.version !== 1) zoo = newGame();
let page = 'zoo';
let selectedPen = null;
let toastTimer;

const icons = {
  zoo: '<path d="M3 20h18M5 20v-8l7-7 7 7v8M9 20v-6h6v6"/>',
  shop: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10h18M9 20v-6h6v6"/>',
  wiki: '<path d="M12 6v15m0-15c-2-2-6-3-9-2v14c3-1 7 0 9 3 2-3 6-4 9-3V4c-3-1-7 0-9 2Z"/>',
  log: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8"/>',
  token: '<path d="m12 3 8 5v8l-8 5-8-5V8zM12 9v6m-3-3h6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  guests: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m3 10v-2a6 6 0 0 0-2-4"/>',
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const money = (value, type = 'coin') => '<span class="currency ' + type + '">' + icon(type) + format.format(value) + '</span>';
const img = (kind, variant, extra = '') => '<img ' + extra + ' src="./assets/' + kind + '-' + variant + '.webp" alt="' + species[kind].name + '">';
const titles = { zoo: 'Mein Zoo', shop: 'Bauen & kaufen', wiki: 'Tier-Wiki', log: 'Zoo-Tagebuch' };
const pages = { zoo: 'Zoo', shop: 'Ausbau', wiki: 'Wiki', log: 'Tagebuch' };

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(zoo));
  } catch {
    toast('Der Browser konnte deinen Spielstand nicht speichern.');
  }
}
function toast(message) {
  notice.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.textContent = ''; }, 3600);
}
function rows(entries) {
  return entries.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('');
}
function cooldown(pen) {
  if (pen.due === null) return 'Für Nachwuchs brauchst du eine passende Gruppe und ein gepflegtes Gehege.';
  const seconds = Math.max(0, Math.ceil((pen.due - zoo.time) / 1000));
  const time = seconds < 60 ? seconds + ' Sek.' : seconds < 3600 ? Math.ceil(seconds / 60) + ' Min.' : Math.ceil(seconds / 3600) + ' Std.';
  return 'Nachwuchs erwartet in ' + time;
}

function zooPage() {
  const data = stats(zoo);
  const empty = !zoo.pens.length;
  return '<section class="hero"><div class="hero-copy"><div class="day">ZOO-TAG ' + (1 + Math.floor(zoo.time / DAY)) + '</div><h1>Mein Zoo</h1><p>' + (empty ? 'Ein Platz für wilde Tiere.' : 'Deine Tiere, deine Gehege.') + '</p>' +
    (empty ? '<button class="primary" data-page="shop">Erstes Gehege bauen</button>' : '') + '</div></section>' +
    '<div class="metrics"><div>' + icon('star') + '<strong>' + data.reputation + '</strong><span>Ansehen</span></div><div>' + icon('guests') + '<strong>' + data.guests + '</strong><span>Gäste</span></div><div>' + icon('coin') + '<strong>' + format.format(data.net) + '</strong><span>Saldo / Std.</span></div></div>' +
    '<div class="heading"><h2>Gehege</h2><button class="quiet" data-page="shop">+ Bauen</button></div>' +
    (empty ? '<div class="empty">Dein Zoo fängt klein an. Ein Waldgehege und zwei Rotfüchse passen ins Startbudget.</div>' :
      '<div class="grid">' + zoo.pens.map(pen => {
        const info = species[pen.kind];
        const count = zoo.animals.filter(animal => animal.pen === pen.id).length;
        return '<button class="card enclosure" data-pen="' + pen.id + '">' + img(pen.kind, 'game') +
          '<div class="card-body"><div class="card-title"><strong>' + info.habitat + '</strong><span>' + count + ' / ' + info.capacity + '</span></div><small>' + (count ? 'Tierwohl ' + health(zoo, pen) + ' %' : 'Bereit für Tiere') + '</small></div></button>';
      }).join('') + '</div>');
}

function shopPage() {
  return '<div class="heading"><h2>Gehege</h2></div><div class="grid">' + Object.entries(species).map(([kind, info]) =>
    '<article class="card">' + img(kind, 'game') + '<div class="card-body"><h3>' + info.habitat + '</h3><p>' + info.name + ' · bis zu ' + info.capacity + ' Tiere</p><button class="primary wide" data-build="' + kind + '" ' + (zoo.cash < info.habitatCost ? 'disabled' : '') + '>Bauen ' + money(info.habitatCost) + '</button></div></article>'
  ).join('') + '</div><div class="heading"><h2>Betrieb</h2></div><div class="grid">' + Object.entries(facilities).map(([key, info]) =>
    '<article class="card card-body"><h3>' + info.name + '</h3><p>' + info.description + '</p><button class="secondary wide" data-facility="' + key + '" ' + (zoo[key] || zoo.cash < info.cost ? 'disabled' : '') + '>' + (zoo[key] ? 'Aktiv' : 'Kaufen ' + money(info.cost)) + '</button></article>'
  ).join('') + '</div>';
}

function wikiPage() {
  return '<div class="grid">' + Object.entries(species).map(([kind, info]) =>
    '<article class="card">' + img(kind, 'wiki') + '<div class="card-body"><h2>' + info.name + '</h2><div class="latin">' + info.latin + '</div><p>' + info.fact + '</p><dl>' +
    rows([['Lebensraum', info.region], ['Nahrung', info.food], ['Gehege im Spiel', info.habitat], ['Gruppe im Spiel', info.group + '–' + info.capacity + ' Tiere'], ['Lebensdauer im Spiel', info.lifespan.join('–') + ' aktive bzw. angerechnete Tage'], ['Tierkauf', money(info.price, 'token')], ['Ansehen je Tier', info.appeal], ['Auswilderung', money(info.release, 'token')]]) + '</dl></div></article>'
  ).join('') + '</div>';
}

function diaryPage() {
  return zoo.log.length ? '<ul class="diary card">' + zoo.log.map(entry => '<li><span>Tag ' + (1 + Math.floor(entry.time / DAY)) + '</span><strong>' + entry.message + '</strong></li>').join('') + '</ul>' : '<div class="empty">Hier landen Einzüge, Geburten und andere Ereignisse deines Zoos.</div>';
}

function updateBalances() {
  document.querySelector('#balances').innerHTML = '<span aria-label="' + zoo.cash + ' Zoogeld" title="Zoogeld">' + money(zoo.cash) + '</span><span aria-label="' + zoo.tokens + ' Tiermarken" title="Tiermarken">' + money(zoo.tokens, 'token') + '</span>';
}

function render() {
  updateBalances();
  nav.innerHTML = Object.entries(pages).map(([key, label]) => '<button data-page="' + key + '" ' + (page === key ? 'aria-current="page"' : '') + '>' + icon(key) + '<span>' + label + '</span></button>').join('');
  const content = { zoo: zooPage, shop: shopPage, wiki: wikiPage, log: diaryPage };
  app.innerHTML = (page === 'zoo' ? '' : '<h1 class="page-title">' + titles[page] + '</h1>') + content[page]();
}

function penDialog(id) {
  const pen = zoo.pens.find(item => item.id === id);
  if (!pen) return;
  selectedPen = id;
  const info = species[pen.kind];
  const residents = zoo.animals.filter(animal => animal.pen === id);
  const canBuy = zoo.tokens >= info.price && residents.length < info.capacity;
  modal.innerHTML = '<div class="dialog-head"><div><h2>' + info.habitat + '</h2><small>' + residents.length + ' / ' + info.capacity + ' Tiere · Tierwohl ' + health(zoo, pen) + ' %</small></div><button class="close" data-close aria-label="Schließen">×</button></div>' +
    '<p class="care" id="birth-status">' + cooldown(pen) + '</p>' +
    (pen.clean ? '' : '<button class="secondary wide" data-clean="' + id + '" ' + (zoo.cash < 20 ? 'disabled' : '') + '>Gehege reinigen ' + money(20) + '</button>') +
    '<div class="animal-list">' + residents.map(animal => {
      const stage = lifeStage(zoo, animal);
      const age = (zoo.time - animal.born) / DAY;
      return '<article class="animal">' + img(animal.kind, 'wiki') + '<div><h3>' + animal.name + '</h3><small>' + (animal.sex === 'w' ? 'Weiblich' : 'Männlich') + ' · ' + stage + ' · ' + age.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Zoo-Jahre</small>' +
        (animal.bred ? '<button class="quiet" data-release="' + animal.id + '" ' + (stage === 'Jungtier' || health(zoo, pen) < 80 ? 'disabled' : '') + '>Auswildern ' + money(info.release, 'token') + '</button>' : '<button class="quiet" data-return="' + animal.id + '">Zurückgeben</button>') + '</div></article>';
    }).join('') + '</div><h3>Tiere einsetzen</h3><p>Erwachsene ' + info.name + ' · je ' + money(info.price, 'token') + '</p><div class="buy-buttons"><button class="primary" data-buy="w" ' + (canBuy ? '' : 'disabled') + '>Weibchen kaufen</button><button class="primary" data-buy="m" ' + (canBuy ? '' : 'disabled') + '>Männchen kaufen</button></div>' +
    (canBuy ? '' : '<small>' + (residents.length >= info.capacity ? 'Das Gehege ist voll.' : 'Du brauchst mehr Tiermarken.') + '</small>');
  if (!modal.open) modal.showModal();
}

modal.addEventListener('close', () => { if (!modal.open) selectedPen = null; });
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  tick(zoo);
  if (data.page) {
    page = data.page;
    window.scrollTo(0, 0);
  } else if (data.pen) {
    penDialog(Number(data.pen));
    save();
    return;
  } else if (data.close !== undefined) {
    modal.close();
    return;
  } else if (data.build && build(zoo, data.build)) {
    page = 'zoo';
    penDialog(zoo.pens.at(-1).id);
    toast('Gehege eröffnet.');
  } else if (data.buy && buy(zoo, selectedPen, data.buy)) {
    toast('Ein neues Tier ist eingezogen.');
  } else if (data.release) {
    const animal = zoo.animals.find(item => item.id === Number(data.release));
    if (animal && window.confirm(animal.name + ' dauerhaft auswildern?') && release(zoo, animal.id)) toast('Tier ausgewildert.');
  } else if (data.return) {
    const animal = zoo.animals.find(item => item.id === Number(data.return));
    if (animal && window.confirm(animal.name + ' an die Tiervermittlung zurückgeben? Du bekommst den Kaufpreis in Tiermarken zurück.') && returnAnimal(zoo, animal.id)) toast('Tier zurückgegeben.');
  } else if (data.clean && clean(zoo, Number(data.clean))) {
    toast('Gehege gereinigt.');
  } else if (data.facility && facility(zoo, data.facility)) {
    toast('Ausbau abgeschlossen.');
  }
  save();
  render();
  if (modal.open && selectedPen !== null) penDialog(selectedPen);
});

function refresh() {
  const before = JSON.stringify([zoo.cash, zoo.log[0], zoo.pens.map(pen => pen.clean), zoo.animals.map(animal => lifeStage(zoo, animal))]);
  tick(zoo);
  save();
  const after = JSON.stringify([zoo.cash, zoo.log[0], zoo.pens.map(pen => pen.clean), zoo.animals.map(animal => lifeStage(zoo, animal))]);
  if (before !== after) {
    render();
    if (modal.open && selectedPen !== null) penDialog(selectedPen);
    if (zoo.log[0]?.time === zoo.time) toast(zoo.log[0].message);
  } else {
    updateBalances();
    const status = document.querySelector('#birth-status');
    if (status && modal.open) status.textContent = cooldown(zoo.pens.find(pen => pen.id === selectedPen));
  }
}

tick(zoo);
save();
render();
setInterval(() => { if (!document.hidden) refresh(); }, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
window.addEventListener('storage', event => {
  if (event.key !== storageKey || !event.newValue) return;
  const incoming = JSON.parse(event.newValue);
  if (incoming?.version !== 1) return;
  const changed = incoming.nextId !== zoo.nextId || incoming.cash !== zoo.cash ||
    incoming.tokens !== zoo.tokens || incoming.log[0]?.message !== zoo.log[0]?.message ||
    incoming.pens.some((pen, index) => pen.clean !== zoo.pens[index]?.clean);
  zoo = incoming;
  if (!changed) return;
  render();
  if (modal.open && selectedPen !== null) penDialog(selectedPen);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
