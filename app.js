import { buttonCommand } from './cloud-client.js';
import { previewCloud } from './game.js';
import { mountAccountPage } from './account-page.js';
import { attachVisitors, syncVisitors } from './visitors.js';
import { attachHabitatResidents } from './habitat-motion.js';
import { pixelScene, pixelPortrait, pixelWalkway, standScene, standDesigns, activeStandDesign, entranceScene, entranceDesigns, activeEntranceDesign } from './pixel-zoo.js';
import { animalBadge, chromeIcon, escapeText, lifePhaseIcons, sexIcon, sexes } from './zoo-view.js';
import { bindZooLayout, getZooLayout, renderZooLayout, zooLayoutSections } from './zoo-layout.js';
import { bindZooDirectory, renderZooMap, renderZooManagement } from './zoo-directory.js';
import { wildlife } from './wildlife.js';
import { tutorialSteps, tutorialStep, taskGroups, ensureTaskBook, syncTutorialProgress, currentTutorialStep,
  activateTutorial, skipTutorial, acknowledgeTutorialStep } from './tutorial.js';
import { DAY, HOUR, MONTH, economyRules, species, concessions, climates, fences,
  loadGame, stats, visitorCounts, demolish, buy, assign, canAssign, moveToHolding, isInHolding, nurseryCapacity, nurseryPrices, expandNursery, researchProjects, releaseCost, releaseTokens, nurserySlots, releaseDefaults, configureRelease, reserveOf, pendingReleases, retryRelease, cancelRelease, canRaise, moveToNursery, release, returnAnimal, releaseReward,
  tick, advance, resumeZoo, buildStand, upgradeStand, offer, credit, sum, cashBalance, lifeStage, residents, penName, adultCount, atAdultLimit, adultGroupLabel, enclosurePlans, buildEnclosure, enclosureInfo, enclosureUpgradePrice, upgradeEnclosure, canBuildEnclosure, hasEnclosure,
  geneQuality, animalAppeal, charismaBonus, sizeBonus, growth, breedingBookPage, visibleAlbinoChance, traitStatus, analyzeAnimal, pregnancyRate, breedingPartners, breedingUpgrade, breedingResearch,
  researchStationCost, unlockResearch, startBreedingResearch, setBreedingAutomation,
  collectReturnReport,
  dailyPurchaseLimit, nextPurchaseReset, remainingPurchases,
  adulthoodTime, seniorAge, genetics, animalGenes, geneLabels, animalBodyLength } from './game.js';

import { startAccount } from './firebase-auth.js';
const app = document.querySelector('#app');
const nav = document.querySelector('.nav-inner');
const modal = document.querySelector('#modal');
const notice = document.querySelector('#notice');
const format = new Intl.NumberFormat('de-DE');
const {store,initialSave,cloud} = await startAccount(app);
let zoo = cloud ? cloud.zoo : loadGame(initialSave);
let lastPreview=performance.now(),lastConfirmed=lastPreview,cloudBusy=false;
async function submitCloud(action,args={}){
  if(cloudBusy)return false;
  cloudBusy=true;
  const waiting=setTimeout(()=>{if(cloudBusy===true)toast('Dein Zoo wird synchronisiert …')},900);
  try{
    const reply=await cloud.command(zoo,action,args);
    zoo=reply.zoo;
    lastConfirmed=lastPreview=performance.now();
    if(!reply.accepted){
      renderPage();
      updateView();
      toast('Die Aktion ist nicht mehr möglich. Dein Zoo wurde aktualisiert.');
      return false;
    }
    return reply;
  }catch(error){
    if(modal.open)modal.close();
    app.innerHTML='<section class="office-home"><h1 class="page-title">Cloud-Speicherung</h1><p role="alert"></p><button class="primary wide">Zoo neu laden</button></section>';
    app.querySelector('p').textContent=error.code==='functions/aborted'?
      'Der Zoo wurde auf einem anderen Gerät geändert. Lade den aktuellen Stand.':
      'Die Aktion konnte nicht bestätigt werden. Lade den Zoo neu, bevor du weiterspielst.';
    app.querySelector('button').onclick=()=>location.reload();
    cloudBusy='blocked';
    return false;
  }finally{clearTimeout(waiting);if(cloudBusy===true)cloudBusy=false;}
}
// Existing zoos are never interrupted by the onboarding. Their completed
// actions are still recognized if they choose to resume it from the book.
ensureTaskBook(zoo, !initialSave);
const penSections = { verwaltung: 'Gehege verwalten', tiere: 'Tiertafel', forschung: 'Forschung', automatik: 'Automatik' };
const penRoute = () => window.location.hash.match(/^#gehege-(\d+)(?:\/(verwaltung|tiere|forschung|automatik))?$/);
const penFromHash = () => Number(penRoute()?.[1]) || null;
const penSection = () => penRoute()?.[2] ?? '';
const animalFromHash = () => Number(window.location.hash.match(/^#tier-(\d+)$/)?.[1]) || null;
const holdingRoute = '#buero/uebergangslager';
const holdingSpeciesRoute = kind => holdingRoute + '/' + kind;
const holdingRouteMatch = () => window.location.hash.match(/^#buero\/uebergangslager(?:\/([a-z]+))?$/);
const holdingKind = () => {
  const kind = holdingRouteMatch()?.[1];
  return Object.hasOwn(species, kind) ? kind : null;
};
const nurseryRoute = '#buero/aufzuchtstation';
const gastronomyBuildRoute = '#buero/gastronomie-bauen';
const faqRoute = '#buero/faq';
const accountRoute = '#buero/konto';
const diaryRoute = '#buero/tagebuch';
const marketRoute = '#buero/tierkauf';
const marketRouteMatch = () => window.location.hash.match(/^#buero\/tierkauf(?:\/(\d+))?$/);
const managementRoute = '#buero/verwaltung';
const managementPages = {
  gehege: { view: 'pens', title: 'Gehege', motif: 'verwaltung', officeMotif: 'office-pens', description: 'Ansehen und freie Plätze prüfen.' },
  tiere: { view: 'animals', title: 'Tiere', motif: 'tiere', officeMotif: 'office-animals', description: 'Tiere finden und ihren Aufenthaltsort prüfen.' },
  gastronomie: { view: 'stands', title: 'Stände', motif: 'shop-design', officeMotif: 'office-stands', description: 'Essensstände, Getränkestände und Souvenirshops verwalten.' },
};
const managementPage = () => {
  const hash = window.location.hash;
  if (hash === managementRoute) return managementPages.gehege;
  const slug = hash.match(/^#buero\/verwaltung\/([a-z]+)$/)?.[1];
  return Object.hasOwn(managementPages, slug) ? managementPages[slug] : null;
};
const officeSection = () => marketRouteMatch() ? 'tierkauf' :
  holdingRouteMatch() ? 'uebergangslager' :
  managementPage() ? 'verwaltung' :
    window.location.hash.match(/^#buero\/(aufbau|forschung|aufzuchtstation|gastronomie-bauen|faq|finanzen|tagebuch|konto)$/)?.[1];
const standFromHash = () => Number(window.location.hash.match(/^#stand-(\d+)$/)?.[1]) || null;
let activeStandId = standFromHash();
let activePenId = penFromHash();
let activeAnimalId = animalFromHash();
const openPlacementGroups = new Set();
const holdingSelection = new Set();
const holdingPreferences = { filter: 'all', sort: 'default' };
const wikiState = { query: '', kind: null, tab: 'care' };
let marketSearch = null;
let view = null;
let toastTimer;
let dialogTrigger;
let zooScroll = 0;

const icons = {
  zoo: '<path d="M3 20h18M5 20v-8l7-7 7 7v8M9 20v-6h6v6"/>',
  office: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3m-12 5h18m-9 0v3"/>',
  wiki: '<path d="M12 6v15m0-15c-2-2-6-3-9-2v14c3-1 7 0 9 3 2-3 6-4 9-3V4c-3-1-7 0-9 2Z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8"/>',
  token: '<path d="m12 3 8 5v8l-8 5-8-5V8zM12 9v6m-3-3h6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
  guests: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-16a3 3 0 0 1 0 6m3 10v-2a6 6 0 0 0-2-4"/>',
  tools: '<path d="m14 6 4 4m-7-2 5-5 5 5-5 5m-3-3-8 9a2 2 0 0 1-3-3l8-8"/>',
  lab: '<path d="M9 3h6m-5 0v7l-5 8c-.7 1 .1 3 1.5 3h11c1.4 0 2.2-2 1.5-3l-5-8V3M8 14h8m-5 3h.01m3 1h.01"/>',
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
const money = (value, type = 'coin', illustrated = false) => '<span class="currency ' + type + '">' +
  (illustrated ? chromeIcon(type) : icon(type)) + (typeof value === 'number' ? format.format(value) : value) + '</span>';
const img = (kind, variant, decorative = false) => '<img src="./assets/' + kind + '-' + variant + '.webp" alt="' + (decorative ? '' : species[kind].name) + '">';
const pages = { zoo: 'Zoo', map: 'Karte', wiki: 'Wiki', office: 'Büro' };
let page = pageFromHistory();
const breedingStatusLabels = {
  ready: 'Zuchtbereit',
  pregnant: 'Trächtig · Geburt in',
  recovering: 'Erholung · wieder zuchtbereit in',
};
const decimalAge = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const realDuration = ms => {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return [hours && hours + ' Std.', minutes % 60 && minutes % 60 + ' Min.'].filter(Boolean).join(' ');
};
const holding = () => zoo.animals.filter(isInHolding);
const nurseryAnimals = () => zoo.animals.filter(animal => animal.nursery);
const penById = id => zoo.pens.find(pen => pen.id === id);
const animalById = id => zoo.animals.find(animal => animal.id === id);

function save() {
  syncTutorialProgress(zoo);
  if(cloud)return;
  try {
    store.save(zoo);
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

function woodPanel(title, content, { heading = 'h2', detail = '', bodyClass = '' } = {}) {
  return '<section class="wood-panel"><div class="wood-panel-heading"><' + heading + '>' + title + '</' + heading + '>' +
    detail + '</div><div class="wood-panel-body' + (bodyClass ? ' ' + bodyClass : '') + '">' + content + '</div></section>';
}

function visitorsView() {
  const { entered, present, tickets } = visitorCounts(zoo);
  const { ticketPrice, guests } = stats(zoo);
  const last = zoo.gate.lastMonth;
  return '<dl>' + rows([
    ['Jetzt im Zoo', format.format(present)],
    ['Eintritte diesen Monat', format.format(entered)],
    ['Bisher eingenommen', money(tickets, 'coin', true)],
    ['Aktueller Eintritt', money(ticketPrice, 'coin', true)],
    ['Prognose je vollem Monat', format.format(guests)],
    ...(last ? [['Eintritte im Vormonat', format.format(last.entered)]] : []),
  ]) + '</dl><p>Jeder Gast zählt einzeln. Das Ansehen der ausgestellten Tiere bestimmt die Nachfrage. Ab dem zweiten belegten Gehege steigt der Eintritt um je ' + economyRules.extraTicket.toLocaleString('de-DE') + ' Zoogeld.</p>';
}

function updateHeader() {
  const { reputation } = stats(zoo);
  const { entered } = visitorCounts(zoo);
  if (view?.key === 'visitors') {
    const panel = modal.querySelector('.wood-dialog-panel');
    if (panel) panel.innerHTML = visitorsView();
  }
  const calendar = Math.floor(zoo.time / MONTH);
  const indicator = (label, value, motif) => '<div class="hud-row" title="' + label + '">' +
    '<span class="sr-only">' + label + ' </span>' + money(value, motif, true) + '</div>';
  const balances = document.querySelector('#balances');
  const content = '<div class="hud-values">' +
    indicator('Zoogeld', zoo.cash, 'coin') + indicator('Tiermünzen', zoo.tokens, 'token') +
    '</div><div class="hud-values">' +
    indicator('Zoo-Ansehen', recordNumber.format(reputation), 'star') + '<button type="button" class="hud-row guest-count" aria-haspopup="dialog" data-open="visitors" aria-label="Besucher diesen Monat: ' + entered + '">' +
      money(entered, 'guests', true) + '<span aria-hidden="true">›</span></button>' +
    '</div><div class="hud-date">' + chromeIcon('calendar') + '<div class="hud-date-values">' +
    '<div>Jahr ' + format.format(Math.floor(calendar / 12) + 1) + '</div>' +
    '<div>Monat ' + (calendar % 12 + 1) + '</div>' +
    '<div class="hud-month-timer" role="timer" aria-label="Restzeit bis zum nächsten Zoo-Monat" ' +
    'title="Restzeit bis zum nächsten Zoo-Monat"></div></div></div>';
  if (balances.dataset.content !== content) {
    const focused = document.activeElement?.classList.contains('guest-count');
    balances.innerHTML = content;
    if (focused) balances.querySelector('.guest-count').focus({preventScroll:true});
    balances.dataset.content = content;
  }
  const elapsed = zoo.time - calendar * MONTH;
  const remainingMinutes = Math.ceil((MONTH - elapsed) / 60000);
  const countdown = [Math.floor(remainingMinutes / 60), remainingMinutes % 60]
    .map(part => String(part).padStart(2, '0')).join(':');
  const timer = balances.querySelector('.hud-month-timer');
  if (timer.textContent !== countdown) timer.textContent = countdown;
}

function zooItemName(item) {
  return item.area ? penName(zoo, item) : offer(item.kind,item.level).name;
}

function zooPage() {
  const entries = zooLayoutSections(zoo).flatMap(group => group.items).map(item => ({
    item,
    kind: item.area ? enclosureInfo(zoo, item).kind : 'stand',
    name: zooItemName(item),
    residents: item.area ? residents(zoo, item.id) : [],
  }));
  return '<div class="pixel-zoo">' + pixelWalkway(zoo, entries) +
    (!zoo.pens.length ? '<button class="primary pixel-first-build" data-open="build">+ Gehege</button>' : '') +
    '<button type="button" class="pixel-entrance-button" data-zoo-jump="entrance" aria-label="Zum Zoo-Eingang springen" title="Zum Zoo-Eingang springen">' +
    chromeIcon('jump-start') + '</button>' +
    '<button type="button" class="pixel-task-button" data-open="task-book" aria-label="Aufgabenbuch öffnen" title="Aufgabenbuch">' +
    chromeIcon('task-book') + '</button>' +
    '<button type="button" class="pixel-map-button" data-page="map" aria-label="Karte öffnen">' +
    chromeIcon('shop-area') + '</button>' +
    '</div>';
}

function standById(id) {
  return zoo.stands.find(stand => stand.id === id);
}

function standPage(stand) {
  const stage=offer(stand.kind,stand.level);
  const sold=stand.sold??0;
  const design = standDesigns[stand.kind][activeStandDesign(stand)];
  const info = concessions[stand.kind];
  return '<article class="detail-page enclosure-world shop-detail">' +
    '<div class="shop-scene">' + standScene(stand) +
    '<button type="button" class="shop-design-button" data-open="stand-design" data-id="' + stand.id +
    '" aria-label="Design ändern">' + chromeIcon('shop-design') + '</button></div>' +
    '<div class="enclosure-fence-controls"><section class="enclosure-plaque shop-sign">' +
    '<h1 tabindex="-1">'+stage.name+'</h1><p>'+escapeText(design.label)+' · Stufe '+stand.level+'/5</p></section>'+
    '<section class="detail-panel card shop-ledger"><h2>Dieser Zoo-Monat</h2><dl>'+
    rows([['Verkäufe',sold],['Abbrüche',stand.lost??0],['In Bedienung & Warteschlange',stand.queue?.length??0],
      ['Kapazität / Monat',stage.capacity],['Umsatz',gold(sold*info.price)],['Wareneinsatz',gold(sold*info.goods)],
      ['Personal / Monat',gold(stage.staff)],['Bedienzeit',Math.ceil(stage.service/1000)+' s']])+
    '</dl>'+standAction(stand.kind,stand,stats(zoo).reputation)+'</section></div></article>';
}

function standDesignView(stand) {
  const current = activeStandDesign(stand);
  return '<div class="stand-design-grid">' + Object.entries(standDesigns[stand.kind]).map(([design, { label, menu }]) => {
    const active = current === design;
    return '<button class="secondary stand-design-choice" aria-pressed="' + active + '" data-action="stand-design" data-id="' + stand.id + '" data-design="' + design + '">' +
      standScene({ ...stand, design }) + '<strong>' + escapeText(label) + '</strong><small>' + escapeText(menu) + '</small>' +
      '<small>' + (active ? 'Aktiv' : 'Auswählen') + '</small></button>';
  }).join('') + '</div>';
}
function entranceDesignView() {
  const current = activeEntranceDesign(zoo.entranceDesign);
  return '<div class="stand-design-grid">' + Object.entries(entranceDesigns).map(([design, { label }]) => {
    const active = design === current;
    return '<button class="secondary stand-design-choice" aria-pressed="' + active + '" data-action="entrance-design" data-design="' + design + '">' +
      entranceScene(design) + '<strong>' + label + '</strong><small>' + (active ? 'Aktiv' : 'Auswählen') + '</small></button>';
  }).join('') + '</div>';
}

function officePage() {
  const waiting = holding().length;
  const sections = [
    ['Verwaltung', Object.entries(managementPages).map(([slug, { title, officeMotif, description }]) =>
      ['zoo-management-' + slug, officeMotif, title, description])],
    ['Tiere', [
      ['market', 'animal-market', 'Tiere kaufen', 'Mit Tiermünzen kaufen. Neue Tiere kommen zuerst ins Lager.'],
      ['nursery', 'office-nursery', 'Aufzuchtstation', zoo.nurseryPlaces ? nurseryAnimals().length + ' von ' + zoo.nurseryPlaces + ' Plätzen belegt.' : 'Station mit erstem Platz bauen.'],
      ['holding', 'animal-holding', 'Übergangslager', waiting === 1 ? '1 Tier wartet auf ein Gehege.' :
        waiting ? format.format(waiting) + ' Tiere warten auf ein Gehege.' : 'Hier siehst du Tiere ohne Gehege.'],
      ['research-station', 'forschung', 'Forschungsstation', 'Gene analysieren und Zuchtchancen verbessern.'],
    ]],
    ['Bauarbeiten', [
      ['build', 'build-enclosure', 'Gehege bauen', 'Ein Tier aus dem Übergangslager auswählen.'],
      ['zoo-layout', 'zoo-layout', 'Zoo-Aufbau', 'Gehegereihenfolge festlegen'],
      ['zoo-gastronomy-build', 'office-stand-build', 'Gastronomie bauen', 'Essensstände, Getränkestände und Souvenirshops bauen.'],
    ]],
    ['Betrieb', [
      ['finances', 'office-finances', 'Finanzen', 'Monatsbilanz, Einnahmen und laufende Kosten ansehen.'],
      ['diary', 'diary', 'Zoo-Tagebuch', 'Geburten, Todesfälle und automatische Auswilderungen.'],
    ]],
    ['Wissen und Einstellungen', [
      ['account', 'office-animals', 'Spielerkonto', 'Gastzoo verknüpfen oder anmelden.'],
      ['faq', 'office-faq', 'FAQ', 'Häufige Fragen zu Zucht, Aufzucht und deinem Zoo.'],
      ['settings', 'settings', 'Einstellungen', 'Nach Updates suchen und Spielzeit vorspulen.'],
    ]],
  ];
  return '<div class="shop-scene">' + entranceScene(zoo.entranceDesign) +
    '<button type="button" class="shop-design-button" data-open="entrance-design" aria-label="Kassendesign ändern">' +
    chromeIcon('shop-design') + '</button></div>' +
    '<div class="office-home office-overview"><h1 class="page-title" tabindex="-1">Büro</h1><div class="office-sections">' +
    sections.map(([heading, actions]) =>
      '<section class="office-section"><h2>' + heading + '</h2><div class="office-actions">' +
      actions.map(([key, symbol, label, description]) =>
        '<button class="office-action" data-open="' + key + '"><span class="office-icon">' +
        chromeIcon(symbol) +
        '</span><span><strong>' + label + '</strong><small>' + description +
        '</small></span><span class="office-chevron" aria-hidden="true">›</span></button>'
      ).join('') + '</div></section>'
    ).join('') + '</div></div>';
}

const wikiSpecies = Object.entries(species).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'de'));
const wikiTabs = {
  care: { label: 'Zoo', icon: 'zoo', render: wikiCare },
  origin: { label: 'Wildnis', icon: 'shop-area', render: wikiOrigin },
};
const wikiTabKeys = Object.keys(wikiTabs);
const normalizeName = text => text.toLocaleLowerCase('de').normalize('NFD').replace(/\p{Diacritic}/gu, '');

function wikiResults() {
  const query = normalizeName(wikiState.query.trim());
  const matches = wikiSpecies.filter(([, info]) =>
    [info.name, info.latin].some(name => normalizeName(name).includes(query)));
  const entries = matches.map(([kind, info]) =>
    '<button type="button" class="wiki-entry" data-wiki-kind="' + kind + '">' +
    '<img class="wiki-species-art" src="./assets/pixel-' + kind + '-pose-0.webp" alt="" width="66" height="48">' +
    '<span><strong>' + info.name + '</strong><small>' + climates[info.climate].label +
    ' · bis zu ' + enclosurePlans[kind].max + ' Plätze</small></span>' + chromeIcon('map-chevron') + '</button>'
  ).join('');
  return entries || '<p class="empty" role="status">Keine passende Tierart gefunden.</p>';
}

function wikiBadge(iconName, text) {
  return '<span class="wiki-badge">' + chromeIcon(iconName) + '<span>' + escapeText(text) + '</span></span>';
}

function wikiGameDuration(ms) {
  const monthsPerYear = DAY / MONTH;
  const totalMonths = Math.round(ms / MONTH);
  const years = Math.floor(totalMonths / monthsPerYear);
  const months = totalMonths % monthsPerYear;
  const parts = [];
  if (years) parts.push(years + (years === 1 ? ' Jahr' : ' Jahre'));
  if (months || !years) parts.push(months + (months === 1 ? ' Monat' : ' Monate'));
  return parts.join(' ');
}

function wikiAgeChart(kind) {
  const info = species[kind];
  const { senior: [firstSenior, lastSenior], mortality: maxLifespan } = genetics[kind];
  const [firstAdult, lastAdult] = Object.values(info.adult).sort((a, b) => a - b);
  const phases = [
    ['Jungtier', 0, lastAdult],
    ['Erwachsen', firstAdult, lastSenior],
    ['Senior', firstSenior, maxLifespan],
  ];
  return '<dl class="wiki-age-chart">' + rows(phases.map(([label, start, end]) =>
    [label, '<span class="wiki-age-track" aria-hidden="true"><span class="wiki-age-bar wiki-age-' +
      lifePhaseIcons[label] + '" style="--age-start:' + start / maxLifespan * 100 +
      '%;--age-width:' + (end - start) / maxLifespan * 100 + '%"></span></span>' +
      '<span>' + decimalAge.format(start) + '–' + decimalAge.format(end) + (label === 'Senior' ? '+' : '') + '</span>'])) + '</dl>' +
    '<p>Senior ab ' + firstSenior + (firstSenior === lastSenior ? '' : '–' + lastSenior) + ' Jahren. Ab ' + maxLifespan + ' Jahren steigt das Sterberisiko. Es gibt kein festes Höchstalter.</p>';
}

function growthPanel(kind) {
  const {means, tail} = growth[kind];
  const records = breedingBookPage(zoo,kind);
  const longest = Math.max(records.normal.length, records.albino.length);
  return woodPanel('Größe und Ansehen', '<dl>' + rows([
    ['Basisansehen', species[kind].appeal],
    ['Neutrale Länge', formatBodyLength((means[0]+means[1])/2)],
    ['Seltene Größen ab', formatBodyLength(tail)],
    ['Dein Längenrekord', longest ? formatBodyLength(longest) : 'Noch keiner'],
  ]) + '</dl><p>Die Endgröße steht erst beim Erwachsenwerden fest. Größere Tiere sind möglich. Der Größenbonus endet bei +15 %.</p>');
}

function wikiCare(kind) {
  const info = species[kind];
  const plan = enclosurePlans[kind];
  const { attempts, gestation, birthInterval, litter } = info.reproduction;
  const range = ([min, max]) => min === max ? String(min) : min + '–' + max;
  const group = [['m', 'Männchen'], ['w', 'Weibchen']].map(([sex, label]) =>
    '<span>' + info.adultGroup[sex][1] + ' ' + sexIcon(sex) +
    '<span class="sr-only"> ' + label + '</span></span>').join(' ');
  return '<div class="wiki-facts">' +
    woodPanel('Gehege &amp; Gruppe', '<dl>' + rows([
      ['Klima', wikiBadge('climate-' + info.climate, climates[info.climate].label)],
      ['Gehegefläche', format.format(plan.area) + ' m²'],
      ['Gehegeplätze', range([plan.min, plan.max])],
      ['Max. ausgewachsen', '<span class="wiki-group-counts">' + group + '</span>'],
    ]) + '</dl><p>Jungtiere belegen nur einen Platz. Senioren zählen zur Grenze ihres Geschlechts.</p>') +
    woodPanel('Alter', wikiAgeChart(kind)) + growthPanel(kind) +
    woodPanel('Tiermünzen','<dl>'+rows([['Kauf je Tier',money(info.price,'token')],
      ...['Jungtier','Erwachsen','Senior'].map(stage=>['Nachzucht · '+stage,money(releaseTokens(kind,stage),'token')])])+
      '</dl><p>Nur eigene Nachzucht bringt beim Auswildern Tiermünzen.</p>') +
    woodPanel('Kosten in Zoogeld','<dl>'+rows([['Gehegebau',gold(plan.basePrice)],
      ...['Jungtier','Erwachsen','Senior'].map(stage=>['Auswilderung · '+stage,gold(releaseCost(kind,stage))])])+'</dl>') +
    woodPanel('Aufzucht', '<dl>' + rows([
      ['Basis-Zuchtchance',info.reproduction.base+'–'+(info.reproduction.base+info.reproduction.maxBonus)+' %'],
      ['Genanalyse',gold(genetics[kind].analysis)],
      ['Erste Forschung',gold(researchProjects[kind].cost)],
      ['Tragzeit', wikiGameDuration(gestation)],
      ['Zuchtpause nach der Geburt', wikiGameDuration(birthInterval - gestation)],
      ['Jungtiere pro Wurf', range(litter)],
      ['Zuchtrunden pro Monat', attempts + ' je Männchen'],
    ]) + '</dl><p>Jungtiere und Senioren können keinen Nachwuchs zeugen. Weibchen können nur als Erwachsene trächtig werden.</p>') + '</div>';
}

function wikiOrigin(kind) {
  const info = wildlife[kind];
  const { label, statusIcon, trend, population, threats, zooBreeding, invasive } = info.conservation;
  return '<div class="wiki-facts">' +
    woodPanel('Tierdaten', '<dl class="wiki-wildlife">' + rows([
      ['Körperlänge', info.length], ['Gewicht', info.weight], ['Alter im Freiland', info.lifespan],
      ['Nahrung', info.diet], ['Herkunft', info.range], ['Lebensraum', info.habitat], ['Aktivitätszeit', info.activity],
    ]) + '</dl>') +
    woodPanel('Fortpflanzung', '<dl class="wiki-wildlife">' + rows([
      ['Paarung', info.mating], ['Geschlechtsreife', info.maturity], ['Tragzeit', info.gestation], ['Wurfgröße', info.litter],
    ]) + '</dl>') +
    woodPanel('Familie', '<dl class="wiki-wildlife">' + rows([
      ['Lebensweise', info.social], ['Aufbau', info.group], ['Verhalten', info.behavior],
    ]) + '</dl>') +
    woodPanel('Artenschutz', '<dl class="wiki-wildlife">' + rows([
      ['Schutzstatus', wikiBadge(statusIcon, label)],
      ['Wildbestand', population ?? 'Keine weltweite Schätzung'],
      ['Bestandstrend', trend], ['Bedroht durch', threats], ['Zucht in Zoos', zooBreeding],
      ...(invasive ? [['Invasiv', wikiBadge('status-invasive', invasive)]] : []),
    ]) + '</dl>') + '</div>';
}

function wikiPage() {
  if (wikiState.kind) {
    const { kind, tab } = wikiState;
    return '<div class="wiki-world"><div class="wiki-species-heading">' +
      '<div class="wiki-portrait"><img src="./assets/portraits/' + kind + '-m-adult.webp" alt="" width="192" height="192"></div>' +
      '<div><h1 id="wiki-title" tabindex="-1">' + species[kind].name + '</h1><i>' + species[kind].latin + '</i></div></div>' +
      '<div class="wiki-tabs" role="tablist" aria-label="Tierdetails">' + Object.entries(wikiTabs).map(([key, { label, icon }]) =>
        '<button type="button" role="tab" id="wiki-tab-' + key + '" aria-controls="wiki-panel" aria-selected="' + (tab === key) +
        '" tabindex="' + (tab === key ? 0 : -1) + '" data-wiki-tab="' + key + '">' +
        chromeIcon(icon) + '<span>' + label + '</span></button>'
      ).join('') + '</div><div id="wiki-panel" role="tabpanel" tabindex="0" aria-labelledby="wiki-tab-' + tab +
      '">' + wikiTabs[tab].render(kind) + '</div></div>';
  }

  return '<div class="wiki-world"><div class="directory-heading wiki-heading">' + chromeIcon('wiki') +
    '<h1 tabindex="-1">Tier-Wiki</h1></div><div class="wiki-filters" role="search" aria-label="Tierarten finden">' +
    '<label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span><span class="sr-only">Tiername</span>' +
    '<input type="search" id="wiki-search" placeholder="Tierart suchen" autocomplete="off" value="' +
    escapeText(wikiState.query) + '"></label></div><div id="wiki-results" class="wiki-list">' + wikiResults() + '</div></div>';
}

function renderWiki() {
  app.innerHTML = wikiPage();
}

function setWikiTab(tab) {
  wikiState.tab = tab;
  for (const button of app.querySelectorAll('[data-wiki-tab]')) {
    const selected = button.dataset.wikiTab === tab;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    if (selected) button.focus({ preventScroll: true });
  }
  const panel = app.querySelector('#wiki-panel');
  panel.setAttribute('aria-labelledby', 'wiki-tab-' + tab);
  panel.innerHTML = wikiTabs[tab].render(wikiState.kind);
}

app.addEventListener('input', event => {
  const holdingOption = event.target.dataset.holdingOption;
  if (holdingOption) {
    if (holdingOption === 'filter' && holdingPreferences.filter !== event.target.value) holdingSelection.clear();
    holdingPreferences[holdingOption] = event.target.value;
    const animals = holding().filter(animal => animal.kind === holdingKind());
    app.querySelector('.holding-results').innerHTML = holdingAnimalResults(animals);
    updateHoldingRelease();
    return;
  }
  if (event.target.hasAttribute('data-holding-select-all')) {
    for (const checkbox of app.querySelectorAll('[data-holding-select]')) {
      checkbox.checked = event.target.checked;
      const id = Number(checkbox.dataset.id);
      if (checkbox.checked) holdingSelection.add(id);
      else holdingSelection.delete(id);
    }
    updateHoldingRelease();
    return;
  }
  if (event.target.hasAttribute('data-holding-select')) {
    const id = Number(event.target.dataset.id);
    if (event.target.checked) holdingSelection.add(id);
    else holdingSelection.delete(id);
    updateHoldingRelease();
    return;
  }
  if (event.target.id === 'market-search') {
    marketSearch = event.target.value;
    updateMarket(true);
    return;
  }
  if (event.target.id !== 'wiki-search') return;
  wikiState.query = event.target.value;
  app.querySelector('#wiki-results').innerHTML = wikiResults();
});
app.addEventListener('keydown', event => {
  if (!event.target.dataset.wikiTab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const current = wikiTabKeys.indexOf(wikiState.tab);
  const last = wikiTabKeys.length - 1;
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? last :
    (current + direction + wikiTabKeys.length) % wikiTabKeys.length;
  setWikiTab(wikiTabKeys[next]);
});

function pageFromHistory() {
  if (penFromHash() || standFromHash()) return 'zoo';
  if (officeSection()) return 'office';
  if (window.location.hash === '#karte') return 'map';
  const previous = window.history.state?.page;
  if (Object.hasOwn(pages, previous)) return previous;
  return animalFromHash() && zoo.animals.some(animal => animal.id === animalFromHash() && animal.pen === null) ? 'office' : 'zoo';
}

function showDetail() {
  renderPage();
  window.scrollTo(0, 0);
  app.querySelector('h1[tabindex="-1"]')?.focus({ preventScroll: true });
}

function directoryBack() {
  if (page === 'map' || page === 'office' && (officeSection() === 'verwaltung' || holdingKind())) return true;
  return Boolean(window.history.state?.directoryBack && (activePenId || activeStandId));
}

function openStand(id) {
  if (!standById(id)) return;
  const fromDirectory = directoryBack();
  closeView(); page = 'zoo'; activePenId = null; activeAnimalId = null; activeStandId = id;
  if (standFromHash() !== id) window.history.pushState({page, directoryBack: fromDirectory}, '', '#stand-' + id);
  showDetail();
}
function openPen(id, replace = false, section = '') {
  if (!penById(id)) return;
  const fromDirectory = directoryBack();
  closeView();
  page = 'zoo';
  activePenId = id;
  activeStandId = null;
  activeAnimalId = null;
  if (penFromHash() !== id || penSection() !== section) {
    const penSectionEntry = !replace && Boolean(section) && penFromHash() === id && !penSection();
    window.history[replace ? 'replaceState' : 'pushState']({ page, penSectionEntry, directoryBack: fromDirectory }, '', '#gehege-' + id + (section ? '/' + section : ''));
  }
  showDetail();
}

function openAnimal(id) {
  if (!animalById(id) || activeAnimalId === id) return;
  const fromDirectory = directoryBack();
  closeView();
  activePenId = null;
  activeStandId = null;
  activeAnimalId = id;
  window.history.pushState({ page, animalEntry: true, directoryBack: fromDirectory }, '', '#tier-' + id);
  showDetail();
}

function leaveAnimal(animal) {
  if (window.history.state?.animalEntry) {
    window.history.back();
  } else if (penById(animal?.pen)) {
    openPen(animal.pen, true, 'tiere');
  } else if (isInHolding(animal) || animal?.nursery) {
    page = 'office';
    activeAnimalId = null;
    window.history.replaceState({ page }, '', animal.nursery ? nurseryRoute : holdingSpeciesRoute(animal.kind));
    showDetail();
  } else {
    activeAnimalId = null;
    page = animal?.pen === null ? 'office' : page;
    window.history.replaceState({ page }, '', window.location.pathname + window.location.search);
    showDetail();
  }
}

function clearPenRoute() {
  activePenId = null;
  if (penFromHash()) window.history.replaceState({ page: 'zoo' }, '', window.location.pathname + window.location.search);
}

window.addEventListener('popstate', () => {
  closeView();
  marketSearch = null;
  activePenId = penFromHash();
  activeStandId = standFromHash();
  activeAnimalId = animalFromHash();
  page = pageFromHistory();
  showDetail();
});

function renderNavigation(pen) {
  let backAction = '';
  if (activeAnimalId) backAction = 'data-animal-back';
  else if (activeStandId) backAction = 'data-stand-back';
  else if (page === 'zoo' && pen) backAction = penSection() ? 'data-pen-overview' : 'data-pen-back';
  else if (page === 'map') backAction = 'data-page="zoo"';
  else if (page === 'office' && window.history.state?.animalBoardEntry) backAction = 'data-animal-board-back';
  else if (page === 'office' && holdingKind()) backAction = 'data-holding-back';
  else if (page === 'office' && officeSection()) backAction = 'data-page="office"';
  else if (page === 'wiki' && wikiState.kind) backAction = 'data-wiki-back';
  nav.classList.toggle('has-back', Boolean(backAction));
  nav.innerHTML = (backAction ? '<button type="button" ' + backAction + '>' + chromeIcon('back') + '<span>Zurück</span></button>' : '') +
    Object.entries(pages).filter(([key]) => key !== 'map').map(([key, label]) => '<button data-page="' + key + '" ' +
      (page === key ? 'aria-current="page"' : '') + '>' + chromeIcon(key) + '<span>' + label + '</span></button>').join('');
}

function renderPage() {
  for (const id of holdingSelection) {
    if (!isInHolding(animalById(id))) holdingSelection.delete(id);
  }
  const previous = app.querySelector('.pixel-scroll');
  if (previous) zooScroll = previous.scrollLeft;
  const pen = penById(activePenId);
  const stand = standById(activeStandId);
  const editingLayout = page === 'office' && officeSection() === 'aufbau' && !activeAnimalId;
  if (!editingLayout) openPlacementGroups.clear();
  const zooOverview = page === 'zoo' && !pen && !activeAnimalId && !stand;
  document.body.classList.toggle('show-pixel-zoo', zooOverview);
  const atFence = Boolean(pen && !penSection() && !activeAnimalId && !activeStandId && page === 'zoo');
  document.body.classList.toggle('show-enclosure-fence', atFence);
  document.body.classList.toggle('show-shop-detail', Boolean(stand));
  document.body.classList.toggle('show-office-home', page === 'office' && !officeSection() && !activeAnimalId);
  updateHeader();
  renderNavigation(pen);
  if (activeAnimalId) {
    const animal = animalById(activeAnimalId);
    app.innerHTML = animal ? animalPage(animal) :
      '<p class="empty">Dieses Tier ist nicht mehr in deinem Zoo.</p>';
  } else if (page === 'wiki') renderWiki();
  else {
    if (stand) app.innerHTML = standPage(stand);
    else if (pen) app.innerHTML = penPage(pen);
    else if (page === 'zoo') app.innerHTML = zooPage();
    else if (page === 'map') app.innerHTML = renderZooMap(zoo);
    else if (officeSection() === 'verwaltung') app.innerHTML = renderZooManagement(zoo, managementPage());
    else if (officeSection() === 'forschung') app.innerHTML = researchStationPage();
    else if (officeSection() === 'finanzen') app.innerHTML = financesPage();
    else if (officeSection() === 'tagebuch') app.innerHTML = diaryPage();
    else if (officeSection() === 'uebergangslager') {
      app.innerHTML = holdingPage(holdingKind()) + '<div class="holding-release" hidden>' +
        '<div class="holding-release-bar"><button type="button" class="primary" data-action="release-holding" ' +
        'aria-describedby="holding-release-cost"></button><div class="holding-release-summary">' +
        '<small id="holding-release-cost" role="status"></small>' +
        '<button type="button" class="quiet" data-holding-clear>Auswahl verwerfen</button></div></div></div>';
      updateHoldingRelease();
    }
    else if (officeSection() === 'aufzuchtstation') app.innerHTML = nurseryPage();
    else if (officeSection() === 'gastronomie-bauen') app.innerHTML = gastronomyBuildPage();
    else if (officeSection() === 'faq') app.innerHTML = faqPage();
    else if (officeSection() === 'konto') mountAccountPage(app);
    else if (officeSection() === 'tierkauf') {
      app.innerHTML = marketPage();
      updateMarket();
    }
    else if (editingLayout) {
      app.innerHTML = renderZooLayout(zoo, zooItemName, openPlacementGroups);
      bindZooLayout(app, () => zoo, openPlacementGroups, async message => {
        if(cloud&&!await submitCloud('layout',{placement:zoo.zooPlacement}))return;
        save();
        renderPage();
        toast(message);
      });
    }
    else app.innerHTML = officePage();
    const scroll = app.querySelector('.pixel-scroll');
    if (scroll) {
      scroll.scrollLeft = zooScroll;
      const view = scroll.parentElement;
      const updateLayers = () => {
        view.style.setProperty('--backdrop-shift', -(scroll.scrollLeft * .28) + 'px');
        view.style.setProperty('--midground-shift', -(scroll.scrollLeft * .58) + 'px');
        view.style.setProperty('--foreground-shift', -(scroll.scrollLeft * .20) + 'px');
      };
      scroll.addEventListener('scroll', updateLayers, { passive: true });
      scroll.addEventListener('wheel', event => {
        if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && !event.ctrlKey) {
          event.preventDefault();
          scroll.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroll.clientWidth : 1);
        }
      }, { passive: false });
      updateLayers();
    }
  }
  attachVisitors(app, zoo);
  attachHabitatResidents(app);
  renderTutorialGuide();
}
window.addEventListener('resize', () => attachVisitors(app, zoo));

function buildView() {
  const waiting = holding();
  const eligible = waiting.filter(animal => canBuildEnclosure(zoo, animal));
  if (!eligible.length) {
    const hasEveryEnclosure = Object.keys(enclosurePlans).every(kind => hasEnclosure(zoo, kind));
    const message = waiting.length || hasEveryEnclosure ? 'Du hast bereits für jede Tierart ein Gehege' :
      'Dein Übergangslager ist leer. Kaufe zuerst ein Tier.';
    return '<p>' + message + '</p>' + (waiting.length ?
      '<button class="primary" data-open="holding">Zum Übergangslager</button>' :
      '<button class="primary" data-open="market">Tiere kaufen</button>');
  }
  return '<p class="flow-intro">Wähle ein Tier aus dem Übergangslager.</p><div class="animal-list">' +
    eligible.map(animal => animalRow(animal, 'build-config')).join('') + '</div>';
}

function configView(animal) {
  const { min, max } = enclosurePlans[animal.kind];
  return '<form id="config" class="enclosure-config"><div class="fields enclosure-config-fields">' +
    '<div class="enclosure-species enclosure-arrival">' + pixelPortrait(zoo, animal, { showHabitat: false, compact: true }) +
    '<span><small>Zieht nach dem Bau ein</small><strong>' + escapeText(animal.name) + '</strong></span></div>' +
    '<div class="enclosure-species"><span>Startkapazität</span><strong>' + min + ' von ' + max + ' Plätzen</strong></div></div>' +
    '<p class="enclosure-config-note" id="config-note" role="status"></p>' +
    '<figure class="enclosure-config-figure"><div id="config-preview"></div><figcaption id="config-habitat"></figcaption></figure>' +
    '<div class="enclosure-checkout">' +
    '<div><span>Verfügbares Zoogeld</span><strong id="config-balance"></strong></div>' +
    '<button type="submit" class="primary wide" id="config-submit"></button></div></form>';
}

function updateConfig(form) {
  const animal = animalById(view?.id);
  if (!animal) {
    backView();
    toast('Die Auswahl ist nicht mehr verfügbar.');
    return;
  }
  if (!canBuildEnclosure(zoo, animal)) {
    backView();
    toast('Für dieses Tier kann gerade kein Gehege gebaut werden.');
    return;
  }
  const { kind } = animal;
  const speciesInfo = species[kind];
  const { fence, basePrice: price } = enclosurePlans[kind];
  const preview = form.querySelector('#config-preview');
  if (preview && preview.dataset.kind !== kind) {
    preview.dataset.kind = kind;
    preview.innerHTML = '<div class="pixel-preview">' +
      pixelScene(kind, [animal], zoo) + '</div>';
    form.querySelector('#config-habitat').textContent = 'Vorschau · ' + climates[speciesInfo.climate].label +
      ' · ' + fences[fence].label;
  }
  const button = form.querySelector('#config-submit');
  button.disabled = zoo.cash < price;
  const action = 'Gehege bauen <span class="enclosure-price" aria-label="' + format.format(price) + ' Zoogeld">' + money(price) + '</span>';
  if (button.dataset.quote !== action) {
    button.dataset.quote = action;
    button.innerHTML = action;
  }
  const balance = form.querySelector('#config-balance');
  const balanceText = format.format(zoo.cash);
  if (balance && balance.textContent !== balanceText) balance.textContent = balanceText;
  const hint = zoo.cash < price ? 'Dir fehlen ' + format.format(Math.ceil(price - zoo.cash)) + ' Zoogeld.' :
    'Haltungsgrenze: ' + adultGroupLabel(speciesInfo.adultGroup) + ' (ausgewachsen).';
  const note = form.querySelector('#config-note');
  if (note.textContent !== hint) note.textContent = hint;
  note.classList.toggle('is-unavailable', button.disabled);
}

function animalRow(animal, action, label, id = animal.id, disabled = false) {
  const core = pixelPortrait(zoo, animal, { showHabitat: false, compact: true }) + '<span class="animal-copy"><strong>' + escapeText(animal.name) + '</strong><small>' + sexes[animal.sex] + ' · ' + lifeStage(zoo, animal) +
    (' · ' + traitLabel(animal)) + '</small></span>';
  if (action === 'animal' || action === 'build-config') {
    return '<button class="animal animal-link" data-open="' + action + '" data-id="' + id + '">' + core +
      '<span aria-hidden="true">›</span></button>';
  }
  return '<article class="animal">' + core + '<button class="secondary" data-action="' + action + '" data-id="' + id + '" ' + (disabled ? 'disabled' : '') + '>' + label + '</button></article>';
}

function enclosurePlaque(title, subtitle) {
  return '<div class="detail-heading enclosure-plaque"><h1 tabindex="-1">' + escapeText(title) + '</h1>' +
    '<p>' + escapeText(subtitle) + '</p></div>';
}

function enclosureSectionButton(section, label) {
  return '<button class="enclosure-section-button" data-pen-section="' + section + '">' + chromeIcon(section) +
    '<strong>' + label + '</strong></button>';
}

function penPage(pen) {
  const animals = residents(zoo, pen.id);
  const { kind, capacity } = enclosureInfo(zoo, pen);
  const name = penName(zoo, pen);
  const section = penSection();
  const start = '<article class="detail-page enclosure-world ' + (section ? 'enclosure-subpage enclosure-' + section : 'enclosure-overview') + '">';
  if (section) {
    const content = section === 'verwaltung' ? penManagement(pen, animals) :
      section === 'tiere' ? penAnimalBoard(pen, animals, capacity) :
        section === 'automatik' ? penAutomationPanel(pen) : penBreedingPanel(pen, kind);
    return start + enclosurePlaque(penSections[section], name) +
      '<div class="detail-sections">' + content + '</div></article>';
  }

  const limits = species[kind].adultGroup;
  const pregnant = animals.filter(animal => animal.pregnancy).length;
  const board = '<dl class="enclosure-fence-sign" aria-label="Bestand und Haltungsgrenzen">' + rows([
    ['Tiere', animals.length + ' / ' + capacity],
    ['Männchen', adultCount(zoo, pen, 'm') + ' / ' + limits.m[1]],
    ['Weibchen', adultCount(zoo, pen, 'w') + ' / ' + limits.w[1]],
    pen.breedingPaused ? ['Zucht', 'Pausiert'] : ['Basis-Zuchtchance', breedingUpgrade(zoo, kind).chance + ' %'],
    ...(pregnant ? [['Trächtig', pregnant]] : []),
  ]) + '</dl>';
  return start + '<div class="detail-heading sr-only"><h1 tabindex="-1">' + escapeText(name) + '</h1></div>' +
    '<div class="enclosure-scene"><div class="pixel-preview">' + pixelScene(kind, animals, zoo, true) + '</div></div>' +
    '<div class="enclosure-fence-controls">' + board +
    '<div class="enclosure-choices" role="group" aria-label="Gehege erkunden">' +
    enclosureSectionButton('verwaltung', 'Verwaltung') +
    enclosureSectionButton('tiere', 'Tiertafel') +
    enclosureSectionButton('forschung', 'Forschung') + enclosureSectionButton('automatik', 'Automatik') +
    '</div></div></article>';
}

function penAnimalBoard(pen, animals, capacity) {
  const add = animals.length < capacity ? '<button type="button" class="animal-board-ticket animal-board-add" ' +
    'data-open="animal-add" data-id="' + pen.id + '" aria-label="Tier hinzufügen">' +
    '<span class="detail-portrait" aria-hidden="true">+</span></button>' : '';
  const portraits = animals.map(animal => {
    const stage = lifeStage(zoo, animal);
    const breedingState = femaleBreedingIcon(animal, stage);
    const sex = sexes[animal.sex];
    return '<button class="animal-board-ticket" data-open="animal" data-id="' + animal.id + '">' +
      pixelPortrait(zoo, animal, { showHabitat: false }) + '<span class="animal-board-caption"><strong class="animal-board-name">' + escapeText(animal.name) +
      '</strong><span class="animal-board-rows">' +
      animalBadge(animal.sex === 'w' ? 'female' : 'male', sex, sex) +
      animalBadge(lifePhaseIcons[stage], stage, animalAgeLabel(animal)) +
      (breedingState && breedingState !== 'ready' ? animalBadge(breedingState, breedingStatusLabels[breedingState],
        femaleBreedingCountdown(animal) || 'Trächtig') : '') + '</span>' +
      '<span class="animal-board-values' + (animal.albino ? ' animal-board-values-albino' : '') + '">' +
      animalBadge('genes', 'Durchschnitt der Gene', recordNumber.format(geneQuality(animal)) + ' %') +
      animalBadge('star', 'Ansehen im Zoo', recordNumber.format(animalAppeal(animal))) +
      (animal.albino ? animalBadge('albino', 'Albino') : '') + '</span>' +
      '</span></button>';
  }).join('');
  const occupancy = '<small>' + animals.length + ' / ' + capacity + ' Plätze</small>';
  return woodPanel('Tiere im Gehege',
    '<div class="animal-board-grid">' + portraits + add + '</div>', { detail: occupancy });
}

function animalAddView(pen) {
  const { kind, capacity } = enclosureInfo(zoo, pen);
  if (residents(zoo, pen.id).length >= capacity) return '<p class="empty">In diesem Gehege ist kein Platz frei.</p>';
  const available = holding().some(animal => canAssign(zoo, animal, pen));
  return '<div class="enclosure-choices animal-add-options">' +
    '<button type="button" class="enclosure-section-button" data-open="market" data-id="' + pen.id + '">' +
    chromeIcon('animal-market') + '<strong>Tier kaufen</strong></button>' +
    '<button type="button" class="enclosure-section-button" data-holding-kind="' + kind + '"' +
    (available ? '' : ' disabled') + '>' + chromeIcon('animal-holding') + '<strong>Aus dem Lager</strong></button></div>';
}

function penManagement(pen, animals) {
  const r=zoo.gate.records?.[pen.id];
  const visitors=woodPanel('Besucher diesen Monat','<dl>'+rows([
    ['Passanten',r?.passed??0],['Stopps',r?.stops??0],['Spender',r?.donors??0],
    ['Ø je Spende',money(r?.donors?Math.round(100*r.total/r.donors)/100:0,'coin',true)],
    ['Spenden gesamt',money(r?.total??0,'coin',true)],
  ])+'</dl>');
  return visitors + woodPanel('Haltungsgrenzen', '<p>Ausgewachsen einschließlich Senioren: ' + adultGroupLabel(species[pen.kind].adultGroup) + '. Jungtiere brauchen nur einen freien Platz.</p>') +
    penCapacityPanel(pen) +
    (animals.length === 0 ? '<section class="detail-panel card"><div class="detail-actions">' +
      '<button class="quiet enclosure-remove" data-action="demolish" data-id="' + pen.id +
      '">Gehege abreißen</button></div></section>' : '');
}

function penCapacityPanel(pen) {
  const { capacity, max } = enclosureInfo(zoo, pen);
  const price = enclosureUpgradePrice(zoo, pen);
  const slots = max <= 13 ? '<div class="capacity-slots" aria-hidden="true">' +
    Array.from({ length: max }, (_, index) =>
      '<span class="' + (index < capacity ? 'slot-open' : index === capacity ? 'slot-next' : '') + '">' +
      (index === capacity ? '+' : '') + '</span>').join('') + '</div>' : '';
  return woodPanel(chromeIcon('tiere') + 'Kapazität &amp; Ausbau',
    '<div class="pen-work-status"><strong>' + capacity + ' / ' + max + '</strong><span>Plätze freigeschaltet</span></div>' +
    slots +
    (price === null ? '<p class="capacity-max">Maximal ausgebaut</p>' :
      '<div class="detail-actions"><button class="primary wide" data-action="enclosure-upgrade" data-id="' + pen.id +
      '"' + (zoo.cash < price ? ' disabled' : '') + '><span>+1 Tierplatz</span>' + money(price, 'coin', true) + '</button></div>' +
      (zoo.cash < price ? '<p class="capacity-cost-note">Dir fehlen ' + format.format(Math.ceil(price - zoo.cash)) + ' Zoogeld.</p>' : '')),
    { bodyClass: 'pen-work-body' });
}


function penBreedingPanel(pen, kind) {
  const upgrade = breedingUpgrade(zoo, kind);
  return woodPanel(icon('lab') + 'Zuchtchance',
    '<div class="research-chance"><strong>' + upgrade.chance + ' %</strong><span>vor Anpassung durch Fruchtbarkeit</span></div>' +
    '<dl>' + rows([
      ['Basis der Tierart', upgrade.base + ' %'],
      ['Forschungsbonus', '+' + upgrade.bonus + ' / ' + upgrade.maxBonus + ' Prozentpunkte'],
    ]) + '</dl>') +
    (zoo.research.unlocked ? woodPanel('Zuchtforschung', researchProjectPanel(pen, kind)) :
      '<button class="primary" data-open="research-station">Forschungsstation freischalten</button>');
}

function researchProjectPanel(pen, kind) {
  const project = breedingResearch(zoo, kind);
  if (project.complete) return '<p>Alle Forschungsstufen abgeschlossen.</p>';
  const { chance } = breedingUpgrade(zoo, kind);
  const nextChance = ['Nächste Zuchtchance', chance + ' % → ' + (chance + 1) + ' %'];
  if (project.remaining !== null) {
    const status = project.observable ? 'Forschungsprojekt läuft.' :
      pen ? 'Pausiert · Im Gehege fehlt ein ausgewachsenes Tier.' : 'Pausiert · Das Gehege dieser Art fehlt.';
    return '<p>' + status + '</p>' +
      '<progress aria-label="Projektfortschritt" value="' + (project.duration - project.remaining) + '" max="' + project.duration + '"></progress>' +
      '<dl>' + rows([nextChance, ['Verbleibende Forschungszeit', realDuration(project.remaining)]]) + '</dl>';
  }
  const details = '<dl>' + rows([
    nextChance, ['Forschungszeit', realDuration(project.duration)],
    ['Einmalige Projektkosten', money(project.cost, 'coin', true)],
  ]) + '</dl>';
  if (!pen) return details + '<p>Baue ein Gehege, um diese Art zu erforschen.</p>';
  return details +
    '<div class="detail-actions"><button class="primary" data-action="start-breeding-research" data-id="' + pen.id + '"' +
    (!project.observable || zoo.cash < project.cost ? ' disabled' : '') + '>Forschungsprojekt starten</button></div>' +
    (!project.observable ? '<p>Im Gehege muss mindestens ein ausgewachsenes Tier leben.</p>' : '') +
    (zoo.cash < project.cost ? '<p>Dir fehlen ' + format.format(Math.ceil(project.cost - zoo.cash)) + ' Zoogeld.</p>' : '');
}

const automationRules = [
  { key: 'breedingPaused', label: 'Zucht pausieren',
    description: 'Solange der Schalter an ist, gibt es in diesem Gehege keine neuen Zuchtversuche. Bereits trächtige Tiere bekommen ihren Nachwuchs wie gewohnt.' },
  { key: 'storeMatured', label: 'Erwachsen gewordene Jungtiere einlagern',
    description: 'Sobald ein Jungtier im Gehege erwachsen wird, zieht es automatisch ins Übergangslager. Ist die Option aus, ziehen nur Tiere um, die ihre Haltungsgrenze überschreiten würden.' },
  { key: 'refillBreeders', label: 'Zuchtbestand aus dem Lager auffüllen',
    description: 'Nach dem Tod oder der Auswilderung eines ausgewachsenen Tiers kann ein erwachsenes Tier derselben Art und desselben Geschlechts aus dem Übergangslager nachrücken. Es braucht einen freien Platz und darf mit keinem Tier im Gehege nach den bekannten Abstammungsdaten verwandt sein. Gibt es keinen passenden Ersatz, bleibt der Platz frei.' },
];

function automationToggle(pen, key, label, enabled) {
  return '<button type="button" class="enclosure-automation-toggle" data-action="breeding-automation" data-id="' +
    pen.id + '" data-setting="' + key + '" aria-pressed="' + enabled + '"><span>' + label +
    '</span><span class="enclosure-automation-state" aria-hidden="true">' +
    (enabled ? 'An' : 'Aus') + '<span class="enclosure-switch"></span></span></button>';
}

function releaseSettings(pen) {
  const settings=pen.autoRelease??releaseDefaults;
  const toggle=(key,label)=>'<label><input type="checkbox" name="'+key+'"'+(settings[key]?' checked':'')+'>'+label+'</label>';
  const number=(key,label,value,max)=>'<label>'+label+'<input type="number" inputmode="numeric" name="'+key+
    '" min="0" max="'+max+'" required step="1" value="'+value+'"></label>';
  const cost=stage=>format.format(releaseCost(pen.kind,stage));
  return woodPanel('Automatisch auswildern','<form class="release-settings" data-release-pen="'+pen.id+'">'+
    '<p>Auswildern ist endgültig. Änderungen gelten nach dem Speichern für neue Geburten und den Eintritt ins Seniorenalter.</p>'+
    toggle('newborn','Bei Geburt · '+cost('Jungtier')+' Zoogeld je Tier')+
    '<p>Ab diesem Gendurchschnitt bleibt das Jungtier im Zoo. Nur niedrigere Werte führen zur Auswilderung.</p>'+
    number('normal','Normale Tiere ab (%)',settings.normal,100)+
    number('albino','Albinos ab (%)',settings.albino,100)+
    toggle('keepAlbinos','Alle Albinos behalten, unabhängig vom Wert')+
    toggle('seniors','Bei Seniorenalter · '+cost('Senior')+' Zoogeld je Tier')+
    toggle('requireSuccessor','Nur mit passendem Nachfolger aus dem Lager, der sofort einzieht')+
    number('reserve','Reserve für den gesamten Zoo',reserveOf(zoo),999999999)+
    '<p>Die Reserve schützt nur vor automatischen Ausgaben. Reicht das Geld nicht, warten Jungtiere im Lager und Senioren im Gehege. Offene Vorgänge kannst du hier prüfen oder stornieren.</p>'+
    '<button type="submit" class="primary wide">Auswilderung speichern</button></form>');
}

function pendingPanel(penId) {
  const list=pendingReleases(zoo).filter(a=>!penId || a.pendingRelease.pen===penId);
  if(!list.length)return '';
  const total=list.reduce((n,a)=>n+releaseReward(zoo,a).cost,0);
  return woodPanel('Offene Auswilderungen · '+list.length,
    '<p>Gesamtkosten '+gold(total)+' · Reserve '+gold(reserveOf(zoo))+'</p>'+
    '<p>„Jetzt auswildern“ prüft die Regeln erneut. Stornieren behält das Tier.</p>'+
    list.map(a=>'<section class="pending-release"><strong>'+escapeText(a.name)+' · '+gold(releaseReward(zoo,a).cost)+'</strong>'+
      '<p>'+lifeStage(zoo,a)+(a.albino?' · Albino':'')+' · Gene '+recordNumber.format(geneQuality(a))+' %</p>'+
      '<small>'+escapeText(a.pendingRelease.reason)+'</small><div class="detail-actions">'+
      '<button class="secondary" data-action="retry-release" data-id="'+a.id+'">Jetzt auswildern</button>'+
      '<button class="quiet" data-action="cancel-release" data-id="'+a.id+'">Stornieren</button></div></section>').join(''));
}

app.addEventListener('input',event=>{
  const form=event.target.closest('.release-settings');
  if(form) form.dataset.dirty='yes';
});
app.addEventListener('submit',async event=>{
  const form=event.target;
  if(!form.matches('.release-settings'))return;
  event.preventDefault();
  const values=new FormData(form);
  const settings=Object.fromEntries(Object.keys(releaseDefaults).map(key=>[key,
    typeof releaseDefaults[key]==='number'?Number(values.get(key)):values.has(key)]));
  syncTime();
  if(cloud){
    if(!await submitCloud('configure-release',{penId:penById(Number(form.dataset.releasePen)).globalId,
      settings,reserve:Number(values.get('reserve'))}))return;
  }else if(!configureRelease(zoo,Number(form.dataset.releasePen),settings,Number(values.get('reserve')))) {
    toast('Bitte prüfe die Grenzen und die Geldreserve.');
    return;
  }
  save();
  renderPage();
  toast('Auswilderung und zooübergreifende Reserve gespeichert.');
});

function penAutomationPanel(pen) {
  const rules = automationRules.map(({ key, label }, index) =>
    '<section class="automation-rule">' + automationToggle(pen, key, label, Boolean(pen[key])) +
    '<button type="button" class="automation-info" data-open="automation-info" data-id="' + (index + 1) +
    '" aria-label="Info: ' + label + '">' + chromeIcon('info') + '</button></section>').join('');
  return woodPanel('Gehege-Regeln', rules)+pendingPanel(pen.id)+releaseSettings(pen);
}

function automationInfo(rule) {
  const pen = penById(activePenId);
  return '<div class="wood-dialog-panel"><p><strong>Status: ' + (pen[rule.key] ? 'An' : 'Aus') +
    '</strong></p><p>' + rule.description + '</p></div>';
}

function femaleBreedingCountdown(animal) {
  const until = animal.pregnancy?.due ?? Math.max(animal.recoveryUntil ?? 0, animal.retryAt ?? 0);
  if (!(until > zoo.time)) return '';
  const minutes = Math.floor((until - zoo.time) / 60000);
  return minutes ? realDuration(minutes * 60000) : '< 1 Min.';
}

function femaleBreedingStatus(animal, state = femaleBreedingIcon(animal, lifeStage(zoo, animal))) {
  if (state === 'ready' && penById(animal.pen)?.breedingPaused) return 'Zucht pausiert';
  if (state === 'ready' && animal.retryAt > zoo.time) return 'Nächste Zuchtrunde in ' + femaleBreedingCountdown(animal);
  return state && [breedingStatusLabels[state], femaleBreedingCountdown(animal)].filter(Boolean).join(' ');
}

function femaleBreedingIcon(animal, stage) {
  if (animal.sex !== 'w') return '';
  if (animal.pregnancy) return 'pregnant';
  if (animal.recoveryUntil > zoo.time) return 'recovering';
  return stage === 'Erwachsen' && penById(animal.pen) ? 'ready' : '';
}

const animalAge = animal => Math.max(0, zoo.time - animal.born) / DAY;
const animalAgeLabel = animal => decimalAge.format(animalAge(animal)) + ' Jahre';
const timelineYears = animal => Math.max(genetics[animal.kind].mortality, Math.floor(animalAge(animal)) + 1);
const lifePosition = animal => Math.min(100, Math.round(animalAge(animal) / timelineYears(animal) * 1000) / 10);

function animalLifeTimeline(animal, stage) {
  const adultStart = (adulthoodTime(animal) - animal.born) / DAY / timelineYears(animal) * 100;
  const seniorStart = seniorAge(animal) / timelineYears(animal) * 100;
  return woodPanel('Lebensverlauf', '<div class="animal-life-track" aria-hidden="true" style="--adult-start:' + adultStart +
    '%;--senior-start:' + seniorStart + '%;--age-position:' + lifePosition(animal) +
    '%"><span class="animal-life-marker"></span></div>' +
    '<div class="animal-life-legend">' + Object.entries(lifePhaseIcons).map(([label, symbol]) =>
      '<span class="animal-life-phase animal-badge-' + symbol + '"' + (label === stage ? ' aria-current="step"' : '') + '>' +
      chromeIcon(symbol) + label + '</span>').join('') + '</div>');
}

const traitLabels = { unknown: 'Unbekannt', normal: 'Kein Träger', carrier: 'Albino-Träger', albino: 'Albino' };
const traitLabel = animal => traitLabels[traitStatus(animal)];

function analysisButton(animal) {
  if (traitStatus(animal) !== 'unknown') return '';
  if (!zoo.research.unlocked) return '<button class="secondary" data-open="research-station">Zur Forschungsstation</button>';
  const price = genetics[animal.kind].analysis;
  return '<button class="primary" data-action="analyze" data-id="' + animal.id + '"' +
    (zoo.cash < price ? ' disabled' : '') + '>Genanalyse ' + money(price,'coin',true) + '</button>' +
    (zoo.cash < price ? '<p>Zu wenig Zoogeld für die Analyse.</p>' : '');
}

function fertilityEffect(animal) {
  const fertility = animalGenes(animal).fertility;
  if (animal.sex === 'w') {
    const rate = pregnancyRate(breedingUpgrade(zoo,animal.kind).chance / 100, animal);
    return ['Trächtigkeit je Versuch', recordNumber.format(rate * 100) + ' %'];
  }
  const value = 50 + fertility;
  return ['Versuche je Runde', value < 100 ? value + ' % auf einen' :
    value === 100 ? '1 sicher' : '1 sicher, ' + (value-100) + ' % auf einen zweiten'];
}

function animalBreedingPanel(animal, stage) {
  const { familyOnly, partners } = breedingPartners(zoo, animal);
  const breedingState = femaleBreedingIcon(animal, stage);
  const femaleStatus = femaleBreedingStatus(animal, breedingState);
  const status = femaleStatus ? animalBadge(breedingState, femaleStatus, femaleStatus) :
    stage !== 'Erwachsen' ? (stage === 'Jungtier' ? 'Noch nicht erwachsen' : 'Senior') :
      isInHolding(animal) ? 'Im Übergangslager' :
        penById(animal.pen)?.breedingPaused ? 'Zucht pausiert' :
        animal.nextAttempt > zoo.time ? 'Nächste Zuchtrunde in ' + realDuration(animal.nextAttempt - zoo.time) : 'Zuchtbereit';
  const partnerList = partners.map(partner => {
    const status = femaleBreedingStatus(partner);
    const chance = visibleAlbinoChance(animal, partner);
    return '<button class="animal animal-link" data-open="animal" data-id="' +
      partner.id + '">' + pixelPortrait(zoo, partner, { showHabitat: false, compact: true }) + '<span class="animal-copy"><strong>' + escapeText(partner.name) +
      '</strong><small>' + (status ? escapeText(status) + ' · ' : '') +
      (chance === null ? 'Albino-Chance unbekannt' : chance + ' % Albino-Chance je Jungtier') + '</small></span><span aria-hidden="true">›</span></button>';
  }).join('');
  const genes = animalGenes(animal);
  return woodPanel('Zucht und Gene', '<dl>' + rows([
    ['Zuchtstatus', status],
    fertilityEffect(animal),
    ['Senior ab', recordNumber.format(seniorAge(animal)) + ' Jahren'],
    ['Genqualität', recordNumber.format(geneQuality(animal)) + ' %'],
    ...Object.entries(geneLabels).map(([key, label]) => [label + ' · Genwert', genes[key] + ' %']),
    ['Körperlänge', formatBodyLength(animalBodyLength(zoo, animal))],
    ['Albino-Merkmal', traitLabel(animal)],
    ...(animal.pregnancy ? [['Vater des erwarteten Wurfs', escapeText(animal.pregnancy.father.name)]] : []),
    ...(animal.parentNames ? [['Eltern', animal.parentNames.map(escapeText).join(' · ')]] : []),
  ]) + '</dl>' + analysisButton(animal) + '<div class="animal-file-partners"><h3>Mögliche Zuchtpartner</h3>' +
    (partnerList ? '<div class="animal-list">' + partnerList + '</div>' :
      '<p>' + (familyOnly ? 'Kein Zuchtpartner · Nur enge Familie im Gehege.' : 'Keine geeigneten Zuchtpartner im Gehege.') + '</p>') +
    '</div>');
}

function appealPanel(animal) {
  const percent = value => (value > 0 ? '+' : '') + recordNumber.format(value) + ' %';
  return woodPanel('Ansehen', '<dl>' + rows([
    ['Basis der Tierart', species[animal.kind].appeal],
    ['Charisma', percent(charismaBonus(animal))],
    ['Körpergröße', animal.lengthMm == null ? 'Im Wachstum · 0 %' : percent(sizeBonus(animal))],
    ...(animal.albino ? [['Albino', '× 1,5']] : []),
    ['Ansehen im Zoo', recordNumber.format(animalAppeal(animal))],
  ]) + '</dl>');
}

function animalPage(animal) {
  const info = species[animal.kind];
  const pen = penById(animal.pen);
  const stage = lifeStage(zoo, animal);
  const reward = releaseReward(zoo, animal);
  const place = canBuildEnclosure(zoo, animal) ? 'build-config' : 'place';
  const locationAction = animal.nursery ? '<button class="secondary" data-open="nursery">Aufzuchtstation öffnen</button>' : pen ?
    '<button class="secondary" data-open="pen" data-id="' + pen.id + '">Gehege öffnen</button>' :
    '<button class="primary" data-open="' + place + '" data-id="' + animal.id + '">' +
    (place === 'build-config' ? 'Gehege bauen' : 'Gehege auswählen') + '</button>';
  return '<article class="detail-page enclosure-world animal-file">' +
    enclosurePlaque(animal.name, info.latin) +
    '<div class="wood-panel-body animal-file-cover">' +
    '<div class="animal-file-portrait">' + pixelPortrait(zoo, animal) + '</div>' +
    '<dl class="detail-metrics">' + rows([
      ['Alter', animalAgeLabel(animal)],
      ['Geschlecht', animalBadge(animal.sex === 'w' ? 'female' : 'male', sexes[animal.sex])],
    ]) + '</dl></div><div class="detail-sections">' +
    animalLifeTimeline(animal, stage) +
    woodPanel('Haltung', '<dl>' + rows([
      ['Aufenthalt', pen ? escapeText(penName(zoo, pen)) :
        animal.nursery ? 'Aufzuchtstation · wächst weiter' : 'Übergangslager · Alter pausiert'],
      ['Lebensphase', stage],
      ['Ausgewachsen', adultGroupLabel(info.adultGroup)],
      ...(pen ? [['Spenden diesen Monat', money(zoo.gate.animals?.[animal.id] ?? 0)]] : []),
    ]) + '</dl><div class="detail-actions">' + locationAction + '</div>') + appealPanel(animal) + animalBreedingPanel(animal, stage) +
    woodPanel('Tier verwalten', (animal.pendingRelease?'<p>Auswilderung vorgemerkt. Manuelles Auswildern verwendet keine Reserve.</p>':'')+'<div class="detail-actions">' +
    (!isInHolding(animal) ? '<button class="secondary" data-action="move" data-id="' + animal.id + '">Ins Übergangslager</button>' : '') +
    (canRaise(zoo, animal) ? '<button class="secondary" data-action="raise" data-id="' + animal.id + '">In die Aufzuchtstation</button>' : '') +
    '<button class="secondary" data-action="release" data-id="' + animal.id + '"' +
    (zoo.cash < reward.cost ? ' disabled' : '') + '>Auswildern ' + money(reward.cost) + '</button>' +
    (!animal.bred ? '<button class="quiet enclosure-remove" data-action="return" data-id="' + animal.id +
      '">Zurückgeben ' + money(info.price, 'token') + '</button>' : '') + '</div>' +
    '<p>' + (animal.bred ? 'Erlös beim Auswildern · ' + money(reward.tokens, 'token') + ' Tiermünzen' :
      'Für gekaufte Tiere gibt es beim Auswildern keine Belohnung.') + '</p>' +
    (zoo.cash < reward.cost ? '<p>Zum Auswildern fehlt dir Zoogeld.</p>' : '')) + '</div></article>';
}

function marketPen() {
  return penById(Number(marketRouteMatch()?.[1]));
}

function marketQuery(pen) {
  return marketSearch ?? (pen ? species[enclosureInfo(zoo, pen).kind].name : '');
}

function marketPage() {
  return '<article class="office-home market-page"><h1 class="page-title" tabindex="-1">Tiere kaufen</h1>' +
    '<label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span><span class="sr-only">Tierart suchen</span>' +
    '<input type="search" id="market-search" placeholder="Tierart suchen" autocomplete="off" value="' +
    escapeText(marketQuery(marketPen())) + '"></label>' +
    '<div class="market-reset">' + chromeIcon('calendar') + '<div><strong>Neue Käufe um 00:00 Uhr</strong>' +
    '<small>' + dailyPurchaseLimit + ' Tiere pro Art und Tag</small></div></div>' +
    '<div id="market-results"></div></article>';
}

function marketResults(pen, now) {
  const query = normalizeName(marketQuery(pen).trim());
  const readyForPen = pen && holding().some(animal => canAssign(zoo, animal, pen));
  const options = wikiSpecies.filter(([, info]) =>
    [info.name, info.latin].some(name => normalizeName(name).includes(query)));
  const cards = options.map(([kind, info]) => {
    const slots = remainingPurchases(zoo, kind, now);
    const available = zoo.tokens >= info.price && slots > 0;
    const detail = '<small class="market-price">' + money(info.price, 'token', true) + '<span>je Tier</span></small>';
    const actions = Object.entries(sexes).map(([sex, label]) =>
      '<button class="primary" data-action="buy" data-kind="' + kind + '" data-sex="' + sex + '"' +
      (available ? '' : ' disabled') + '>' + sexIcon(sex) + ' ' + label + '</button>').join('');
    return woodPanel(escapeText(info.name), '<div class="market-card">' + img(kind, 'wiki', true) +
      '<p>' + (slots ? 'Heute noch ' + slots + ' / ' + dailyPurchaseLimit : 'Tageslimit erreicht') +
      '<br>Kein Träger</p></div><div class="market-buy-actions">' + actions + '</div>', { detail });
  }).join('');
  return '<div class="market-groups">' + (cards || '<p class="empty" role="status">Keine passende Tierart gefunden.</p>') +
    '</div>' + (readyForPen ? '<button class="primary wide market-holding-link" data-open="assign" data-id="' + pen.id +
      '">Tiere für dieses Gehege auswählen <span aria-hidden="true">›</span></button>' : '');
}

function updateMarket(refreshResults = false) {
  const results = app.querySelector('#market-results');
  if (!results) return;
  const now = Date.now();
  const reset = nextPurchaseReset(now);
  if (refreshResults || results.dataset.reset !== String(reset)) {
    const active = document.activeElement?.dataset;
    results.innerHTML = marketResults(marketPen(), now);
    if (active?.action === 'buy') {
      [...results.querySelectorAll('button:enabled')].find(button =>
        button.dataset.kind === active.kind && button.dataset.sex === active.sex)?.focus({ preventScroll: true });
    }
    results.dataset.reset = String(reset);
  }
}

function matchingPens(kind) {
  return zoo.pens.filter(pen => enclosureInfo(zoo, pen).kind === kind);
}

const holdingCount = count => format.format(count) + (count === 1 ? ' Tier' : ' Tiere');

function holdingReleaseQuote() {
  const kind = holdingKind();
  const animals = holding().filter(animal => holdingSelection.has(animal.id) &&
    (holdingPreferences.filter === 'all' || animal.kind === kind && matchesHoldingFilter(animal)));
  let cost = 0;
  let tokens = 0;
  for (const animal of animals) {
    const reward = releaseReward(zoo, animal);
    cost += reward.cost;
    tokens += reward.tokens;
  }
  return { animals, cost, tokens };
}

function updateHoldingRelease() {
  const footer = app.querySelector('.holding-release');
  if (!footer) return;
  const checkboxes = app.querySelectorAll('[data-holding-select]');
  const checkedCount = app.querySelectorAll('[data-holding-select]:checked').length;
  const selectAll = app.querySelector('[data-holding-select-all]');
  if (selectAll) {
    selectAll.disabled = !checkboxes.length;
    selectAll.checked = checkboxes.length > 0 && checkedCount === checkboxes.length;
    selectAll.indeterminate = checkedCount > 0 && !selectAll.checked;
  }
  const { animals, cost, tokens } = holdingReleaseQuote();
  footer.hidden = !animals.length;
  if (footer.hidden) return;
  const button = footer.querySelector('[data-action="release-holding"]');
  const note = footer.querySelector('small');
  const hiddenCount = selectAll ? animals.length - checkedCount : 0;
  const label = 'Auswahl für ' + format.format(tokens) + ' Tiermünzen auswildern';
  const costs = holdingCount(animals.length) + ' ausgewählt' +
    (hiddenCount ? ' (' + format.format(hiddenCount) + ' außerhalb der Liste)' : '') +
    ' · Kosten ' + format.format(cost) + ' Zoogeld' +
    (zoo.cash < cost ? ' · Zu wenig Zoogeld' : '');
  button.disabled = zoo.cash < cost;
  if (button.textContent !== label) button.textContent = label;
  if (note.textContent !== costs) note.textContent = costs;
}

function holdingSexCounts(animals) {
  const males = animals.filter(animal => animal.sex === 'm').length;
  return [['m', males, 'Männchen'], ['w', animals.length - males, 'Weibchen']]
    .map(([sex, count, label]) => '<span>' + sexIcon(sex) + ' ' + format.format(count) + ' ' + label + '</span>').join('');
}

function holdingSpaceLabel(kind, group) {
  const pens = matchingPens(kind);
  if (!pens.length) return 'Noch kein Gehege';
  if (group.length && group.every(animal => pens.every(pen => atAdultLimit(zoo, pen, animal)))) return 'Haltungsgrenze erreicht';
  const free = Math.max(0, ...pens
    .map(pen => enclosureInfo(zoo, pen).capacity - residents(zoo, pen.id).length));
  return free === 0 ? 'Gehege voll' : format.format(free) + (free === 1 ? ' Platz frei' : ' Plätze frei');
}

const holdingFilterOptions = [
  ['all', 'Alle Tiere'], ['m', 'Männchen'], ['w', 'Weibchen'], ['Jungtier', 'Jungtiere'],
  ['Erwachsen', 'Erwachsene'], ['Senior', 'Senioren'], ['carrier', 'Albino-Träger'], ['albino', 'Albinos'], ['unknown', 'Unbekannt'], ['normal', 'Kein Träger'],
];
const holdingSortOptions = [
  ['default', 'Standard'], ['genes', 'Beste Gene'], ['appeal', 'Höchstes Ansehen'],
  ['youngest', 'Jüngste zuerst'], ['oldest', 'Älteste zuerst'],
];

function holdingControls() {
  const select = (key, label, options) => '<label><span>' + label + '</span><select data-holding-option="' + key + '">' +
    options.map(([value, name]) => '<option value="' + value + '"' +
      (holdingPreferences[key] === value ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></label>';
  return '<div class="holding-controls">' + select('filter', 'Filter', holdingFilterOptions) +
    select('sort', 'Sortieren', holdingSortOptions) + '</div>' +
    '<label class="holding-select-all">Alle markieren<input type="checkbox" data-holding-select-all></label>';
}

function matchesHoldingFilter(animal) {
  const { filter } = holdingPreferences;
  if (filter === 'all') return true;
  if (['carrier','albino','unknown','normal'].includes(filter)) return traitStatus(animal) === filter;
  if (filter === 'm' || filter === 'w') return animal.sex === filter;
  return lifeStage(zoo, animal) === filter;
}

function holdingAnimalResults(animals) {
  if (!animals.length) return '<p class="empty">Von dieser Art ist gerade kein Tier eingelagert.</p>';
  const { sort } = holdingPreferences;
  const visible = animals.filter(matchesHoldingFilter);
  if (!visible.length) return '<p class="empty" role="status">Keine Tiere passen zum Filter.</p>';
  const compare = {
    genes: (a, b) => geneQuality(b) - geneQuality(a),
    appeal: (a, b) => animalAppeal(b) - animalAppeal(a),
    youngest: (a, b) => b.born - a.born,
    oldest: (a, b) => a.born - b.born,
  }[sort];
  if (compare) visible.sort(compare);
  const cards = visible.map(animal => {
    const needsEnclosure = canBuildEnclosure(zoo, animal);
    const stage = lifeStage(zoo, animal);
    const coat = animal.albino ? animalBadge('albino', 'Albino', 'Albino') :
      traitStatus(animal) === 'carrier' ? animalBadge('carrier', 'Albino-Träger', 'Albino-Träger') : '<span>' + traitLabel(animal) + '</span>';
    const placeLabel = needsEnclosure ? 'Gehege bauen' : 'Ins Gehege setzen';
    return '<article class="holding-card"><button type="button" class="holding-animal-link" data-open="animal" data-id="' + animal.id + '">' +
      pixelPortrait(zoo, animal, { showHabitat: false, compact: true }) + '<span class="holding-animal-info"><strong>' + escapeText(animal.name) + '</strong>' +
      '<span class="holding-animal-traits">' + animalBadge(animal.sex === 'w' ? 'female' : 'male', sexes[animal.sex]) +
      animalBadge(lifePhaseIcons[stage], stage, animalAgeLabel(animal)) +
      animalBadge('star', 'Ansehen im Zoo', recordNumber.format(animalAppeal(animal))) + '</span><span class="holding-animal-traits">' +
      animalBadge('genes', 'Durchschnitt der Gene', recordNumber.format(geneQuality(animal)) + ' %') +
      coat +
      '</span></span>' + chromeIcon('map-chevron') + '</button>' +
      '<div class="holding-card-actions"><button type="button" class="holding-place-button" data-open="' +
      (needsEnclosure ? 'build-config' : 'place') + '" data-id="' + animal.id + '" aria-label="' + placeLabel +
      '" title="' + placeLabel + '">' + chromeIcon(needsEnclosure ? 'build-enclosure' : 'animal-place') + '</button>' +
      '<input type="checkbox" data-holding-select data-id="' + animal.id + '" aria-label="' +
      escapeText(animal.name) + ' zum Auswildern auswählen"' + (holdingSelection.has(animal.id) ? ' checked' : '') +
      '></div></article>';
  }).join('');
  return '<div class="holding-animal-list">' + cards + '</div>';
}

function holdingSpeciesPage(kind, animals) {
  const content = '<section class="holding-stock" aria-label="Tiere im Übergangslager">' +
    '<div class="wood-panel-heading holding-summary"><div class="holding-group-sexes">' + holdingSexCounts(animals) +
    '</div><span class="holding-space">' + holdingSpaceLabel(kind, animals) + '</span></div>' +
    (animals.length ? holdingControls() : '') + '<div class="holding-results">' + holdingAnimalResults(animals) + '</div></section>';
  return '<article class="office-home holding-page">' + enclosurePlaque(species[kind].name, 'Übergangslager') +
    '<div class="detail-sections">' + content + '</div></article>';
}

function holdingPage(selectedKind) {
  const animals = holding();
  if (selectedKind) return holdingSpeciesPage(selectedKind, animals.filter(animal => animal.kind === selectedKind));

  const groups = new Map();
  for (const animal of animals) {
    if (!groups.has(animal.kind)) groups.set(animal.kind, []);
    groups.get(animal.kind).push(animal);
  }
  const entries = wikiSpecies.filter(([kind]) => groups.has(kind)).map(([kind, info]) => {
    const group = groups.get(kind);
    return '<button type="button" class="wiki-entry holding-species" data-holding-kind="' + kind + '">' +
      '<img class="wiki-species-art" src="./assets/pixel-' + kind + '-pose-0.webp" alt="" width="56" height="44">' +
      '<span><strong>' + escapeText(info.name) + ' <small>' + holdingCount(group.length) + '</small></strong>' +
      '<span class="holding-group-sexes">' + holdingSexCounts(group) + '</span>' +
      '<small class="holding-space">' + holdingSpaceLabel(kind, group) + '</small></span>' +
      '<span class="office-chevron" aria-hidden="true">›</span></button>';
  }).join('');
  const content = entries ? '<div class="wiki-list">' + entries + '</div>' :
    woodPanel('Lager ist leer', '<p>Hier warten Tiere auf ein Gehege.</p>' +
      '<div class="detail-actions"><button class="primary" data-open="market">Tiere kaufen</button></div>');
  return '<article class="office-home holding-page"><h1 class="page-title" tabindex="-1">Übergangslager</h1>' +
    '<div class="detail-sections">' + pendingPanel() + content + '</div></article>';
}

function nurseryPage() {
  const slots = nurserySlots(zoo);
  const cards = slots.map((animal, slot) => {
    const number = slot + 1;
    const portrait = animal ? pixelPortrait(zoo, animal, { showHabitat: false }) :
      '<span class="nursery-slot-add" aria-hidden="true">+</span>';
    const action = animal ? 'data-open="animal" data-id="' + animal.id + '"' :
      'data-open="nursery-species" data-id="' + slot + '" aria-label="Jungtier für Platz ' + number + ' auswählen"';
    const label = animal ? escapeText(animal.name) : 'Platz ' + number + ' · Frei';
    const countdown = animal ? '<small class="nursery-slot-meta">Ausgewachsen in ' +
      realDuration(adulthoodTime(animal) - zoo.time) + '</small>' : '';
    return '<li><button type="button" class="nursery-slot" data-nursery-slot="' + slot + '" ' + action +
      '><span class="nursery-slot-portrait">' + portrait + '</span><strong class="nursery-slot-label">' +
      label + '</strong>' + countdown + '</button></li>';
  }).join('');
  return '<article class="nursery-page"><div class="directory-heading">' + chromeIcon('tiere') +
    '<h1 tabindex="-1">Aufzuchtstation</h1></div><div class="nursery-summary"><strong>' +
    (slots.length ? slots.filter(Boolean).length + ' / ' + slots.length + ' Plätze belegt' : 'Noch nicht gebaut') + '</strong>' +
    '<p>Nach der Aufzucht ziehen die Tiere automatisch ins Übergangslager.</p></div>' +
    (slots.length<nurseryCapacity ? woodPanel(slots.length?'Platz '+(slots.length+1)+' von '+nurseryCapacity:'Erster Aufzuchtplatz',
      '<button class="primary wide" data-action="nursery-expand" data-id="'+slots.length+'"'+
      (zoo.cash<nurseryPrices[slots.length]?' disabled':'')+'>'+(slots.length?'Platz kaufen':'Station bauen')+' '+gold(nurseryPrices[slots.length])+'</button>'+
      (zoo.cash<nurseryPrices[slots.length]?'<p>Dir fehlen '+format.format(nurseryPrices[slots.length]-zoo.cash)+' Zoogeld.</p>':'')):'')+
    '<ul class="nursery-slots">' + cards + '</ul></article>';
}

function nurseryPicker(slot, selectedKind) {
  if (nurserySlots(zoo)[slot]) {
    return '<p class="nursery-picker empty" role="status">Dieser Platz ist inzwischen belegt.</p>';
  }
  const candidates = zoo.animals.filter(animal => !animal.nursery && lifeStage(zoo, animal) === 'Jungtier');
  const pickerRow = (action, artwork, name, detail) =>
    '<li><button type="button" class="nursery-picker-row" ' + action + '>' +
    '<span class="nursery-picker-icon">' + artwork + '</span><span class="nursery-picker-label"><strong>' +
    name + '</strong><small>' + detail + '</small></span><span class="nursery-picker-chevron" aria-hidden="true">›</span></button></li>';
  let items;
  if (selectedKind) {
    items = candidates.filter(animal => animal.kind === selectedKind).map(animal => {
      const pen = penById(animal.pen);
      return pickerRow('data-action="raise" data-id="' + animal.id + '" data-nursery-slot="' + slot + '"',
        pixelPortrait(zoo, animal, { showHabitat: false, compact: true }), escapeText(animal.name),
        sexIcon(animal.sex) + ' ' + escapeText(pen ? penName(zoo, pen) : 'Übergangslager'));
    }).join('');
  } else {
    const counts = new Map();
    for (const animal of candidates) counts.set(animal.kind, (counts.get(animal.kind) ?? 0) + 1);
    items = wikiSpecies.filter(([kind]) => counts.has(kind)).map(([kind, info]) => {
      const count = counts.get(kind);
      return pickerRow('data-nursery-kind="' + kind + '"', img(kind, 'wiki', true), escapeText(info.name),
        format.format(count) + (count === 1 ? ' Jungtier' : ' Jungtiere'));
    }).join('');
  }
  return '<div class="nursery-picker"><p>Platz ' + (slot + 1) + ' · ' +
    (selectedKind ? 'Jungtier auswählen' : 'Tierart auswählen') + '</p>' +
    (items ? '<ul class="nursery-picker-list">' + items + '</ul>' :
      '<p class="empty" role="status">Aktuell sind keine Jungtiere verfügbar.</p>') + '</div>';
}

function placeView(animal) {
  const pens = matchingPens(animal.kind);
  const identification = message => '<div class="flow-animal">' +
    pixelPortrait(zoo, animal, { showHabitat: false, compact: true }) + '<p>' + message + '</p></div>';
  if (!pens.length) return '<div class="wood-dialog-panel">' +
    identification('Für ' + escapeText(animal.name) + ' gibt es noch kein passendes Gehege.') +
    (canBuildEnclosure(zoo, animal) ?
      '<button class="primary" data-open="build-config" data-id="' + animal.id + '">Passendes Gehege bauen</button>' : '') +
    '<button type="button" class="quiet" data-dialog-cancel>Abbrechen</button></div>';
  const name = '<strong>' + escapeText(animal.name) + '</strong>';
  const prompt = pens.length === 1 ? name + ' in dieses Gehege setzen?' : 'Wähle ein Gehege für ' + name + '.';
  return '<div class="wood-dialog-panel">' + identification(prompt) + '<div class="dialog-destinations">' +
    pens.map(pen => {
      const used = residents(zoo, pen.id).length;
      const { capacity } = enclosureInfo(zoo, pen);
      const allowed = canAssign(zoo, animal, pen);
      return '<section class="dialog-destination"><div class="dialog-destination-heading">' + chromeIcon('animal-place') +
        '<div><h3>' + escapeText(penName(zoo, pen)) + '</h3><small>' + used + ' von ' + capacity + ' Plätzen belegt</small>' +
        (allowed ? '' : '<small>' + (used >= capacity ? 'Das Gehege ist voll.' : atAdultLimit(zoo, pen, animal) ? 'Haltungsgrenze für ' + (animal.sex === 'm' ? 'Männchen' : 'Weibchen') + ' erreicht.' : 'Das Tier kann hier derzeit nicht einziehen.') + '</small>') + '</div>' +
        '</div>' + (allowed ? '<button type="button" class="primary" data-action="place" data-id="' + animal.id +
          '" data-pen-id="' + pen.id + '">Ja, ins Gehege setzen</button>' :
          '<button type="button" class="secondary" data-open="pen" data-id="' + pen.id + '">Gehege öffnen</button>') + '</section>';
    }).join('') + '</div><button type="button" class="quiet" data-dialog-cancel>Abbrechen</button></div>';
}

function assignView(pen) {
  const { kind, capacity } = enclosureInfo(zoo, pen);
  const used = residents(zoo, pen.id).length;
  const compatible = holding().filter(animal => canAssign(zoo, animal, pen));
  const summary = '<div class="flow-summary"><strong>' + escapeText(penName(zoo, pen)) +
    '</strong><span>' + used + ' von ' + capacity + ' Plätzen belegt</span></div>';
  if (used >= capacity) return summary + '<p class="empty">Dieses Gehege hat keinen freien Platz.</p>';
  if (!compatible.length) return summary + '<p class="empty">Aktuell kann kein Tier aus dem Übergangslager hier einziehen.</p>' +
    '<button class="primary" data-open="market" data-id="' + pen.id + '">' + species[kind].name + ' kaufen</button>';
  return summary + '<p class="flow-intro">Wähle ein Tier aus dem Übergangslager.</p><div class="animal-list">' +
    compatible.map(animal => animalRow(animal, 'assign', 'Einziehen lassen', animal.id)).join('') + '</div>';
}

function standAction(kind,stand,reputation) {
  const next=offer(kind,(stand?.level??0)+1);
  if(!next)return '<p>Maximale Ausbaustufe erreicht.</p>';
  const locked=reputation<next.reputation;
  const action=stand?'stand-upgrade':'stand';
  return '<p>'+next.name+' · bis zu '+format.format(next.capacity)+' Verkäufe pro Monat · '+next.staff+' Zoogeld Personal</p>'+
    '<button type="button" class="primary wide gastronomy-build-action" data-action="'+action+'" data-kind="'+kind+
    '" data-id="'+(stand?.id??0)+'"'+(locked||zoo.cash<next.cost?' disabled':'')+'><span>'+(stand?'Ausbauen':'Bauen')+
    '</span>'+gold(next.cost)+'</button><p class="gastronomy-build-note">'+
    (locked?'Ab '+format.format(next.reputation)+' Zoo-Ansehen.':'Zu wenig Zoogeld.')+'</p>';
}

function gastronomyBuildPage() {
  const {reputation}=stats(zoo);
  const cards=Object.entries(concessions).map(([kind,info])=>{
    const stand=zoo.stands.find(s=>s.kind===kind);
    const status=stand?offer(kind,stand.level).name+' · Stufe '+stand.level+'/5':'Noch nicht gebaut';
    return woodPanel(info.label,'<div class="gastronomy-build-summary"><span class="shop-thumb">'+
      standScene(stand??{kind,id:0,level:1})+'</span><div><strong>'+status+'</strong><p>Preis '+info.price+
      ' · Wareneinsatz '+info.goods+'</p></div></div>'+standAction(kind,stand,reputation));
  }).join('');
  return '<article class="office-home gastronomy-build-page"><h1 class="page-title" tabindex="-1">Gastronomie bauen</h1>'+
    '<div class="detail-sections">'+cards+'</div></article>';
}

function gold(value) {return money(Math.round(value*100)/100,'coin',true);}
function ledgerRows(report) {
  const costs=report.costs??{feed:report.feed};
  const gross=report.tickets+report.donations+sum(report.sales)+(report.support??0);
  return [
    ['Eintritt',gold(report.tickets)],
    ...Object.entries(report.sales).map(([kind,value])=>[concessions[kind].label,gold(value)]),
    ['Spenden',gold(report.donations)],
    ...(report.support?[['Gutschriften',gold(report.support)]]:[]),
    ['Einnahmen gesamt',gold(gross)],
    ...Object.entries({personnel:'Personal',feed:'Futter',medical:'Tiermedizin',maintenance:'Instandhaltung',
      cleaning:'Reinigung',facilities:'Anlagenunterhalt',goods:'Wareneinsatz'}).map(([k,label])=>[label,gold(costs[k]??0)]),
    ['Laufende Kosten',gold(sum(costs))],['Einmalausgaben',gold(report.expenses??0)],
    ['Saldo',gold(report.net??gross-sum(costs))],
  ];
}

function financesPage() {
  const projection=stats(zoo);
  const panel=(name,data)=>woodPanel(name,'<dl>'+rows(ledgerRows(data))+'</dl>',{bodyClass:'office-finance-body'});
  return '<article class="office-home"><h1 class="page-title" tabindex="-1">Finanzen</h1>'+
    (zoo.outstanding?'<p>Offene Betriebskosten werden mit den nächsten Einnahmen verrechnet. '+gold(-cashBalance(zoo))+'</p>':'')+
    pendingPanel()+panel('Dieser Monat · bisher',zoo.ledger)+(zoo.lastLedger?panel('Vormonat',zoo.lastLedger):'')+
    woodPanel('Prognose pro Zoo-Monat','<p>Bei gleichem Bestand und ohne Einmalausgaben etwa '+gold(projection.net)+'. Wartezeiten und Spenden können den Saldo verändern.</p>')+'</article>';
}

function settingsView() {
  if(cloud)return '<div class="office-view"><button class="primary wide" data-action="update">Nach Updates suchen</button></div>';
  return '<div class="office-view"><section><h3>App</h3><button class="primary wide" data-action="update">Nach Updates suchen</button></section>' +
    '<section><h3>Spielzeit vorspulen</h3><div class="office-settings-buttons">' +
    '<button class="secondary" data-action="skip-month">1 Zoo-Monat</button>' +
    '<button class="secondary" data-action="skip-year">1 Zoo-Jahr</button></div></section>' +
    '<section><h3>Testguthaben</h3><div class="office-settings-buttons">' +
    '<button class="secondary" data-action="test-cash">+1.000 Zoogeld</button>' +
    '<button class="secondary" data-action="test-tokens">+100 Tiermünzen</button></div></section></div>';
}

// Navigation is deliberately read-only: the tutorial opens the relevant
// existing page or selection dialog, but never buys or builds for the player.
function tutorialPen() {
  const occupied = zoo.pens.filter(pen => residents(zoo, pen.id).length > 0);
  return occupied.find(pen => pen.id === activePenId) ?? occupied[0] ?? zoo.pens[0];
}

function availableTutorialSelection(id) {
  const hasWaitingAnimal = holding().some(animal => canBuildEnclosure(zoo, animal));
  if (id === 'build' && !zoo.pens.length && !hasWaitingAnimal) return 'buy';
  if (['settle', 'welfare', 'breeding'].includes(id) && !zoo.pens.length) return hasWaitingAnimal ? 'build' : 'buy';
  if (id === 'welfare' && !zoo.animals.some(animal => penById(animal.pen))) return 'settle';
  return id;
}

function navigateTutorialStep(id) {
  const pen = tutorialPen();
  if (id === 'buy') {
    marketSearch = null;
    goToPage('office', marketRoute);
  } else if (id === 'build') {
    if (!holding().some(animal => canBuildEnclosure(zoo, animal))) {
      navigateTutorialStep('buy');
      return;
    }
    goToPage('zoo');
    showView('build', null, null);
  } else if (id === 'settle') {
    if (!pen) { navigateTutorialStep('build'); return; }
    if (holding().some(animal => canAssign(zoo, animal, pen))) {
      openPen(pen.id, false, 'tiere');
      showView('assign', pen.id, null);
    } else {
      marketSearch = null;
      goToPage('office', marketRoute + '/' + pen.id);
    }
  } else if (id === 'welfare') {
    const animal = zoo.animals.find(item => item.id === activeAnimalId && penById(item.pen)) ??
      zoo.animals.find(item => penById(item.pen));
    if (!animal) { navigateTutorialStep(pen ? 'settle' : 'build'); return; }
    if (activeAnimalId !== animal.id) openAnimal(animal.id);
    else closeView();
  } else if (id === 'stand') {
    goToPage('office', gastronomyBuildRoute);
  } else if (id === 'breeding') {
    if (!pen) { navigateTutorialStep('build'); return; }
    openPen(pen.id, false, 'automatik');
  }
}

function tutorialContext(step) {
  const pen = tutorialPen();
  const shopping = officeSection() === 'tierkauf' && page === 'office';
  const dialog = modal.open ? view?.key : null;
  let text = step.explanation;
  let label = '';
  let acknowledge = false;
  switch (step.id) {
    case 'buy':
      if (!shopping || dialog) label = 'Zum Tiermarkt';
      break;
    case 'build': {
      const waiting = holding().some(animal => canBuildEnclosure(zoo, animal));
      if (!waiting && !dialog) {
        text = 'Kaufe zuerst ein Tier, für das du noch kein Gehege hast. Danach kannst du sein Gehege bauen.';
        if (!shopping) label = 'Zum Tiermarkt';
      } else if (!['build', 'build-config'].includes(dialog)) label = 'Gehege bauen';
      break;
    }
    case 'settle': {
      if (!pen) { label = 'Erst ein Gehege bauen'; break; }
      const compatible = holding().some(animal => canAssign(zoo, animal, pen));
      if (['assign', 'place'].includes(dialog)) break;
      if (compatible) {
        text = 'Ein passendes Tier wartet im Übergangslager. Wähle es aus und lass es in einen freien Platz einziehen.';
        label = 'Tier einziehen lassen';
      } else {
        const name = species[enclosureInfo(zoo, pen).kind].name;
        text = 'Kaufe ein weiteres Tier der Art ' + name + ', möglichst mit dem anderen Geschlecht. Danach kannst du es einziehen lassen.';
        if (!shopping || marketPen()?.id !== pen.id || dialog) label = 'Passendes Tier kaufen';
      }
      break;
    }
    case 'welfare':
      acknowledge = Boolean(!dialog && penById(animalById(activeAnimalId)?.pen));
      if (!acknowledge) label = 'Tierdetails ansehen';
      break;
    case 'stand':
      if (officeSection() !== 'gastronomie-bauen' || dialog) label = 'Zur Gastronomie';
      break;
    case 'breeding':
      acknowledge = Boolean(!dialog && activePenId && penSection() === 'automatik');
      if (!acknowledge) label = 'Zur Gehege-Automatik';
      break;
  }
  return { text, label, acknowledge };
}

function tutorialGuideMarkup(step) {
  const state = ensureTaskBook(zoo);
  const { text, label, acknowledge } = tutorialContext(step);
  return '<aside class="tutorial-coach" aria-label="Aktueller Tutorialschritt">' +
    '<div class="tutorial-coach-top"><span class="tutorial-label">' + chromeIcon('task-book') +
    'Tutorial · ' + (tutorialSteps.indexOf(step) + 1) + ' / ' + tutorialSteps.length + '</span>' +
    '<button type="button" class="quiet" data-tutorial-skip aria-label="Tutorial überspringen">Überspringen</button></div>' +
    '<h2>' + escapeText(step.title) + '</h2><p>' + escapeText(text) + '</p>' +
    (acknowledge ? '<button type="button" class="primary tutorial-next" data-tutorial-acknowledge="' + step.id +
      '">' + (state.completed.length === tutorialSteps.length - 1 ? 'Tutorial abschließen' : 'Weiter') + '</button>' :
      label ? '<button type="button" class="primary tutorial-next" data-tutorial-navigate="' + step.id +
      '">' + escapeText(label) + ' <span aria-hidden="true">›</span></button>' : '') + '</aside>';
}

function setTutorialGuide(container, markup) {
  if (!container) return;
  container.hidden = !markup;
  if (container.dataset.markup !== markup) {
    container.innerHTML = markup;
    container.dataset.markup = markup;
  }
}

function renderTutorialGuide() {
  const step = currentTutorialStep(zoo);
  const modalGuide = modal.querySelector('#tutorial-modal-guide');
  const relevantDialog = ['build', 'build-config', 'assign', 'place', 'animal-add'].includes(view?.key);
  setTutorialGuide(document.querySelector('#tutorial-guide'), step && !modal.open ? tutorialGuideMarkup(step) : '');
  setTutorialGuide(modalGuide, step && modal.open && relevantDialog ? tutorialGuideMarkup(step) : '');
}

function taskBookView() {
  const state = syncTutorialProgress(zoo);
  const current = currentTutorialStep(zoo);
  const tutorial = state.status === 'completed' ? '' : state.status === 'skipped' ?
    woodPanel('Tutorial', '<button type="button" class="primary" data-tutorial-resume>Tutorial fortsetzen</button>') :
    woodPanel('Tutorial',
      '<progress class="task-book-progress" max="' + tutorialSteps.length + '" value="' +
      state.completed.length + '" aria-label="Tutorialfortschritt"></progress><ul class="task-book-steps">' +
      tutorialSteps.map(step => {
        const complete = state.completed.includes(step.id);
        return '<li><button type="button" class="task-book-step" ' +
          (complete ? 'data-tutorial-read="' + step.id + '" data-done' :
            'data-tutorial-select="' + step.id + '"' + (current?.id === step.id ? ' data-current aria-current="step"' : '')) +
          '><span class="step-status" aria-hidden="true">' + (complete ? '✓' : current?.id === step.id ? '›' : '') +
          '</span><span>' + escapeText(step.title) + (complete ? '<span class="sr-only"> – erledigt, Erklärung nachlesen</span>' : '') +
          '</span>' + chromeIcon('map-chevron') + '</button></li>';
      }).join('') + '</ul><div class="task-book-footer"><button type="button" class="quiet" data-tutorial-skip>Überspringen</button></div>',
    { detail: '<small>' + state.completed.length + ' / ' + tutorialSteps.length + '</small>' });
  // The groups are data-driven; additional recurring groups and their
  // reward rules can be added during balancing, without changing the guide.
  const tasks = taskGroups.map(group => woodPanel(group.title,
    group.tasks.length ? '<ul class="task-book-steps">' +
      group.tasks.map(task => '<li>' + escapeText(task.title) + '</li>').join('') + '</ul>' :
      '<p class="task-book-empty">Noch keine Aufgaben verfügbar.</p>')).join('');
  return '<div class="task-book">' + tutorial + tasks +
    '<button type="button" class="quiet" data-open="faq">Spielanleitung im FAQ nachlesen</button></div>';
}

function tutorialFaqPanel() {
  return woodPanel('Erste Schritte', '<div class="faq-questions">' + tutorialSteps.map(step =>
    '<details class="faq-question" data-tutorial-faq="' + step.id + '"><summary><span>' + escapeText(step.title) +
    '</span>' + chromeIcon('map-chevron') + '</summary><div class="faq-answer"><p>' + escapeText(step.explanation) +
    '</p><p>' + escapeText(step.faq) + '</p><button type="button" class="primary" data-tutorial-navigate="' +
    step.id + '">Im Spiel ansehen</button></div></details>').join('') + '</div>');
}

function openTutorialFaq(id) {
  goToPage('office', faqRoute);
  const details = app.querySelector('[data-tutorial-faq="' + id + '"]');
  if (details) {
    details.open = true;
    details.scrollIntoView({ block: 'center' });
    details.querySelector('summary')?.focus({ preventScroll: true });
  }
}

function faqPage() {
  const sections = [
    ['Zucht und Nachwuchs', [
      ['Wie bekomme ich Nachwuchs?', '<ul>' +
        '<li>Ein erwachsenes Männchen und ein zuchtbereites erwachsenes Weibchen im selben Gehege</li>' +
        '<li>Die Fruchtbarkeit des Männchens bestimmt die Anzahl der Versuche. Zuerst werden verschiedene geeignete Weibchen berücksichtigt. Nach einem Fehlschlag ist ein weiterer Versuch beim selben Weibchen möglich.</li>' +
        '<li>„Zucht pausieren“ muss unter Automatik ausgeschaltet sein.</li></ul>' +
        '<p>Eltern und ihre Nachkommen sowie Geschwister und Halbgeschwister können sich nicht paaren.</p>'],
      ['Warum wird mein Weibchen nicht trächtig?', '<p>Zuchtversuche laufen automatisch in Abständen, die von der Tierart abhängen. ' +
        'Jeder Versuch hat eine Erfolgswahrscheinlichkeit. Nach einer Geburt legt das Weibchen eine artspezifische Zuchtpause ein.</p>' +
        '<p>In den Tierdetails siehst du den aktuellen Status und bei Trächtigkeit oder Zuchtpause die verbleibende Zeit.</p>'],
      ['Was kostet die Auswilderung?', '<p>Im Tier-Wiki stehen die Kosten je Art. Jungtiere kosten die Hälfte des Erwachsenenpreises, Senioren ein Fünftel. Die Reserve gilt nur für die Automatik.</p>'],
      ['Wie schütze ich Zuchttiere?', '<p>Unter Gehege → Automatik legst du getrennte Grenzen für normale Jungtiere und Albinos fest. Ab der Grenze bleibt das Tier. „Alle Albinos behalten“ hat Vorrang. Senioren können auf einen passenden, nicht verwandten Nachfolger warten. Offene Vorgänge findest du im Übergangslager und in den Finanzen.</p>'],
      ['Was passiert bei einer Geburt im vollen Gehege?', '<p>Die freiwillige Auswilderung prüft neue Jungtiere zuerst. Verbleibende Jungtiere belegen freie Plätze. Alle weiteren ziehen ins Übergangslager. Unter Automatik kannst du mit „Zucht pausieren“ neue Versuche verhindern. Bestehende Trächtigkeiten laufen weiter.</p>'],
      ['Wie erhöhe ich die Zuchtchance?', '<p>Schalte im Büro die Forschungsstation für einmalig ' +
        format.format(researchStationCost) + ' Zoogeld frei. Jedes abgeschlossene Projekt erhöht die Chance der Art dauerhaft um einen Prozentpunkt bis zu ihrem Höchstwert.</p>' +
        '<p>Jede weitere Stufe kostet zusätzlich 25 % des ersten Artpreises. Für die Forschung muss mindestens ein ausgewachsenes Tier der Art im Gehege leben.</p>' +
        '<button type="button" class="primary" data-open="research-station">Zur Forschungsstation</button>'],
    ]],
    ['Tierhaltung und Aufzucht', [
      ['Welche Haltungsgrenzen gelten?', '<p>Das Wiki zeigt die Höchstzahlen für ausgewachsene Männchen und Weibchen einschließlich Senioren. Ein festes Verhältnis gibt es nicht. Jungtiere brauchen nur einen Platz. Beim Erwachsenwerden ziehen sie ins Lager, falls ihre Grenze erreicht ist.</p>' +
        '<button type="button" class="primary" data-page="wiki">Zum Tier-Wiki</button>'],
      ['Was ist der Unterschied zwischen Übergangslager und Aufzuchtstation?', '<p>Im Übergangslager pausiert das Alter. ' +
        'Der Bau kostet 5.000 Zoogeld inklusive eines Platzes. Du kannst einzeln auf bis zu ' + nurseryCapacity + ' Plätze erweitern. Hier wachsen Jungtiere weiter. Sobald sie erwachsen sind, kehren sie automatisch ins Übergangslager zurück.</p>' +
        '<button type="button" class="primary" data-open="nursery">Zur Aufzuchtstation</button>'],
    ]],
    ['Spielalltag', [
      ['Wie viele Tiere kann ich pro Tag kaufen?', '<p>Du kannst insgesamt ' + dailyPurchaseLimit +
        ' Tiere pro Art und Tag kaufen. Männchen und Weibchen teilen sich das Limit. Um 00:00 Uhr wird es aufgefüllt.</p>'],
      ['Wann steht die Körpergröße fest?', '<p>Beim Erwachsenwerden wird die Länge einmal auf 0,1 cm genau bestimmt. Ein hohes Größengen macht große Tiere wahrscheinlicher. Vererbt wird das Gen, die gemessene Länge gilt nur für dieses Tier. Deinen Rekord findest du im Tier-Wiki im Bereich „Zoo“.</p>'],
      ['Wie entsteht das Ansehen?', '<p>Bei 25 % Charisma gilt der Basiswert. Je fünf Genpunkte mehr steigt das Ansehen um 1 %. Charisma und Größe tragen jeweils −5 % bis +15 % bei. Jungtiere haben keinen Größenbonus. Beide Werte werden addiert, danach erhalten Albinos 50 % zusätzlich.</p><p>Nur Tiere im Gehege zählen für das Zoo-Ansehen. Dieses beeinflusst Besucher und Spenden. Lebensdauer und Fruchtbarkeit wirken sich darauf nicht direkt aus.</p>'],
      ['Wie werden Gene vererbt?', '<p>Für jedes der vier Gene zählt der gerundete Mittelwert beider Eltern. Kleine Abweichungen sind häufiger als große. Ab 80 % werden Verbesserungen seltener. Selbst zwei perfekte Eltern garantieren keine perfekten Gene.</p><p>Die Fellfarbe wird unabhängig davon für jedes Jungtier bestimmt. Für Albinos gelten dieselben Genregeln.</p>'],
      ['Wie wirkt Fruchtbarkeit?', '<p>Beim Männchen kommen zum Gen 50 Prozentpunkte hinzu. 80 % ergeben einen sicheren Versuch und 30 % Chance auf einen zweiten. Beim Weibchen ändert sich die Schwangerschaftschance relativ um bis zu ±25 %. 80 % erhöhen eine Basis von 10 % auf 11,5 %.</p><p>Mit besserer Lebensdauer bleibt ein Tier länger zuchtfähig. Die Gene ändern die Albino-Chance je Jungtier nicht.</p>'],
      ['Wie entstehen Albinos?', '<p>Tiere aus dem Offline-Markt sind bestätigte Nichtträger. Zwei Nichtträger bekommen mit 5 % Chance einen Träger. Mit einem Träger sind es 25 %, mit einem Albino 50 %. Sobald ein Elternteil kein Träger und kein Albino ist, sind sichtbare Albinos ausgeschlossen.</p>' +
        '<p>Je Jungtier wird einzeln gewürfelt. Zwei Träger haben 10 % Albino-Chance, Träger mit Albino 20 %, zwei Albinos 30 %. Alle anderen Jungen aus zwei Albinos sind bestätigte Träger.</p>'],
      ['Was verrät die Genanalyse?', '<p>Die Forschungsstation bestimmt einmalig für Zoogeld, ob ein Tier die Anlage trägt. Der Befund bleibt gespeichert. Nach der Geburt eines Albinos sind seine Eltern automatisch bekannt. Bei allen anderen unklaren Fällen steht „Unbekannt“.</p><button class="primary" data-open="research-station">Zur Forschungsstation</button>'],
      ['Was passiert, wenn ich länger nicht spiele?', '<p>Dein Zoo läuft bis zu 24 Stunden weiter. Danach beginnt die Winterpause, bis du wieder spielst.</p>' +
        '<p>Welche Todesfälle, Geburten und Trächtigkeiten du bei der Rückkehr im Bericht siehst, stellst du je Gehege unter <strong>Automatik</strong> ein.</p>'],
    ]],
  ];
  const panels = sections.map(([title, questions]) => woodPanel(title, '<div class="faq-questions">' +
    questions.map(([question, answer]) => '<details class="faq-question"><summary><span>' + question +
      '</span>' + chromeIcon('map-chevron') + '</summary><div class="faq-answer">' + answer + '</div></details>').join('') +
    '</div>')).join('');
  return '<article class="office-home faq-page"><h1 class="page-title" tabindex="-1">FAQ</h1>' +
    '<div class="detail-sections">' + tutorialFaqPanel() + panels + '</div></article>';
}

function researchUnlockPanel() {
  const shortfall = Math.max(0, Math.ceil(researchStationCost - zoo.cash));
  return '<div class="wood-dialog-panel">' +
    '<p>Forschungsstation jetzt für einmalig ' + format.format(researchStationCost) + ' Zoogeld freischalten?</p>' +
    '<button type="button" class="primary wide" data-action="unlock-research"' + (shortfall ? ' disabled' : '') +
    '><span>Jetzt freischalten</span>' + money(researchStationCost, 'coin', true) + '</button>' +
    (shortfall ? '<p class="research-unlock-shortfall">Dir fehlen ' + format.format(shortfall) + ' Zoogeld.</p>' : '') + '</div>';
}

function researchStationPage() {
  const content = zoo.research.unlocked ? wikiSpecies.map(([kind, info]) => {
    const pen = zoo.pens.find(pen => enclosureInfo(zoo, pen).kind === kind);
    return woodPanel(info.name, researchProjectPanel(pen, kind));
  }).join('') : woodPanel('Zuchtforschung',
    '<p>Jedes abgeschlossene Forschungsprojekt erhöht die Zuchtchance einer Tierart dauerhaft um einen Prozentpunkt. Die Kosten steigen pro Stufe um 25 % des ersten Artpreises. Verschiedene Arten lassen sich parallel erforschen.</p>' +
    '<div class="detail-actions"><button class="primary" data-open="research-unlock">Forschungsstation freischalten</button></div>');
  const unknown = zoo.animals.filter(a => traitStatus(a) === 'unknown');
  const lab = woodPanel('Genanalyse', '<p>Der Befund bleibt beim Tier. Käufe im Offline-Markt sind immer Nichtträger.</p>' +
    (zoo.research.unlocked ? (unknown.length ? unknown.map(a =>
      '<div class="detail-actions"><button class="secondary" data-open="animal" data-id="' + a.id + '">' +
      escapeText(a.name) + '</button>' + analysisButton(a) + '</div>').join('') :
      '<p>Alle Befunde sind bekannt.</p>') : '<p>Schalte die Station für die Analyse frei.</p>'));
  return '<article class="office-home research-station"><h1 class="page-title" tabindex="-1">Forschungsstation</h1>' +
    '<div class="detail-sections">' + lab + content + '</div></article>';
}

const recordNumber = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const lengthFormat = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const formatBodyLength = cm => cm == null ? 'Im Wachstum' : lengthFormat.format(cm) + ' cm';

const diaryYear = () => Math.floor(zoo.time / MONTH / 12);

function diaryYearCard(year) {
  return '<details class="diary-year wood-panel" data-diary-year="' + year + '">' +
    '<summary class="wood-panel-heading">Jahr ' + format.format(year + 1) + '</summary>' +
    '<div class="wood-panel-body diary-months"></div></details>';
}

function diaryPage() {
  const year = diaryYear();
  return '<article class="office-home diary-page"><h1 class="page-title" tabindex="-1">Zoo-Tagebuch</h1>' +
    '<div class="diary-years">' +
    Array.from({ length: year + 1 }, (_, index) => diaryYearCard(year - index)).join('') + '</div></article>';
}

function updateDiaryYear(card) {
  const body = card.querySelector('.diary-months');
  const firstMonth = Number(card.dataset.diaryYear) * 12;
  const months = Array.from({ length: 12 }, (_, index) => (zoo.diary[firstMonth + index] ?? [])
    .filter(({ type }) => type === 'birth' || type === 'death' || type === 'release')
    .sort((a, b) => a.time - b.time)
    .map(({ type, message }) => type === 'birth' ? message.replace(/ · \d+ im Übergangslager(?=\.?$)/, '') : message));
  const content = JSON.stringify(months);
  if (body.dataset.content === content) return;
  body.dataset.content = content;
  body.innerHTML = months.map((entries, index) => '<section><h2>Monat ' + (index + 1) + '</h2>' +
    (entries.length ? '<ul>' + entries.map(message => '<li>' + escapeText(message) + '</li>').join('') + '</ul>' :
      '<p>Keine Einträge</p>') + '</section>').join('');
}

function updateDiary() {
  const years = app.querySelector('.diary-years');
  const year = diaryYear();
  for (let next = Number(years.firstElementChild.dataset.diaryYear) + 1; next <= year; next++) {
    years.insertAdjacentHTML('afterbegin', diaryYearCard(next));
  }
  for (const card of years.querySelectorAll('details[open]')) updateDiaryYear(card);
}

app.addEventListener('toggle', event => {
  const card = event.target;
  if (card.matches('.diary-year[open]')) updateDiaryYear(card);
}, true);


function releaseBreakdown(animals) {
  const groups=new Map();
  for(const a of animals){
    const stage=lifeStage(zoo,a);
    const unit=releaseCost(a.kind,stage);
    const key=species[a.kind].name+' · '+stage;
    const entry=groups.get(key)??{count:0,unit};
    entry.count++;
    groups.set(key,entry);
  }
  return [...groups].map(([label,{count,unit}])=>[label,count+' × '+format.format(unit)+' Zoogeld']);
}

const confirmedActions = new Set(['analyze', 'demolish', 'release-holding', 'release', 'return']);

function actionConfirmation(action, id) {
  const animal = animalById(id);
  if (action === 'demolish') {
    const pen = penById(id);
    if (!pen || residents(zoo, id).length) return null;
    return { action, id, label: 'Gehege abreißen', prompt: penName(zoo, pen) + ' abreißen?',
      note: 'Der Baupreis wird nicht erstattet.' };
  }
  if (action === 'release-holding') {
    const { animals, cost, tokens } = holdingReleaseQuote();
    if (!animals.length || zoo.cash < cost) return null;
    return { action, id, label: 'Auswahl auswildern', prompt: holdingCount(animals.length) + ' dauerhaft auswildern?',
      ids: animals.map(item => item.id), breakdown:releaseBreakdown(animals), cost, tokens,
      ...(animals.some(a=>a.pendingRelease)?{note:'Die Auswahl enthält vorgemerkte Tiere. Manuelles Auswildern verwendet keine Reserve.'}:{}) };
  }
  if (!animal) return null;
  if (action === 'analyze') {
    const cost = genetics[animal.kind].analysis;
    if (!zoo.research.unlocked || traitStatus(animal) !== 'unknown' || zoo.cash < cost) return null;
    return {action, id, cost, label: 'Genanalyse starten', prompt: animal.name + ' auf die Albino-Anlage testen?',
      note: 'Du erhältst sofort einen dauerhaften Befund.'};
  }
  if (action === 'return') {
    return animal.bred ? null : { action, id, label: 'Tier zurückgeben',
      prompt: animal.name + ' an die Tiervermittlung zurückgeben?', tokens: species[animal.kind].price };
  }
  const { cost, tokens } = releaseReward(zoo, animal);
  if (zoo.cash < cost) return null;
  return { action, id, label: 'Tier auswildern', prompt: animal.name + ' dauerhaft auswildern?', breakdown:releaseBreakdown([animal]), cost,
    ...(animal.bred ? { tokens } : { note: 'Gekaufte Tiere bringen beim Auswildern keine Belohnung.' }) };
}

function confirmationView({ action, id, label, prompt, note, cost, tokens, breakdown=[] }) {
  const values = [
    ...breakdown,
    ...(cost === undefined ? [] : [['Kosten', money(cost, 'coin', true) + ' Zoogeld']]),
    ...(tokens === undefined ? [] : [[action === 'return' ? 'Erstattung' : 'Belohnung', money(tokens, 'token', true) + ' Tiermünzen']]),
  ];
  return '<div class="wood-dialog-panel"><p><strong>' + escapeText(prompt) + '</strong></p>' +
    (note ? '<p>' + escapeText(note) + '</p>' : '') + (values.length ? '<dl>' + rows(values) + '</dl>' : '') +
    '<button type="button" class="primary" data-confirm data-action="' + action + '"' +
    (id === null ? '' : ' data-id="' + id + '"') + '>' + label + '</button>' +
    '<button type="button" class="quiet" data-dialog-cancel>Abbrechen</button></div>';
}

function returnReportView(report) {
  const duration = ms => ms < 60000 ? 'Unter 1 Minute' : realDuration(Math.floor(ms / 60000) * 60000);
  const earnings=[
    ...(report.entries===undefined?[]:[['Eintritte',format.format(report.entries)]]),
    ...ledgerRows(report),
  ];
  return '<div class="return-report enclosure-world"><section class="return-duration">' + chromeIcon('calendar') +
    '<dl>' + rows([['Abwesend', duration(report.elapsed)],
      ...(report.elapsed > report.simulated ? [['Zoo in Betrieb', duration(report.simulated)],
        ['Winterpause', duration(report.elapsed - report.simulated)]] : [])]) + '</dl></section>' +
    woodPanel('Einnahmen und Ausgaben', '<dl>' + rows(earnings) + '</dl>', { heading: 'h3', bodyClass: 'return-finances' }) +
    (pendingReleases(zoo).length?'<p>Offene Auswilderungen im Übergangslager prüfen · '+pendingReleases(zoo).length+'</p>':'')+
    '<a class="return-diary-link" href="' + diaryRoute + '">' + chromeIcon('diary') + 'Zum Zoo-Tagebuch</a>' +
    '<button type="button" class="primary" data-acknowledge-return>Zum Spiel</button></div>';
}

function showReturnReport(report) {
  if (report) showView('return-report', report, view?.key === 'return-report' ? view.back : view);
}

function acknowledgeReturnReport() {
  syncTime();
  delete zoo.pendingReturnReport;
  save();
  backView();
}

function dialogButtonFocus() {
  const active = document.activeElement;
  const { nurseryKind, action, id } = active.dataset;
  if (nurseryKind) return { nurseryKind };
  if (view?.key === 'nursery-animals' && action === 'raise') return { animalId: id };
  return { index: [...modal.querySelectorAll('button')].indexOf(active) };
}

function restoreDialogButton(focus) {
  if (!focus) return;
  const buttons = [...modal.querySelectorAll('button')];
  const target = focus.nurseryKind ? buttons.find(button => button.dataset.nurseryKind === focus.nurseryKind) :
    focus.animalId ? buttons.find(button => button.dataset.action === 'raise' && button.dataset.id === focus.animalId) :
      buttons[focus.index];
  target?.focus({ preventScroll: true });
}

const dialogViewsWithOwnLayout = new Set([
  'return-report', 'entrance-design', 'stand-design', 'place', 'research-unlock', 'automation-info', 'confirm-action', 'task-book',
]);

function showView(key, id = null, back = view) {
  const pen = penById(id);
  const animal = animalById(id);
  const stand = standById(id);
  const views = {
    'return-report': ['Willkommen zurück!', () => returnReportView(id)],
    'confirm-action': [id?.label, () => confirmationView(id)],
    'automation-info': [penById(activePenId) && penSection() === 'automatik' && automationRules[id - 1]?.label,
      () => automationInfo(automationRules[id - 1])],
    'entrance-design': ['Kassendesign auswählen', entranceDesignView],
    'stand-design': [stand && 'Design auswählen', () => standDesignView(stand)],
    build: ['Neues Gehege', buildView],
    'build-config': [canBuildEnclosure(zoo, animal) && species[animal.kind].enclosureName, () => configView(animal)],
    'animal-add': [pen && 'Tier hinzufügen', () => animalAddView(pen)],
    assign: [pen && 'Tiere zuweisen', () => assignView(pen)],
    'nursery-species': [officeSection() === 'aufzuchtstation' && Number.isInteger(id) && id >= 0 &&
      id < zoo.nurseryPlaces && 'Jungtier aufnehmen', () => nurseryPicker(id)],
    'nursery-animals': [officeSection() === 'aufzuchtstation' && species[id?.kind]?.name,
      () => nurseryPicker(id.slot, id.kind)],
    place: [isInHolding(animal) && 'Tier ins Gehege setzen', () => placeView(animal)],
    visitors: ['Besucher', visitorsView],
    'task-book': ['Aufgabenbuch', taskBookView],
    settings: ['Einstellungen', settingsView],
    'research-unlock': [!zoo.research.unlocked && 'Forschungsstation freischalten', researchUnlockPanel],
  };
  const [title, content] = views[key] ?? [];
  if (!title && key === 'build-config' && view) {
    updateView();
    toast('Für dieses Tier kann gerade kein Gehege gebaut werden.');
    return;
  }
  if (!title) return closeView();
  const wasOpen = modal.open;
  if (!wasOpen) dialogTrigger = document.activeElement;
  if (view && back === view) {
    view.buttonFocus = dialogButtonFocus();
  }
  view = { key, id, back };
  const showHeaderControls = key !== 'return-report';
  const body = content();
  modal.innerHTML = '<div class="dialog-head' + (showHeaderControls ? '' : ' return-report-heading') + '">' +
    (showHeaderControls && back ? '<button class="close back" data-back aria-label="Zurück">‹</button>' : '') +
    '<h2 id="dialog-title" tabindex="-1">' + title + '</h2>' +
    (showHeaderControls ? '<button class="close" data-close aria-label="Schließen">×</button>' : '') +
    '</div><div class="dialog-notice" role="status"></div><div id="tutorial-modal-guide" hidden></div>' +
    (dialogViewsWithOwnLayout.has(key) ? body : '<div class="wood-dialog-panel">' + body + '</div>');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  const form = modal.querySelector('#config');
  if (form) updateConfig(form);
  renderTutorialGuide();
  modal.querySelector('#dialog-title')?.focus({ preventScroll: true });
}

function closeView() {
  view = null;
  if (modal.open) modal.close();
  renderTutorialGuide();
}

function backView() {
  if (!view?.back) return closeView();
  const { key, id, back, buttonFocus } = view.back;
  showView(key, id, back);
  restoreDialogButton(buttonFocus);
}

function updateView() {
  if (!view) return;
  const { key, id, back } = view;
  const scroll = modal.scrollTop;
  const buttonFocus = dialogButtonFocus();
  showView(key, id, back);
  modal.scrollTop = scroll;
  restoreDialogButton(buttonFocus);
}

modal.addEventListener('close', () => {
  if (modal.open) return;
  view = null;
  renderTutorialGuide();
  const trigger = dialogTrigger;
  dialogTrigger = null;
  if (document.activeElement !== document.body) return;
  const slot = trigger?.dataset.nurserySlot;
  const target = trigger?.isConnected ? trigger :
    slot === undefined ? null : app.querySelector('[data-nursery-slot="' + slot + '"]');
  target?.focus({ preventScroll: true });
});
modal.addEventListener('click', event => {
  if (!event.target.closest('.return-diary-link') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  acknowledgeReturnReport();
  goToPage('office', diaryRoute);
});
modal.addEventListener('cancel', event => {
  if (view?.key === 'return-report') {
    event.preventDefault();
    acknowledgeReturnReport();
    return;
  }
  if (!view?.back) return;
  event.preventDefault();
  backView();
});
modal.addEventListener('submit', async event => {
  if (event.target.id !== 'config') return;
  event.preventDefault();
  syncTime();
  const { id } = view;
  if(cloud&&!await submitCloud('build',{animalId:animalById(id)?.globalId}))return;
  const pen = cloud?penById(animalById(id).pen):buildEnclosure(zoo, id);
  if (!pen) {
    updateConfig(event.target);
    if (event.target.isConnected) toast('Prüfe das verfügbare Zoogeld.');
    return;
  }
  save();
  openPen(pen.id);
  toast(animalById(id).name + ' ist ins neue Gehege eingezogen.');
});

function runAction(data) {
  const id = Number(data.id);
  switch (data.action) {
    case 'test-cash':
      credit(zoo,1000);
      return '1.000 Zoogeld hinzugefügt.';
    case 'test-tokens':
      zoo.tokens += 100;
      return '100 Tiermünzen hinzugefügt.';
    case 'demolish': return demolish(zoo, id) && 'Gehege abgerissen.';
    case 'skip-month':
      advance(zoo, MONTH);
      return 'Ein Zoo-Monat ist vergangen.';
    case 'skip-year':
      advance(zoo, DAY);
      return 'Ein Zoo-Jahr ist vergangen.';
    case 'entrance-design':
      if (!Object.hasOwn(entranceDesigns, data.design)) return false;
      zoo.entranceDesign = data.design;
      return 'Kassendesign übernommen.';
    case 'stand-design': {
      const stand = standById(id);
      if (!stand || !Object.hasOwn(standDesigns[stand.kind], data.design)) return false;
      stand.design = data.design;
      return 'Design übernommen.';
    }
    case 'stand-upgrade': return upgradeStand(zoo,id) && 'Verkaufsstelle ausgebaut.';
    case 'stand': return buildStand(zoo, data.kind) && 'Stand eröffnet.';
    case 'buy': return buy(zoo, data.kind, data.sex) && 'Tier wartet im Übergangslager.';
    case 'assign': return assign(zoo, id, view?.id) && 'Das Tier ist eingezogen.';
    case 'place':
      syncTime();
      return assign(zoo, id, Number(data.penId)) && 'Das Tier ist eingezogen.';
    case 'nursery-expand': return expandNursery(zoo,id) && 'Aufzuchtplatz freigeschaltet.';
    case 'raise': return moveToNursery(zoo, id, data.nurserySlot === undefined ? undefined : Number(data.nurserySlot)) &&
      'Tier ist in der Aufzuchtstation.';
    case 'move': return moveToHolding(zoo, id) && 'Tier ist im Übergangslager.';
    case 'retry-release': {
      syncTime();
      if(retryRelease(zoo,id))return 'Tier ausgewildert.';
      return animalById(id)?.pendingRelease?.reason??'Vormerkung aufgehoben. Tier oder Regeln haben sich geändert.';
    }
    case 'cancel-release': return cancelRelease(zoo,id) && 'Vormerkung storniert.';
    case 'release-holding': {
      const { animals, cost } = holdingReleaseQuote();
      if (!animals.length || zoo.cash < cost) return false;
      for (const selected of animals) release(zoo, selected.id);
      holdingSelection.clear();
      return holdingCount(animals.length) + ' ausgewildert.';
    }
    case 'release': return release(zoo, id) && 'Tier ausgewildert.';
    case 'return': return returnAnimal(zoo, id) && 'Tier zurückgegeben.';
    case 'breeding-automation': {
      const pen = penById(id);
      if (!setBreedingAutomation(pen, data.setting)) return false;
      if (data.setting === 'breedingPaused') return pen.breedingPaused ? 'Zucht pausiert.' : 'Zucht wieder aktiv.';
      return 'Automatik angepasst.';
    }
    case 'enclosure-upgrade': return upgradeEnclosure(zoo, id) && 'Ein Tierplatz freigeschaltet.';
    case 'analyze': return analyzeAnimal(zoo,id) && animalById(id).name + ' · ' + traitLabel(animalById(id));
    case 'unlock-research': return unlockResearch(zoo) && 'Forschungsstation freigeschaltet.';
    case 'start-breeding-research': return startBreedingResearch(zoo, penById(id)) && 'Forschungsprojekt gestartet.';
    default: return false;
  }
}

document.addEventListener('click', async event => {
  if(cloudBusy)return;
  const button = event.target.closest('button');
  if (!button || button.type === 'submit' && button.form) return;
  const data = button.dataset;
  if (data.tutorialSkip !== undefined || data.tutorialResume !== undefined ||
      data.tutorialSelect || data.tutorialRead || data.tutorialNavigate || data.tutorialAcknowledge) {
    syncTime();
    if (data.tutorialSkip !== undefined) {
      if(cloud){if(!await submitCloud('tutorial-skip'))return;}
      else skipTutorial(zoo);
      save();
      if (view?.key === 'task-book') updateView();
      else renderTutorialGuide();
    } else if (data.tutorialRead && tutorialStep(data.tutorialRead)) {
      openTutorialFaq(data.tutorialRead);
    } else if (data.tutorialResume !== undefined || data.tutorialSelect) {
      const selection=availableTutorialSelection(data.tutorialSelect)??null;
      if(cloud&&!await submitCloud('tutorial-select',{step:selection}))return;
      const step = cloud?currentTutorialStep(zoo):activateTutorial(zoo,selection);
      save();
      closeView();
      if (step) navigateTutorialStep(step.id);
    } else if (data.tutorialNavigate && tutorialStep(data.tutorialNavigate)) {
      navigateTutorialStep(data.tutorialNavigate);
    } else if (data.tutorialAcknowledge) {
      const step = currentTutorialStep(zoo);
      if (step?.id === data.tutorialAcknowledge && tutorialContext(step).acknowledge) {
        if(cloud){if(!await submitCloud('tutorial-read',{step:step.id}))return;}
        else acknowledgeTutorialStep(zoo, step.id);
        save();
        renderTutorialGuide();
        if (ensureTaskBook(zoo).status === 'completed') toast('Tutorial abgeschlossen. Du kannst alle Erklärungen im FAQ nachlesen.');
      }
    }
    return;
  }
  if (data.holdingClear !== undefined) {
    holdingSelection.clear();
    for (const checkbox of app.querySelectorAll('[data-holding-select]')) {
      checkbox.checked = false;
    }
    updateHoldingRelease();
    app.querySelector('h1')?.focus({ preventScroll: true });
    return;
  }
  if (data.zooJump !== undefined) {
    if (!button.closest('.pixel-zoo')) {
      syncTime();
      goToPage('zoo');
    }
    const scroll = app.querySelector('.pixel-scroll');
    const target = data.zooJump === 'entrance' ? scroll?.querySelector('.pixel-entrance') :
      [...(scroll?.querySelectorAll('[data-visitor-type]') ?? [])].find(panel => panel.dataset.id === data.zooJump);
    if (target) {
      scroll.scrollLeft = target.offsetLeft - (scroll.clientWidth - target.offsetWidth) / 2;
      target.focus({ preventScroll: true });
    }
    return;
  }
  if (page === 'wiki') {
    if (data.wikiKind) {
      wikiState.kind = data.wikiKind;
      wikiState.tab = 'care';
      renderPage();
      window.scrollTo(0, 0);
      app.querySelector('#wiki-title')?.focus({ preventScroll: true });
      return;
    }
    if (data.wikiTab) {
      setWikiTab(data.wikiTab);
      return;
    }
    if (data.wikiBack !== undefined) {
      const previous = wikiState.kind;
      wikiState.kind = null;
      renderPage();
      app.querySelector('[data-wiki-kind="' + previous + '"]')?.focus();
      return;
    }
  }
  syncTime();
  if ((data.standBack !== undefined || data.penBack !== undefined) && window.history.state?.directoryBack) {
    window.history.back();
  } else if (data.standBack !== undefined) {
    activeStandId = null;
    window.history.replaceState({page:'zoo'}, '', window.location.pathname + window.location.search);
    showDetail();
  } else if (data.open === 'stand-detail') {
    openStand(Number(data.id));
  } else if (data.penBack !== undefined) {
    clearPenRoute();
    renderPage();
    window.scrollTo(0, 0);
  } else if (data.penSection && activePenId && Object.hasOwn(penSections, data.penSection)) {
    openPen(activePenId, false, data.penSection);
  } else if (data.penOverview !== undefined && activePenId) {
    if (window.history.state?.penSectionEntry) window.history.back();
    else openPen(activePenId, true);
  } else if (data.animalBoardBack !== undefined) {
    window.history.back();
  } else if (data.animalBack !== undefined) {
    leaveAnimal(animalById(activeAnimalId));
  } else if (data.open === 'animal') {
    openAnimal(Number(data.id));
  } else if (data.open === 'pen') {
    openPen(Number(data.id));
  } else if (data.page) {
    goToPage(data.page);
  } else if (data.open?.startsWith('zoo-management-')) {
    const slug = data.open.slice('zoo-management-'.length);
    if (Object.hasOwn(managementPages, slug)) goToPage('office', managementRoute + '/' + slug);
  } else if (data.open === 'zoo-layout') {
    goToPage('office', '#buero/aufbau');
  } else if (data.open === 'zoo-gastronomy-build') {
    goToPage('office', gastronomyBuildRoute);
  } else if (data.open === 'account') {
    goToPage('office', accountRoute);
  } else if (data.open === 'faq') {
    goToPage('office', faqRoute);
  } else if (data.open === 'finances') {
    goToPage('office', '#buero/finanzen');
  } else if (data.open === 'diary') {
    goToPage('office', diaryRoute);
  } else if (data.open === 'research-station') {
    goToPage('office', '#buero/forschung');
  } else if (data.open === 'holding') {
    goToPage('office', holdingRoute);
  } else if (data.holdingBack !== undefined && holdingKind()) {
    if (window.history.state?.holdingEntry) window.history.back();
    else goToPage('office', holdingRoute);
  } else if (Object.hasOwn(species, data.holdingKind)) {
    goToPage('office', holdingSpeciesRoute(data.holdingKind), {
      holdingEntry: window.location.hash === holdingRoute, animalBoardEntry: view?.key === 'animal-add',
    });
  } else if (data.open === 'nursery') {
    goToPage('office', nurseryRoute);
  } else if (data.nurseryKind && view?.key === 'nursery-species') {
    showView('nursery-animals', { slot: view.id, kind: data.nurseryKind });
  } else if (data.open === 'market') {
    marketSearch = null;
    const pen = penById(Number(data.id));
    goToPage('office', marketRoute + (pen ? '/' + pen.id : ''), { animalBoardEntry: view?.key === 'animal-add' });
  } else if (data.open) {
    showView(data.open, data.id === undefined ? null : Number(data.id));
  } else if (data.acknowledgeReturn !== undefined && view?.key === 'return-report') {
    acknowledgeReturnReport();
  } else if (data.close !== undefined) {
    closeView();
  } else if (data.dialogCancel !== undefined) {
    backView();
  } else if (data.back !== undefined && view?.back) {
    backView();
  } else if (data.action) {
    if (data.action === 'update') {
      checkForUpdate(button);
      return;
    }
    if (confirmedActions.has(data.action)) {
      syncTime();
      const id = data.id === undefined ? null : Number(data.id);
      const confirmation = actionConfirmation(data.action, id);
      if (!confirmation) {
        if (view?.key === 'confirm-action') backView();
        renderPage();
        toast('Die Aktion ist gerade nicht möglich. Prüfe, ob die Voraussetzungen noch erfüllt sind.');
        return;
      }
      if (data.confirm === undefined) {
        showView('confirm-action', confirmation);
        return;
      }
      if (view?.key !== 'confirm-action' || !modal.contains(button)) return;
      if (JSON.stringify(confirmation) !== JSON.stringify(view.id)) {
        showView('confirm-action', confirmation, view.back);
        toast('Die Angaben haben sich geändert. Prüfe die neue Auswahl.');
        return;
      }
    }
    const removedAnimal = ['release', 'return'].includes(data.action) ? animalById(Number(data.id)) : null;
    let message;
    if(cloud){
      const command=buttonCommand(zoo,data,view?.id,holdingReleaseQuote);
      if(!command||!await submitCloud(...command))return;
      if(data.action==='release-holding')holdingSelection.clear();
      message=data.action==='buy'?'Tier wartet im Übergangslager.':
        data.action==='analyze'?traitLabel(animalById(Number(data.id))):'Gespeichert.';
    }else message=runAction(data);
    if (!message) {
      if (data.action === 'raise' && view?.key === 'nursery-animals') {
        renderPage();
        updateView();
        toast('Dieses Jungtier kann gerade nicht auf diesem Platz aufgenommen werden.');
        return;
      }
      if (data.action === 'buy') {
        updateMarket(true);
        if (!remainingPurchases(zoo, data.kind)) toast('Das Tageslimit für diese Art ist erreicht.');
        return;
      }
      if (data.action === 'place') updateView();
      toast(data.action === 'assign' || data.action === 'place' ?
        'Dieses Tier kann aktuell nicht einziehen. Prüfe Tierart und freie Plätze.' :
        'Die Aktion ist gerade nicht möglich. Prüfe, ob die Voraussetzungen noch erfüllt sind.');
      return;
    }
    if (data.action === 'demolish') clearPenRoute();
    save();
    if (data.action === 'buy' && officeSection() === 'tierkauf') {
      updateHeader();
      updateMarket(true);
    } else {
      renderPage();
    }
    if (data.action === 'demolish') window.scrollTo(0, 0);
    if (data.action === 'breeding-automation') {
      app.querySelector('[data-action="' + data.action + '"][data-setting="' + data.setting + '"]')?.focus({ preventScroll: true });
    }
    if (removedAnimal?.id === activeAnimalId) {
      leaveAnimal(removedAnimal);
    } else if (data.confirm !== undefined || data.action === 'stand-design' || data.action === 'entrance-design') {
      closeView();
    } else if (data.action === 'unlock-research' && view?.key === 'research-unlock') {
      closeView();
      app.querySelector('.research-station h1')?.focus({ preventScroll: true });
    } else if (data.action === 'place') {
      backView();
    } else if (data.action === 'raise' && view?.key === 'nursery-animals') {
      closeView();
      app.querySelector('[data-nursery-slot="' + Number(data.nurserySlot) + '"]')?.focus({ preventScroll: true });
    } else {
      updateView();
    }
    renderTutorialGuide();
    toast(message);
  }
});

function goToPage(next, hash = next === 'map' ? '#karte' : '', historyState = {}) {
  if (!Object.hasOwn(pages, next)) return;
  closeView();
  if (next !== page || hash !== window.location.hash || activePenId || activeAnimalId || activeStandId) {
    window.history.pushState({ ...historyState, page: next }, '', window.location.pathname + window.location.search + hash);
  }
  activePenId = null;
  activeStandId = null;
  activeAnimalId = null;
  page = next;
  if (page === 'wiki') wikiState.kind = null;
  showDetail();
}

function syncTime(returning = false) {
  if(cloud){
    const now=performance.now();
    previewCloud(zoo,Math.min(5000,Math.floor(now-lastPreview)));
    lastPreview=now;
    return null;
  }
  let latest;
  try { latest = store.read(); } catch { return null; }
  if (latest?.version === 3 && latest.updated >= zoo.updated) zoo = loadGame(latest);
  if (!Array.isArray(zoo.zooPlacement?.order)) zoo.zooPlacement = getZooLayout(zoo);
  const report = returning ? collectReturnReport(zoo, resumeZoo(zoo)) : null;
  const wasPaused = !returning && tick(zoo);
  save();
  if (wasPaused) toast('Dein Zoo ist aus der Winterpause zurück.');
  return report;
}

function researchDisplayState(kind) {
  const project = breedingResearch(zoo, kind);
  return [project.observable, project.complete, project.remaining === null ? null : realDuration(project.remaining),
    project.remaining === null && !project.complete && Math.max(0, Math.ceil(project.cost - zoo.cash))];
}

function enclosureUpgradeShortfall(id) {
  const pen = penById(id);
  const price = pen && enclosureUpgradePrice(zoo, pen);
  return price ? Math.max(0, Math.ceil(price - zoo.cash)) : 0;
}

function refresh(returning = false) {
  if(cloudBusy)return;
  const shopping = page === 'office' && officeSection() === 'tierkauf';
  const inNursery = page === 'office' && officeSection() === 'aufzuchtstation';
  const inAnimalDirectory = page === 'office' && !activeAnimalId && managementPage()?.view === 'animals';
  const snapshot = () => {
    const selected = animalById(activeAnimalId);
    const section = penSection();
    const researchPen = section === 'forschung' && penById(activePenId);
    return JSON.stringify([zoo.log[0],
      page==='office' && officeSection()==='finanzen' && zoo.ledger.net,
      page==='office' && officeSection()==='gastronomie-bauen' && zoo.cash,
      activeStandId && [standById(activeStandId)?.sold,standById(activeStandId)?.lost,standById(activeStandId)?.queue?.length,zoo.cash],
      section==='verwaltung' && zoo.gate.records?.[activePenId],
      selected && zoo.gate.animals?.[selected.id],
      zoo.animals.map(animal => [animal.id, animal.pen, animal.nursery, lifeStage(zoo, animal), animal.pregnancy?.due,
        inNursery && animal.nursery && [animal.nurserySlot, realDuration(adulthoodTime(animal) - zoo.time)],
        animal.recoveryUntil > zoo.time,
        (activeAnimalId || section === 'tiere' && animal.pen === activePenId) && femaleBreedingCountdown(animal),
        (inAnimalDirectory || section === 'tiere' && animal.pen === activePenId) && animalAgeLabel(animal)]),
      selected && [animalAgeLabel(selected), lifePosition(selected), selected.nextAttempt && realDuration(selected.nextAttempt - zoo.time)],
      selected && zoo.cash >= releaseReward(zoo, selected).cost,
      zoo.research.unlocked,
      inNursery && zoo.cash>=nurseryPrices[zoo.nurseryPlaces],
      shopping && [zoo.tokens, zoo.shopPurchases],
      page === 'office' && officeSection() === 'forschung' && zoo.research.unlocked &&
        wikiSpecies.map(([kind]) => researchDisplayState(kind)),
      view?.key === 'research-unlock' && Math.max(0, Math.ceil(researchStationCost - zoo.cash)),
      zoo.research.unlocked && researchPen && researchDisplayState(enclosureInfo(zoo, researchPen).kind),
      activePenId && [
        penSection() === 'verwaltung' && enclosureUpgradeShortfall(activePenId)], zoo.cash > 0]);
  };
  const before = snapshot();
  const lastLog = zoo.log[0];
  const report = syncTime(returning);
  const after = snapshot();
  syncVisitors(zoo);
  updateHeader();
  if (shopping) updateMarket(before !== after);
  const inDiary = page === 'office' && officeSection() === 'tagebuch';
  if (inDiary) updateDiary();
  if (before !== after) {
    const editingLayout = page === 'office' && officeSection() === 'aufbau' && !activeAnimalId;
    if (!app.querySelector('.release-settings[data-dirty]') && page !== 'wiki' && !['faq', 'konto'].includes(officeSection()) && !editingLayout && !shopping && !inDiary) {
      const controls = 'button, select, input';
      const previous = document.activeElement;
      const index = [...app.querySelectorAll(controls)].indexOf(previous);
      renderPage();
      const next = app.querySelectorAll(controls)[index];
      if (next && next.tagName === previous.tagName && next.id === previous.id &&
        next.dataset.open === previous.dataset.open && next.dataset.action === previous.dataset.action &&
        next.dataset.id === previous.dataset.id && next.dataset.penSection === previous.dataset.penSection &&
        next.dataset.holdingKind === previous.dataset.holdingKind && next.dataset.holdingOption === previous.dataset.holdingOption) {
        next.focus({ preventScroll: true });
      }
    }
    if (!['build-config', 'return-report'].includes(view?.key)) updateView();
    if (!returning && view?.key !== 'return-report' && zoo.log[0]?.message !== lastLog?.message) toast(zoo.log[0].message);
  }
  showReturnReport(report);
  renderTutorialGuide();
  updateHoldingRelease();
  const form = modal.querySelector('#config');
  if (form) updateConfig(form);
  if (page === 'office' && officeSection() === 'gastronomie-bauen') {
    for (const button of app.querySelectorAll('.gastronomy-build-action')) {
      button.disabled = zoo.cash < concessions[button.dataset.kind].cost;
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

bindZooDirectory(app, () => zoo);
const initialReport = cloud ? (cloud.created?null:collectReturnReport(zoo,cloud.report)) :
  syncTime(Boolean(initialSave));
renderPage();
showReturnReport(initialReport);
async function refreshSession(returning=false){
  if(document.hidden||cloudBusy)return;
  if(cloud&&(returning||performance.now()-lastConfirmed>=120000)){
    const reply=await submitCloud('resume');
    if(!reply)return;
    if(!app.querySelector('.release-settings[data-dirty]')&&!['konto','aufbau'].includes(officeSection()))renderPage();
    if(returning)showReturnReport(collectReturnReport(zoo,reply.report));
  }
  refresh(returning);
}
setInterval(()=>refreshSession(),1000);
document.addEventListener('visibilitychange',()=>refreshSession(true));
