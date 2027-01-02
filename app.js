import { waitingParties } from './trading.js';
import { detailIcon } from './detail-icons.js';
import { speciesImage, observeThumbnails } from './species-images.js';
import { gastronomyBuildPage, standDesignView, standPage } from './gastronomy-page.js';
import { officePage } from './office-page.js';
import { financesPage, ledgerRows } from './finance-page.js';
import { wikiPage, wikiResults, wikiTabKeys, setWikiTab } from './wiki-page.js';
import { speciesList, findSpecies } from './species-catalog.js';
import { decimalAge, format, formatBodyLength, gold, money, recordNumber, rows, woodPanel } from './view-helpers.js';
import { penSections, penFromHash, penSection, animalFromHash, holdingRoute,
  holdingSpeciesRoute, holdingKind, nurseryRoute, gastronomyBuildRoute, faqRoute,
  accountRoute, diaryRoute, marketRoute, marketRouteMatch, managementRoute,
  managementPages, managementPage, officeSection, standFromHash } from './routes.js';
import {connectionScreen} from './cloud-status.js';
import { buttonCommand } from './cloud-client.js';
import { previewCloud } from './game.js';
import { mountAccountPage } from './account-page.js';
import { verifyTestCode, applyTestGrant, testGrantAvailable } from './test-grant.js';
import { attachVisitors, syncVisitors } from './visitors.js';
import { attachHabitatResidents } from './habitat-motion.js';
import { pixelScene, pixelPortrait, pixelWalkway, standDesigns, entranceScene, entranceDesigns, activeEntranceDesign } from './pixel-zoo.js';
import { animalBadge, chromeIcon, escapeText, lifePhaseIcons, sexIcon, sexes } from './zoo-view.js';
import { bindZooLayout, getZooLayout, renderZooLayout, zooLayoutSections } from './zoo-layout.js';
import { bindZooDirectory, renderZooMap, renderZooManagement } from './zoo-directory.js';

import { pairInPen, partnerChoice, pairOffer, breedingOverview, tutorialSteps, tutorialStep, taskGroups, starterProgress, claimTask, claimDailyChest, chestDay, ensureTaskBook, syncTutorialProgress, currentTutorialStep,
  activateTutorial, skipTutorial, acknowledgeTutorialStep } from './tutorial.js';
import { applyZooLayout, DAY, MONTH, economyRules, species, buildHabitat, moveCheck, assignGroup,
  loadGame, stats, visitorCounts, demolish, buy, assign, canAssign, moveToHolding, isInHolding, nurseryCapacity, nurseryPrices, expandNursery, releaseCost, nurserySlots, releaseDefaults, configureRelease, reserveOf, pendingReleases, retryRelease, cancelRelease, canRaise, moveToNursery, release, returnAnimal, releaseReward,
  tick, resumeZoo, buildStand, configureStand, upgradeStand, offer, lifeStage, residentsByPen, residents, penName, adultCount, atAdultLimit, enclosurePlans, buildEnclosure, enclosureInfo, enclosureUpgradePrice, upgradeEnclosure, canBuildEnclosure, hasEnclosure,
  geneQuality, animalAppeal, charismaBonus, sizeBonus, visibleAlbinoChance, traitStatus, analyzeAnimal, pregnancyRate, breedingPartners,
  researchStationCost, unlockResearch, setBreedingAutomation,
  collectReturnReport,
  dailyPurchaseLimit, nextPurchaseReset, remainingPurchases,
  adulthoodTime, seniorAge, genetics, animalGenes, geneLabels, animalBodyLength } from './game.js';

import { startAccount } from './firebase-auth.js';
const app = document.querySelector('#app');
const nav = document.querySelector('.nav-inner');
const modal = document.querySelector('#modal');
observeThumbnails(app, modal);
const notice = document.querySelector('#notice');

const {store,initialSave,cloud,session} = await startAccount(app);
let zoo = cloud ? cloud.zoo : loadGame(initialSave);
let lastPreview=performance.now(),lastConfirmed=lastPreview,cloudBusy=false;
let connectionEpoch=0;
const connection=cloud&&connectionScreen(cloud.overview.read,async uncertain=>{
  if(cloudBusy)return false;
  const epoch=connectionEpoch;
  const reply=await cloud.reconcile();
  if(epoch!==connectionEpoch||!navigator.onLine||!cloud.overview.confirm(reply.zoo))return false;
  zoo=reply.zoo;
  lastConfirmed=lastPreview=performance.now();
  holdingSelection.clear();
  marketSearch=null;
  goToPage('zoo');
  if(reply.report.elapsed>=60000)showReturnReport(collectReturnReport(zoo,reply.report));
  toast(uncertain?'Zoo abgeglichen. Bitte prüfe die letzte Aktion.':'Dein Zoo ist wieder aktuell.');
  return true;
});
function pauseCloud(code){
  connectionEpoch++;
  closeView();
  connection.show(code,cloudBusy&&cloudBusy!=='resume');
}
async function submitCloud(action,args={}){
  if(session.deleting||cloudBusy||connection.locked)return false;
  if(!navigator.onLine){pauseCloud();return false;}
  const epoch=connectionEpoch;
  cloudBusy=action;
  const waiting=setTimeout(()=>{if(!connection.locked)toast(action==='layout'?'Zoo wird eingerichtet …':'Dein Zoo wird synchronisiert …')},900);
  try{
    const reply=await cloud.command(zoo,action,args);
    if(connection.locked||epoch!==connectionEpoch)return false;
    if(!cloud.overview.confirm(reply.zoo))throw Object.assign(new Error('Stale'),{code:'functions/aborted'});
    zoo=reply.zoo;
    lastConfirmed=lastPreview=performance.now();
    if(!reply.accepted){
      renderPage();
      updateView();
      toast(actionProblem(action,zoo.animals.find(a=>a.globalId===args.animalId),zoo.pens.find(p=>p.globalId===args.penId),args.kind));
      return false;
    }
    return reply;
  }catch(error){
    if(!connection.locked)pauseCloud(error.code);
    return false;
  }finally{
    clearTimeout(waiting);
    cloudBusy=false;
    if(connection.locked&&navigator.onLine&&epoch!==connectionEpoch)void connection.attempt();
  }
}
// Existing zoos are never interrupted by the onboarding. Their completed
// actions are still recognized if they choose to resume it from the book.
ensureTaskBook(zoo, !initialSave);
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

const img = (kind, variant, decorative = false) => '<img decoding="async" data-thumbnail="' + speciesImage(kind, variant) + '" alt="' + (decorative ? '' : species[kind].name) + '">';
const pages = { zoo: 'Zoo', map: 'Karte', wiki: 'Wiki', office: 'Büro' };
let page = pageFromHistory();
const breedingStatusLabels = {
  ready: 'Zuchtbereit',
  pregnant: 'Trächtig · Geburt in',
  recovering: 'Erholung · wieder zuchtbereit in',
};

const realDuration = ms => {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return [hours && hours + ' Std.', minutes % 60 && minutes % 60 + ' Min.'].filter(Boolean).join(' ');
};
const holding = () => zoo.animals.filter(isInHolding);
const penById = id => zoo.pens.find(pen => pen.id === id);
const animalById = id => zoo.animals.find(animal => animal.id === id);

async function redeemLocalTestGrant(code) {
  if(cloud||!initialSave||!session.current()||session.deleting)return 'Nur für deinen bestehenden lokalen Testzoo verfügbar.';
  if(!await verifyTestCode(code))return 'Testcode ungültig oder abgelaufen.';
  const redeem=()=>{
    if(!session.current()||session.deleting)return 'Spielerkonto wurde gewechselt.';
    syncTime();
    if(!testGrantAvailable(zoo))return 'Testguthaben bereits eingelöst oder abgelaufen.';
    const next=structuredClone(zoo);
    if(!applyTestGrant(next))return 'Testguthaben nicht verfügbar.';
    store.save(next);
    zoo=next;
    updateHeader();
    return '1.000 TM und 100.000 ZG wurden gutgeschrieben.';
  };
  return navigator.locks?navigator.locks.request('meinzoo-test-grant-'+session.uid,redeem):redeem();
}

function save() {
  syncTutorialProgress(zoo);
  if(cloud||session.deleting)return;
  try {
    store.save(zoo);
  } catch {
    toast('Der Browser konnte deinen Spielstand nicht speichern.');
    return false;
  }
}

function toast(message, saved = false) {
  const status = modal.open ? modal.querySelector('.dialog-notice') : notice;
  status.textContent = message;
  if (saved) status.insertAdjacentHTML('afterbegin', detailIcon('saved'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { status.textContent = ''; }, 3600);
}

function visitorsView({ ticketPrice, guests } = stats(zoo), counts = visitorCounts(zoo)) {
  const { entered, present, tickets } = counts;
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
  const economy = stats(zoo);
  const { reputation } = economy;
  const counts = visitorCounts(zoo);
  const { entered } = counts;
  if (view?.key === 'visitors') {
    const panel = modal.querySelector('.wood-dialog-panel');
    if (panel) panel.innerHTML = visitorsView(economy, counts);
  }
  const calendar = Math.floor(zoo.time / MONTH);
  const indicator = (label, value, motif) => '<div class="hud-row" title="' + label + '">' +
    (motif === 'star' ? '<span class="sr-only">' + label + ' </span>' : '') + money(value, motif, true) + '</div>';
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
  const groups = residentsByPen(zoo);
  const entries = zooLayoutSections(zoo).flatMap(group => group.items).map(item => ({
    item,
    kind: item.area ? (item.kind ?? enclosureInfo(zoo, item).kind) : 'stand',
    name: zooItemName(item),
    residents: groups.get(item.id) ?? [],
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

function entranceDesignView() {
  const current = activeEntranceDesign(zoo.entranceDesign);
  return '<div class="stand-design-grid">' + Object.entries(entranceDesigns).map(([design, { label }]) => {
    const active = design === current;
    return '<button class="secondary stand-design-choice" aria-pressed="' + active + '" data-action="entrance-design" data-design="' + design + '">' +
      entranceScene(design) + '<strong>' + label + '</strong><small>' + (active ? 'Aktiv' : 'Auswählen') + '</small></button>';
  }).join('') + '</div>';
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
  app.querySelector('#wiki-results').innerHTML = wikiResults(wikiState);
});
app.addEventListener('keydown', event => {
  if (!event.target.dataset.wikiTab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const current = wikiTabKeys.indexOf(wikiState.tab);
  const last = wikiTabKeys.length - 1;
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? last :
    (current + direction + wikiTabKeys.length) % wikiTabKeys.length;
  setWikiTab(app, wikiState, zoo, wikiTabKeys[next]);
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
  const section = officeSection();
  const editingLayout = page === 'office' && section === 'aufbau' && !activeAnimalId;
  if (!editingLayout) openPlacementGroups.clear();
  const zooOverview = page === 'zoo' && !pen && !activeAnimalId && !stand;
  document.body.classList.toggle('show-pixel-zoo', zooOverview);
  const atFence = Boolean(pen && !penSection() && !activeAnimalId && !activeStandId && page === 'zoo');
  document.body.classList.toggle('show-enclosure-fence', atFence);
  document.body.classList.toggle('show-shop-detail', Boolean(stand));
  document.body.classList.toggle('show-office-home', page === 'office' && !section && !activeAnimalId);
  updateHeader();
  renderNavigation(pen);
  if (activeAnimalId) {
    const animal = animalById(activeAnimalId);
    app.innerHTML = animal ? animalPage(animal) :
      '<p class="empty">Dieses Tier ist nicht mehr in deinem Zoo.</p>';
  } else if (page === 'wiki') app.innerHTML = wikiPage(wikiState, zoo);
  else {
    if (stand) app.innerHTML = standPage(zoo, stand);
    else if (pen) app.innerHTML = penPage(pen);
    else if (page === 'zoo') app.innerHTML = zooPage();
    else if (page === 'map') app.innerHTML = renderZooMap(zoo);
    else if (section === 'verwaltung') app.innerHTML = renderZooManagement(zoo, managementPage());
    else if (section === 'genlabor') app.innerHTML = genLabPage();
    else if (section === 'finanzen') app.innerHTML = financesPage(zoo, pendingPanel());
    else if (section === 'tagebuch') app.innerHTML = diaryPage();
    else if (section === 'uebergangslager') {
      app.innerHTML = holdingPage(holdingKind()) + '<div class="holding-release" hidden>' +
        '<div class="holding-release-bar"><button type="button" class="primary" data-action="release-holding" ' +
        'aria-describedby="holding-release-cost"></button><div class="holding-release-summary">' +
        '<small id="holding-release-cost" role="status"></small>' +
        '<button type="button" class="quiet" data-holding-clear>Auswahl verwerfen</button></div></div></div>';
      updateHoldingRelease();
    }
    else if (section === 'aufzuchtstation') app.innerHTML = nurseryPage();
    else if (section === 'gastronomie-bauen') app.innerHTML = gastronomyBuildPage(zoo);
    else if (section === 'faq') app.innerHTML = faqPage();
    else if (section === 'konto') mountAccountPage(app, !cloud && initialSave ? {available:()=>testGrantAvailable(zoo),redeem:redeemLocalTestGrant}:null);
    else if (section === 'tierkauf') {
      app.innerHTML = marketPage();
      updateMarket();
    }
    else if (editingLayout) {
      app.innerHTML = renderZooLayout(zoo, zooItemName, openPlacementGroups);
      bindZooLayout(app, () => zoo, openPlacementGroups, async (message, placement) => {
        // Erst bis zum Umbau auf dem alten Weg laufen, dann neue Ziele festlegen.
        if (cloud) {
          if (!await submitCloud('layout',{placement})) return false;
        } else {
          syncTime(false, false);
          applyZooLayout(zoo, placement);
          if (save() === false) return false;
        }
        renderPage();
        toast(message);
        return true;
      });
    }
    else app.innerHTML = officePage(zoo);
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
  const waiting = new Set(holding().map(a=>a.kind));
  const options = speciesList.filter(([kind])=>!hasEnclosure(zoo,kind))
    .sort(([a],[b])=>Number(waiting.has(b))-Number(waiting.has(a)));
  if (!options.length) return '<p>Alle Gehege sind gebaut.</p>';
  return '<div class="build-list">'+options.map(([kind,info])=>
    '<button class="build-option" data-open="build-config" data-kind="'+kind+'">'+
    img(kind,'wiki',true)+'<strong>'+escapeText(info.name)+'</strong>'+
    gold(enclosurePlans[kind].basePrice)+'</button>').join('')+'</div>';
}

// Im Baukatalog wird eine Art gewählt. Nur der direkte Bau aus der Tierakte
// oder dem Lager hat bereits ein bestimmtes Tier für den Einzug.
function buildChoice(id) {
  const animal = animalById(id);
  if (animal && canBuildEnclosure(zoo,animal)) return {kind:animal.kind,animal};
  if (typeof id==='string' && Object.hasOwn(enclosurePlans,id) && !hasEnclosure(zoo,id)) return {kind:id};
}

function configView({kind,animal}) {
  const plan=enclosurePlans[kind];
  return '<form id="config" class="build-confirm"><p>'+plan.min+' Startplätze</p>'+
    (animal?'<p>'+escapeText(animal.name)+' zieht ein.</p>':'')+
    '<p role="status" id="config-note"></p><button class="primary wide" id="config-submit" type="submit">Bauen '+
    gold(plan.basePrice)+'</button></form>';
}

function updateConfig(form) {
  if (!modal.open || view?.key !== 'build-config') return;
  const choice=buildChoice(view?.id);
  if (!choice) {
    backView();
    toast('Dieses Gehege ist nicht mehr verfügbar.');
    return;
  }
  const missing=Math.ceil(enclosurePlans[choice.kind].basePrice-zoo.cash);
  form.querySelector('#config-submit').disabled=missing>0;
  const note=form.querySelector('#config-note');
  const message=missing>0?'Noch '+format.format(missing)+' Zoogeld nötig.':'';
  if(note.textContent!==message) note.textContent=message;
}

function enclosurePlaque(title, subtitle) {
  return '<div class="detail-heading enclosure-plaque"><h1 tabindex="-1">' + escapeText(title) + '</h1>' +
    '<p>' + escapeText(subtitle) + '</p></div>';
}

function enclosureSectionButton(section, label) {
  return '<button class="enclosure-section-button" data-pen-section="' + section + '">' + (section === 'zucht' ? detailIcon('breeding') : chromeIcon(section)) +
    '<strong>' + label + '</strong></button>';
}

function penPage(pen) {
  const animals = residents(zoo, pen.id);
  const { kind, capacity } = enclosureInfo(zoo, pen);
  const name = penName(zoo, pen);
  const section = penSection();
  const start = '<article class="detail-page enclosure-world ' + (section ? 'enclosure-subpage enclosure-' + section : 'enclosure-overview') + '">';
  if (section) {
    const content = section === 'statistik' ? penStatistics(pen) :
        section === 'verwaltung' ? penManagement(pen, animals) :
      section === 'tiere' ? penAnimalBoard(pen, animals, capacity) :
        section === 'automatik' ? penAutomationPanel(pen) : penBreedingPanel(pen, kind);
    const title = section === 'tiere' ? 'Tiere · ' + animals.length + '/' + capacity : penSections[section];
    return start + enclosurePlaque(title, name) +
      '<div class="detail-sections">' + content + '</div></article>';
  }

  const limits = species[kind].adultGroup;
  const pregnant = animals.filter(animal => animal.pregnancy).length;
  const board = '<dl class="enclosure-fence-sign" aria-label="Bestand und Haltungsgrenzen">' + rows([
    ['Tiere', animals.length + ' / ' + capacity],
    ['<span class="sr-only">Erwachsene</span>', ['m','w'].map(sex=>sexIcon(sex)+
      '<span class="sr-only">'+sexes[sex]+'</span> '+adultCount(zoo,pen,sex)+'/'+limits[sex][1]).join(' · ')],
    pen.breedingPaused ? ['Zucht', 'Pausiert'] : ['Zuchtchance', species[kind].reproduction.base + ' %'],
    ...(pregnant ? [['Trächtig', pregnant]] : []),
  ]) + '</dl>';
  return start + '<div class="detail-heading sr-only"><h1 tabindex="-1">' + escapeText(name) + '</h1></div>' +
    '<div class="enclosure-scene"><div class="pixel-preview">' + pixelScene(kind, animals, zoo, true) + '</div></div>' +
    '<div class="enclosure-fence-controls">' + board +
    '<div class="enclosure-choices" role="group" aria-label="Gehege erkunden">' +
    enclosureSectionButton('verwaltung', 'Verwaltung') +
    enclosureSectionButton('tiere', 'Tiere') +
    enclosureSectionButton('zucht', 'Zucht') + enclosureSectionButton('automatik', 'Automatik') + enclosureSectionButton('statistik', 'Statistiken') +
    '</div></div></article>';
}

function penAnimalBoard(pen, animals, capacity) {
  const add = animals.length < capacity ? '<button type="button" class="animal-board-ticket animal-board-add" ' +
    'data-open="animal-add" data-id="' + pen.id + '" aria-label="Tier einsetzen">' +
    '<span class="detail-portrait" aria-hidden="true">+</span><strong>Tier einsetzen</strong></button>' : '';
  const portraits = animals.map(animal => {
    const stage = lifeStage(zoo, animal);
    const breedingState = femaleBreedingIcon(animal, stage);
    return '<button class="animal-board-ticket" data-open="animal" data-id="' + animal.id + '">' +
      pixelPortrait(zoo, animal, { showHabitat: false }) + '<span class="animal-board-caption"><strong class="animal-board-name">' + escapeText(animal.name) +
      '</strong><span class="animal-board-rows">' +
      animalBadge(lifePhaseIcons[stage], stage, animalAgeLabel(animal)) +
      (breedingState && breedingState !== 'ready' ? animalBadge(breedingState, breedingStatusLabels[breedingState],
        femaleBreedingCountdown(animal) || 'Trächtig') : '') + '</span>' +
      '<span class="animal-board-values' + (animal.albino ? ' animal-board-values-albino' : '') + '">' +
      animalBadge('genes', 'Durchschnitt der Gene', recordNumber.format(geneQuality(animal)) + ' %') +
      animalBadge('star', 'Ansehen im Zoo', recordNumber.format(animalAppeal(animal))) +
      (animal.albino ? animalBadge('albino', 'Albino') : '') + '</span>' +
      '</span></button>';
  }).join('');
  const full = animals.length >= capacity;
  const expand = full && enclosureUpgradePrice(zoo, pen) !== null;
  return '<div class="animal-board-grid">' + portraits + add + '</div>' +
    (expand ? '<button class="secondary wide" data-pen-section="verwaltung">Gehege ausbauen</button>' :
      full ? '<p>Alle Plätze belegt · Maximal ausgebaut</p>' : '');
}

function animalAddView(pen) {
  const { kind, capacity } = enclosureInfo(zoo, pen);
  if (residents(zoo, pen.id).length >= capacity) return '<p class="empty">Alle Plätze belegt.</p>';
  const available = holding().some(animal => animal.kind===kind);
  return '<div class="enclosure-choices animal-add-options">' +
    '<button type="button" class="enclosure-section-button" data-open="market" data-id="' + pen.id + '">' +
    chromeIcon('animal-market') + '<strong>Tier kaufen</strong></button>' +
    (available ? '<button type="button" class="enclosure-section-button" data-open="assign" data-id="' + pen.id + '">' +
      chromeIcon('animal-holding') + '<strong>Aus Lager hinzufügen</strong></button>' : '') + '</div>';
}

function penStatistics(pen) {
  const r=zoo.gate.records?.[pen.id];
  return woodPanel('Besucher diesen Monat','<dl>'+rows([
    ['Vorbeigelaufen',r?.passed??0],['Stehen geblieben',r?.stops??0],['Spender',r?.donors??0],
    ['Ø je Spende',money(r?.donors?Math.round(100*r.total/r.donors)/100:0,'coin',true)],
    ['Spenden gesamt',money(r?.total??0,'coin',true)],
  ])+'</dl>');
}

function penManagement(pen, animals) {
  const limits = species[pen.kind].adultGroup;
  return woodPanel('Haltungsgrenzen', '<dl>' + rows([
    ['Erwachsene inkl. Senioren', 'Max. ' + penSexCounts(limits.m[1], limits.w[1])],
  ]) + '</dl><details><summary>Und Jungtiere?</summary><p>Jedes Jungtier braucht einen freien Platz. Erst als erwachsenes Tier zählt es zur Grenze seines Geschlechts.</p></details>') +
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
  return woodPanel(chromeIcon('tiere') + 'Plätze &amp; Ausbau',
    '<div class="pen-work-status"><strong>' + capacity + ' / ' + max + '</strong><span>Plätze freigeschaltet</span></div>' +
    slots +
    (price === null ? '<p class="capacity-max">Maximal ausgebaut</p>' :
      '<div class="detail-actions"><button class="primary wide" data-action="enclosure-upgrade" data-id="' + pen.id +
      '"' + (zoo.cash < price ? ' disabled' : '') + '><span>+1 Tierplatz</span>' + money(price, 'coin', true) + '</button></div>' +
      (zoo.cash < price ? '<p class="capacity-cost-note">Dir fehlen ' + format.format(Math.ceil(price - zoo.cash)) + ' Zoogeld.</p>' : '')),
    { bodyClass: 'pen-work-body' });
}

function penSexCounts(males, females) {
  return '<span class="pen-sex-counts">' + males + ' ' + sexIcon('m') + '<span class="sr-only">Männchen</span> · ' +
    females + ' ' + sexIcon('w') + '<span class="sr-only">Weibchen</span></span>';
}

function penBreedingPanel(pen, kind) {
  const b = breedingOverview(zoo,pen);
  const adults = residents(zoo, pen.id).filter(animal => lifeStage(zoo, animal) === 'Erwachsen');
  let status = b.status;
  if (!pen.breedingPaused && !b.due) {
    if (!adults.length) status = 'Zuchtpaar fehlt';
    else if (!adults.some(a => a.sex === 'm')) status = 'Männchen fehlt';
    else if (!adults.some(a => a.sex === 'w')) status = 'Weibchen fehlt';
  }
  return woodPanel(detailIcon('breeding') + status, '<dl>' + rows([
    ['Zuchtbereit', penSexCounts(b.males,b.females)],
    ['Zuchtchance', species[kind].reproduction.base + ' %'],
    ...(b.next ? [['Nächste Runde in', detailIcon('clock') + realDuration(b.next-zoo.time)]] : []),
    ...(b.due ? [['Nachwuchs in', detailIcon('clock') + realDuration(b.due-zoo.time)]] : []),
  ]) + '</dl><details><summary>Wie wirkt Fruchtbarkeit?</summary>' +
    '<p>Die Zuchtchance gilt je Versuch. Die Fruchtbarkeit des Weibchens erhöht oder senkt sie um bis zu 25 %. Beim Männchen bestimmt sie die Zahl der Versuche.</p></details>' +
    (pen.breedingPaused || (!b.next && !b.due) ? enclosureSectionButton(pen.breedingPaused?'automatik':'tiere',pen.breedingPaused?'Automatik öffnen':'Zu den Tieren') : ''));
}

const automationRules = [
  { key: 'breedingPaused', label: 'Zucht pausieren',
    description: 'Solange der Schalter an ist, gibt es in diesem Gehege keine neuen Zuchtversuche. Bereits trächtige Tiere bekommen ihren Nachwuchs wie gewohnt.' },
  { key: 'storeMatured', label: 'Beim Erwachsenwerden einlagern',
    description: 'Sobald ein Jungtier im Gehege erwachsen wird, zieht es automatisch ins Übergangslager. Ist die Option aus, ziehen nur Tiere um, die ihre Haltungsgrenze überschreiten würden.' },
  { key: 'refillBreeders', label: 'Zuchttiere automatisch ersetzen',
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
  const number=(key,label,value,max,unit='')=>'<label>'+label+'<span class="release-value"><input type="number" inputmode="numeric" name="'+key+
    '" min="0" max="'+max+'" required step="1" value="'+value+'">'+unit+'</span></label>';
  const cost=stage=>gold(releaseCost(pen.kind,stage))+' je Tier';
  return woodPanel(detailIcon('release')+'Automatisch auswildern','<form class="release-settings" data-release-pen="'+pen.id+'">'+
    toggle('newborn',chromeIcon('juvenile')+'<span>Bei Geburt · '+cost('Jungtier')+'</span>')+
    '<div data-options="newborn"'+(settings.newborn?'':' hidden')+'>'+
    '<strong>Behalten ab (Gendurchschnitt)</strong>'+
    number('normal','Normal',settings.normal,100,' %')+
    toggle('keepAlbinos','Albinos immer behalten')+
    '<div data-options="albino"'+(settings.keepAlbinos?' hidden':'')+'>'+
    number('albino','Albino',settings.albino,100,' %')+'</div></div>'+
    toggle('seniors',chromeIcon('senior')+'<span>Ab Seniorenalter · '+cost('Senior')+'</span>')+
    '<div data-options="seniors"'+(settings.seniors?'':' hidden')+'>'+
    toggle('requireSuccessor','Nur mit passendem Nachfolger im Übergangslager')+'</div>'+
    '<div data-options="active"'+(settings.seniors||settings.newborn?'':' hidden')+'>'+
    number('reserve','Zoo-Reserve (Zoogeld)',reserveOf(zoo),999999999)+
    '<p>Auswildern ist endgültig. Änderungen gelten ab dem Speichern.</p>'+
    '<details><summary>Grenzen und Reserve</summary><p>Liegt der Gendurchschnitt unter der jeweiligen Grenze, wird das Jungtier ausgewildert. Die Reserve gilt für alle Gehege und nur für automatische Auswilderungen. Bei Geldmangel warten Jungtiere im Übergangslager und Senioren im Gehege.</p></details></div>'+
    '<button type="submit" class="primary wide" disabled>Auswilderung speichern</button></form>');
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
  if(!form)return;
  form.dataset.dirty='yes';
  form.querySelector('button[type=submit]').disabled=false;
  const fields=form.elements;
  const visible={newborn:fields.newborn.checked,seniors:fields.seniors.checked,
    albino:!fields.keepAlbinos.checked,active:fields.newborn.checked||fields.seniors.checked};
  // Ausgeblendete Grenzen bleiben im Formular erhalten. Ungültige Eingaben
  // dürfen den Nutzer nach dem Zuklappen nicht am Speichern hindern.
  for(const block of form.querySelectorAll('[data-options]')){
    block.hidden=!visible[block.dataset.options];
    if(block.hidden)for(const input of block.querySelectorAll('input[type=number]'))
      if(!input.validity.valid)input.value=input.defaultValue;
  }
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
  toast('Auswilderung gespeichert.', true);
});

function penAutomationPanel(pen) {
  const rules = automationRules.map(({ key, label }, index) =>
    '<section class="automation-rule">' + automationToggle(pen, key, label, Boolean(pen[key])) +
    '<button type="button" class="automation-info" data-open="automation-info" data-id="' + (index + 1) +
    '" aria-label="Info: ' + label + '">' + chromeIcon('info') + '</button></section>').join('');
  return woodPanel('Gehege-Regeln', rules, {detail:'<small>Gelten sofort</small>'})+pendingPanel(pen.id)+releaseSettings(pen);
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
  if (!zoo.research.unlocked) return '<button class="secondary" data-open="genlabor">Zum Genlabor</button>';
  const price = genetics[animal.kind].analysis;
  return '<button class="primary" data-action="analyze" data-id="' + animal.id + '"' +
    (zoo.cash < price ? ' disabled' : '') + '>Genanalyse ' + money(price,'coin',true) + '</button>' +
    (zoo.cash < price ? '<p>Dir fehlen ' + format.format(Math.ceil(price-zoo.cash)) + ' Zoogeld.</p>' : '');
}

function fertilityEffect(animal) {
  const fertility = animalGenes(animal).fertility;
  if (animal.sex === 'w') {
    const rate = pregnancyRate(species[animal.kind].reproduction.base / 100, animal);
    return ['Trächtigkeit je Versuch', recordNumber.format(rate * 100) + ' %'];
  }
  const value = 50 + fertility;
  if (value < 100) return ['Chance auf einen Versuch', value + ' % je Runde'];
  return ['Versuche je Runde',
    value === 100 ? '1 sicher' : '1 sicher, ' + (value-100) + ' % auf einen zweiten'];
}

function animalBreedingPanel(animal, stage) {
  const { familyOnly, partners } = breedingPartners(zoo, animal);
  const breedingState = femaleBreedingIcon(animal, stage);
  const femaleStatus = femaleBreedingStatus(animal, breedingState);
  const missingPartner=stage==='Erwachsen' && animal.pen!=null && !partners.length && !animal.pregnancy && !(animal.recoveryUntil>zoo.time) && !penById(animal.pen)?.breedingPaused;
  const status = missingPartner ? (familyOnly?'Eng verwandt':animal.sex==='m'?'Weibchen fehlt':'Männchen fehlt') : femaleStatus ? animalBadge(breedingState, femaleStatus, femaleStatus) :
    stage !== 'Erwachsen' ? (stage === 'Jungtier' ? 'Noch nicht erwachsen' : 'Senior') :
      isInHolding(animal) ? 'Im Übergangslager' :
        penById(animal.pen)?.breedingPaused ? 'Zucht pausiert' :
        animal.nextAttempt > zoo.time ? detailIcon('clock') + 'Nächste Runde in ' + realDuration(animal.nextAttempt - zoo.time) : 'Zuchtbereit';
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
    ['Gendurchschnitt', '<strong>'+recordNumber.format(geneQuality(animal))+' %</strong>'],
    ['Albino-Merkmal', '<strong>'+traitLabel(animal)+'</strong>'],
    ...Object.entries(geneLabels).map(([key, label]) => [label, genes[key] + ' %']),
    ['Körperlänge', formatBodyLength(animalBodyLength(zoo, animal))],
    ['Zuchtstatus', status],
    fertilityEffect(animal),
    ['Senior ab', recordNumber.format(seniorAge(animal)) + ' Jahren'],
    ...(animal.pregnancy ? [['Vater des erwarteten Wurfs', escapeText(animal.pregnancy.father.name)]] : []),
    ...(animal.parentNames ? [['Eltern', animal.parentNames.map(escapeText).join(' · ')]] : []),
  ]) + '</dl>' + analysisButton(animal) +
    (partnerList ? '<div class="animal-file-partners"><h3>Zuchtpartner</h3><div class="animal-list">' +
      partnerList + '</div></div>' : ''));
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
      ['Lebensphase', stage],
    ]) + '</dl></div><div class="detail-sections">' +
    animalBreedingPanel(animal, stage) + animalLifeTimeline(animal, stage) +
    woodPanel('Haltung', '<dl>' + rows([
      ['Aufenthalt', pen ? escapeText(penName(zoo, pen)) :
        animal.nursery ? 'Aufzuchtstation · wächst weiter' : 'Übergangslager · Alter pausiert'],
      ['Erwachsene inkl. Senioren', 'Max. ' + penSexCounts(info.adultGroup.m[1], info.adultGroup.w[1])],
      ...(pen ? [['Spenden diesen Monat', gold(zoo.gate.animals?.[animal.id] ?? 0)]] : []),
    ]) + '</dl><div class="detail-actions">' + locationAction + '</div>') + appealPanel(animal) +
    woodPanel('Tier verwalten', (animal.pendingRelease?'<p>Auswilderung vorgemerkt. Manuelles Auswildern verwendet keine Reserve.</p>':'')+'<div class="detail-actions">' +
    (!isInHolding(animal) ? '<button class="secondary" data-action="move" data-id="' + animal.id + '">Ins Übergangslager</button>' : '') +
    (canRaise(zoo, animal) ? '<button class="secondary" data-action="raise" data-id="' + animal.id + '">In die Aufzuchtstation</button>' : '') +
    '<button class="secondary" data-action="release" data-id="' + animal.id + '"' +
    (zoo.cash < reward.cost ? ' disabled' : '') + '>' + detailIcon('release') + 'Auswildern ' + gold(reward.cost) + '</button>' +
    (!animal.bred ? '<button class="quiet enclosure-remove" data-action="return" data-id="' + animal.id +
      '">Zurückgeben ' + money(info.price, 'token', true) + '</button>' : '') + '</div>' +
    '<p>' + (animal.bred ? 'Beim Auswildern erhältst du ' + money(reward.tokens, 'token', true) + '.' :
      'Gekaufte Tiere bringen beim Auswildern keine Tiermünzen.') + '</p>' +
    (zoo.cash < reward.cost ? '<p>Dir fehlen ' + format.format(Math.ceil(reward.cost-zoo.cash)) + ' Zoogeld.</p>' : '')) + '</div></article>';
}

function marketPen() {
  return penById(Number(marketRouteMatch()?.[1]));
}

function marketQuery(pen) {
  return marketSearch ?? (pen ? species[enclosureInfo(zoo, pen).kind].name : '');
}

function marketPage() {
  return '<article class="office-home market-page"><h1 class="page-title" tabindex="-1">Tiermarkt</h1>' +
    '<label class="wood-search"><span class="wood-search-icon" aria-hidden="true"></span><span class="sr-only">Tierart suchen</span>' +
    '<input type="search" id="market-search" placeholder="Tierart suchen" autocomplete="off" value="' +
    escapeText(marketQuery(marketPen())) + '"></label>' +
    '<div id="market-results"></div></article>';
}

function marketResults(pen, now) {
  const readyForPen = pen && holding().some(animal => canAssign(zoo, animal, pen));
  const options = [...findSpecies(marketQuery(pen))];
  const starting = !zoo.animals.length;
  const partner = !starting && pen && !pairInPen(zoo,pen) && partnerChoice(zoo,pen);
  if(starting) options.sort(([a],[b])=>Number(pairOffer(zoo,b,now).affordable)-Number(pairOffer(zoo,a,now).affordable));
  const cards = options.map(([kind, info]) => {
    const slots = remainingPurchases(zoo, kind, now);
    const available = zoo.tokens >= info.price && slots > 0;
    const offer = starting && pairOffer(zoo,kind,now);
    const recommended = partner && pen.kind===kind && !partner.match && partner.sex;
    const missing = amount => 'Noch ' + format.format(amount) + (amount === 1 ? ' Tiermünze' : ' Tiermünzen');
    const hint = !slots ? 'Ab 00:00 Uhr wieder verfügbar' :
      !available ? missing(info.price-zoo.tokens) + ' nötig' :
      starting && zoo.tokens<offer.price ? missing(offer.price-zoo.tokens) + ' fürs Paar' :
      starting && slots>=2 && !offer.affordable ? 'Gehege kostet '+format.format(enclosurePlans[kind].basePrice)+' Zoogeld' :
      recommended ? (recommended==='m'?'Männchen':'Weibchen') + ' empfohlen' : '';
    const remaining = slots && slots < dailyPurchaseLimit ?
      '<small>Heute noch ' + slots + (slots === 1 ? ' Kauf' : ' Käufe') + '</small>' : '';
    const actions = Object.keys(sexes).map(sex => {
      const label = (sex === 'w' ? 'Weibchen' : 'Männchen') + ' kaufen für ' + format.format(info.price) + ' Tiermünzen';
      return '<button class="primary'+(recommended===sex?' suggested-partner':'')+'" data-action="buy" data-kind="' + kind +
        '" data-sex="' + sex + '" aria-label="' + escapeText(info.name + ' · ' + label) + '"' +
        (available ? '' : ' disabled') + '><span>' + sexIcon(sex) + ' Kaufen</span>' + money(info.price, 'token', true) + '</button>';
    }).join('');
    const buttons='<div class="market-buy-actions">'+actions+'</div>';
    const detail = offer?.affordable ? '<small class="market-pick">Empfohlen</small>' : '';
    return woodPanel(img(kind, 'wiki', true) + escapeText(info.name),
      (hint ? '<p>' + (!slots ? chromeIcon('calendar') : '') + hint + '</p>' : '') + remaining +
      (starting && available && !offer.affordable ?
        '<details><summary>Einzeltier kaufen</summary>'+buttons+'</details>' : buttons), { detail });
  }).join('');
  return '<div class="market-groups">' + (cards || '<p class="empty" role="status">Keine passende Tierart gefunden.</p>') +
    '</div>' + (readyForPen ? '<button class="primary wide market-holding-link" data-open="assign" data-id="' + pen.id +
      '">Tier auswählen <span aria-hidden="true">›</span></button>' : '');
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
  const label = 'Auswildern' + (tokens ? ' · +' + format.format(tokens) + ' Tiermünzen' : '');
  const costs = holdingCount(animals.length) + ' ausgewählt' +
    (hiddenCount ? ' (' + format.format(hiddenCount) + ' außerhalb der Liste)' : '') +
    ' · Kosten ' + format.format(cost) + ' Zoogeld' +
    (zoo.cash < cost ? ' · Es fehlen ' + format.format(Math.ceil(cost-zoo.cash)) + ' Zoogeld' : '');
  button.disabled = zoo.cash < cost;
  if (button.textContent !== label) {
    button.textContent = label;
    button.insertAdjacentHTML('afterbegin', detailIcon('release'));
  }
  if (note.textContent !== costs) note.textContent = costs;
}

function holdingSexCounts(animals) {
  const males = animals.filter(animal => animal.sex === 'm').length;
  return [['m', males, 'Männchen'], ['w', animals.length - males, 'Weibchen']]
    .map(([sex, count, label]) => '<span>' + sexIcon(sex) + ' ' + format.format(count) + ' <span class="sr-only">' + label + '</span></span>').join('');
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
      '<span class="holding-animal-traits">' +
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
  const entries = speciesList.filter(([kind]) => groups.has(kind)).map(([kind, info]) => {
    const group = groups.get(kind);
    return '<button type="button" class="wiki-entry holding-species" data-holding-kind="' + kind + '">' +
      '<img class="wiki-species-art" decoding="async" data-thumbnail="' + speciesImage(kind, "pose-0") + '" alt="" width="56" height="44">' +
      '<span><strong>' + escapeText(info.name) + ' <small>' + holdingCount(group.length) + '</small></strong>' +
      '<span class="holding-group-sexes">' + holdingSexCounts(group) + '</span>' +
      '<small class="holding-space">' + holdingSpaceLabel(kind, group) + '</small></span>' +
      '<span class="office-chevron" aria-hidden="true">›</span></button>';
  }).join('');
  const content = entries ? '<div class="wiki-list">' + entries + '</div>' :
    woodPanel('Keine Tiere',
      '<div class="empty-holding">' + chromeIcon('animal-holding') +
      '<div class="detail-actions"><button class="primary" data-open="market">Zum Tiermarkt</button></div></div>');
  return '<article class="office-home holding-page"><h1 class="page-title" tabindex="-1">Übergangslager</h1>' +
    '<div class="detail-sections">' + pendingPanel() + content + '</div></article>';
}

function nurseryPage() {
  const slots = nurserySlots(zoo);
  const canRaise = zoo.animals.some(animal => !animal.nursery && lifeStage(zoo, animal) === 'Jungtier');
  const cards = slots.map((animal, slot) => {
    const number = slot + 1;
    const portrait = animal ? pixelPortrait(zoo, animal, { showHabitat: false }) :
      (canRaise ? '<span class="nursery-slot-add" aria-hidden="true">+</span>' : chromeIcon('juvenile'));
    const action = animal ? 'data-open="animal" data-id="' + animal.id + '"' :
      !canRaise ? 'disabled' : 'data-open="nursery-species" data-id="' + slot + '" aria-label="Jungtier für Platz ' + number + ' auswählen"';
    const label = animal ? escapeText(animal.name) : 'Platz ' + number + ' · Frei';
    const countdown = animal ? '<small class="nursery-slot-meta">' + detailIcon('clock') + 'Erwachsen in ' +
      realDuration(adulthoodTime(animal) - zoo.time) + '</small>' : '';
    return '<li><button type="button" class="nursery-slot" data-nursery-slot="' + slot + '" ' + action +
      '><span class="nursery-slot-portrait">' + portrait + '</span><strong class="nursery-slot-label">' +
      label + '</strong>' + countdown + '</button></li>';
  }).join('');
  return '<article class="nursery-page"><div class="directory-heading">' + chromeIcon('tiere') +
    '<h1 tabindex="-1">Aufzuchtstation</h1></div><div class="nursery-summary"><strong>' +
    (slots.length ? slots.filter(Boolean).length + ' / ' + slots.length + ' belegt' : 'Hier wachsen Jungtiere weiter.') + '</strong>' +
    '<p>Ausgewachsene Tiere ziehen ins Übergangslager.</p></div>' +
    (slots.length<nurseryCapacity ? woodPanel(slots.length?'Platz '+(slots.length+1)+' von '+nurseryCapacity:'1 Aufzuchtplatz',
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
        escapeText(pen ? penName(zoo, pen) : 'Übergangslager'));
    }).join('');
  } else {
    const counts = new Map();
    for (const animal of candidates) counts.set(animal.kind, (counts.get(animal.kind) ?? 0) + 1);
    items = speciesList.filter(([kind]) => counts.has(kind)).map(([kind, info]) => {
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
          '" data-pen-id="' + pen.id + '">Einziehen lassen</button>' :
          '<button type="button" class="secondary" data-open="pen" data-id="' + pen.id + '">Gehege öffnen</button>') + '</section>';
    }).join('') + '</div><button type="button" class="quiet" data-dialog-cancel>Abbrechen</button></div>';
}

function assignView(pen) {
  const animals = holding().filter(a=>a.kind===pen.kind);
  const match=partnerChoice(zoo,pen).match;
  if (match) animals.sort((a,b)=>Number(b===match)-Number(a===match));
  if (!animals.length) return '<p>Kein passendes Tier im Lager.</p>';
  return '<div class="move-picker"><strong>'+escapeText(penName(zoo,pen))+'</strong>'+
    '<div class="move-list">'+animals.map(a=>'<label class="move-row">'+
      pixelPortrait(zoo,a,{showHabitat:false,compact:true})+
      '<span><strong>'+escapeText(a.name)+'</strong><small>'+animalAgeLabel(a)+' · '+lifeStage(zoo,a)+'</small>'+
      '<span class="holding-animal-traits">'+animalBadge('genes','Gendurchschnitt',recordNumber.format(geneQuality(a))+' %')+
      animalBadge('star','Ansehen',recordNumber.format(animalAppeal(a)))+'</span><small>'+traitLabel(a)+'</small></span>'+
      '<input type="checkbox" data-move-id="'+a.id+'"></label>').join('')+'</div>'+
    '<footer><p role="status"></p><button class="primary wide" data-move-confirm disabled>Ins Gehege</button></footer></div>';
}

function moveIds() {
  return [...modal.querySelectorAll('[data-move-id]:checked')].map(el=>Number(el.dataset.moveId));
}

function updateMovePicker() {
  const picker=modal.querySelector('.move-picker');
  if(!picker) return;
  const pen=penById(view.id);
  if (!pen) return closeView();
  const check=moveCheck(zoo,pen);
  const ids=moveIds();
  const free=pen.capacity-residents(zoo,pen.id).length;
  const error=check(ids);
  let reason='';
  for (const box of picker.querySelectorAll('[data-move-id]')) {
    const blocked=!box.checked && check([...ids,Number(box.dataset.moveId)]);
    box.disabled=Boolean(blocked);
    box.closest('label').classList.toggle('blocked',box.disabled);
    if(blocked) reason=blocked;
  }
  const status=error || (ids.length===free?'Alle freien Plätze ausgewählt.':
    !picker.querySelector('input:enabled:not(:checked)') && reason ? reason :
    free+' '+(free===1?'Platz frei':'Plätze frei'));
  picker.querySelector('[role=status]').textContent=ids.length===free && !error ? status : ids.length+' ausgewählt · '+status;
  picker.querySelector('button').disabled=!ids.length || Boolean(error);
}

modal.addEventListener('change',event=>{
  if(event.target.matches('[data-move-id]')) updateMovePicker();
});

function settingsView() {
  return '<div class="office-view"><button class="primary wide" data-action="update">Nach Updates suchen</button></div>';
}

// Navigation is deliberately read-only: the tutorial opens the relevant
// existing page or selection dialog, but never buys or builds for the player.
function tutorialPen() {
  const groups=residentsByPen(zoo);
  const occupied = zoo.pens.filter(pen => groups.get(pen.id)?.length);
  const selected = occupied.find(pen=>pen.id===activePenId);
  return selected ?? occupied[0] ?? zoo.pens.find(p=>holding().some(a=>a.kind===p.kind)) ?? zoo.pens[0];
}

function availableTutorialSelection(id) {
  const hasWaitingAnimal = holding().some(animal => canBuildEnclosure(zoo, animal));
  if (id === 'build' && !zoo.pens.length && !hasWaitingAnimal) return 'buy';
  if (['settle', 'welfare', 'breeding'].includes(id) && !zoo.pens.length) return hasWaitingAnimal ? 'build' : 'buy';
  if (id === 'welfare' && !zoo.animals.some(animal => penById(animal.pen))) return 'settle';
  return id;
}

// Vor dem ersten Bau kann der Spieler noch ohne Baukosten umplanen.
function starterWithoutPartner() {
  if(zoo.pens.length || zoo.animals.length!==1)return null;
  const [animal]=zoo.animals;
  return !animal.bred && zoo.tokens<species[animal.kind].price ? animal : null;
}

function navigateTutorialStep(id) {
  const pen = (id==='breeding' && zoo.pens.find(p=>pairInPen(zoo,p))) || tutorialPen();
  if (id === 'buy') {
    marketSearch = null;
    goToPage('office', marketRoute);
  } else if (id === 'build') {
    const single=starterWithoutPartner();
    if(single && activeAnimalId!==single.id){ openAnimal(single.id); return; }
    if (!holding().some(animal => canBuildEnclosure(zoo, animal))) {
      navigateTutorialStep('buy');
      return;
    }
    goToPage('zoo');
    showView('build', null, null);
  } else if (id === 'settle') {
    if (!pen) { navigateTutorialStep('build'); return; }
    if (!zoo.animals.length) { navigateTutorialStep('buy'); return; }
    if (!residents(zoo,pen.id).length && !holding().some(a=>a.kind===pen.kind) && holding().some(a=>canBuildEnclosure(zoo,a))) { navigateTutorialStep('build'); return; }
    const {match,returnable}=partnerChoice(zoo,pen);
    if (returnable) { openAnimal(returnable.id); return; }
    if (match) {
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
    openPen(pen.id, false, 'zucht');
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
      const single=starterWithoutPartner();
      if(single){
        text='Für den Partner fehlen '+(species[single.kind].price-zoo.tokens)+' Tiermünzen. Vor dem Bau kannst du dein Tier zurückgeben.';
        if(!dialog && activeAnimalId!==single.id)label='Tierakte öffnen';
      } else if (!waiting && !dialog) {
        text = 'Wähle ein Tier im Tiermarkt.';
        if (!shopping) label = 'Zum Tiermarkt';
      } else if (dialog==='build-config') text=buildChoice(view.id)?.animal?'Dein Tier zieht direkt ein.':'Nach dem Bau kannst du Tiere einsetzen.';
      else if (dialog!=='build') label = 'Gehege bauen';
      break;
    }
    case 'settle': {
      if (!pen) { label = 'Gehege bauen'; break; }
      if(!zoo.animals.length){
        text='Wähle eine empfohlene Tierart.';
        if(!shopping || marketPen())label='Zum Tiermarkt';
        break;
      }
      if(!residents(zoo,pen.id).length && !holding().some(a=>a.kind===pen.kind) && holding().some(a=>canBuildEnclosure(zoo,a))){
        text='Baue deinem Tier ein Zuhause.';
        if(!dialog)label='Gehege bauen';
        break;
      }
      const {match,sex,returnable}=partnerChoice(zoo,pen);
      const info=species[pen.kind];
      if (['assign', 'place'].includes(dialog)) {
        if(match)text='Wähle '+match.name+' und tippe auf „Ins Gehege“.';
        break;
      }
      if (match) {
        text = match.name+' wartet im Übergangslager.';
        label = 'Einziehen lassen';
      } else {
        const shortfall=info.price-zoo.tokens;
        text = shortfall>0 ? 'Es fehlen '+shortfall+' Tiermünzen. Gekaufte Tiere kannst du in der Tierakte zurückgeben.' :
          info.name+' · '+(sex ? 'Wähle ein '+(sex==='m'?'Männchen (♂)':'Weibchen (♀)')+'.' : 'Wähle ein erwachsenes Tier.');
        if (returnable) {
          if (activeAnimalId!==returnable.id) label='Tierakte öffnen';
          else text='Mit „Zurückgeben“ erhältst du den Kaufpreis zurück.';
        } else if (!shopping || marketPen()?.id !== pen.id || dialog) label = 'Zum Tiermarkt';
      }
      break;
    }
    case 'welfare':
      acknowledge = Boolean(!dialog && penById(animalById(activeAnimalId)?.pen));
      if (acknowledge) text='Der Gendurchschnitt fasst alle vier Gene zusammen.';
      else label = 'Tierakte öffnen';
      break;
    case 'stand':
      if (officeSection() !== 'gastronomie-bauen' || dialog) label = 'Verkaufsstände bauen';
      break;
    case 'breeding':
      acknowledge = Boolean(!dialog && activePenId && penSection() === 'zucht');
      if (acknowledge) {
        const b=breedingOverview(zoo,pen);
        text=b.due?'Nachwuchs ist unterwegs!':b.next?'Dein Zuchtpaar ist bereit. Jetzt heißt es warten!':b.status+'.';
      } else label = 'Zur Zucht';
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
    '<h2>' + escapeText(step.id==='build' && starterWithoutPartner() ? 'Dein erstes Zuchtpaar' : step.title) + '</h2><p>' + escapeText(text) + '</p>' +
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

let guideTarget;
function renderTutorialGuide() {
  const step = currentTutorialStep(zoo);
  const target = step && ({
    buy: '.market-buy-actions button:not(:disabled)',
    build: !starterWithoutPartner() && modal.open ? 'dialog #config-submit:not(:disabled),dialog [data-open="build-config"]' : '',
    settle: modal.open ? 'dialog .move-row:not(.blocked)' : '.suggested-partner:not(:disabled)',
    stand: '[data-action="stand"]:not(:disabled)'
  })[step.id];
  const next=target ? document.querySelector(target) : null;
  if(next!==guideTarget){
    guideTarget?.classList.remove('guide-target');
    next?.classList.add('guide-target');
    guideTarget=next;
  }
  const modalGuide = modal.querySelector('#tutorial-modal-guide');
  const relevantDialog = ['build', 'build-config', 'assign', 'place', 'animal-add'].includes(view?.key);
  setTutorialGuide(document.querySelector('#tutorial-guide'), step && !modal.open ? tutorialGuideMarkup(step) : '');
  setTutorialGuide(modalGuide, step && modal.open && relevantDialog ? tutorialGuideMarkup(step) : '');
}

const taskCounter = t => format.format(t.value) + ' / ' + format.format(t.target);

// Zwischen Serverantworten läuft die Anzeige ohne zusätzliche Cloud-Abfragen.
function dailyDay() {
  return chestDay(cloud ? zoo.updated + (performance.now() - lastConfirmed) : Date.now());
}

function dailyChestPanel() {
  const day = dailyDay();
  const prize = zoo.taskBook.dailyChest;
  const content = prize?.day >= day
    ? '<div class="starter-row" data-claimed><span>✓ Abgeholt</span>' +
      (prize.cash ? money(prize.cash,'coin',true) : money(prize.tokens,'token',true)) +
      '</div><small>Neue Kiste ab 00:00 Uhr</small>'
    : '<button type="button" class="primary wide" data-open-chest="' + day + '">Kiste öffnen</button>';
  return woodPanel('Tageskiste', '<div data-chest-day="' + day + '">' + content + '</div>');
}

// Beim Zählen bleiben Scrollposition und Fokus im offenen Buch erhalten.
function refreshTasks() {
  if (view?.key !== 'task-book') return;
  const day = dailyDay();
  if (modal.querySelector('[data-chest-day]')?.dataset.chestDay !== day ||
      (zoo.taskBook.dailyChest?.day >= day && modal.querySelector('[data-open-chest]'))) return updateView();
  for (const t of starterProgress(zoo)) {
    const field = modal.querySelector('[data-task-value="' + t.id + '"]');
    if (!field) continue;
    if (t.status) return updateView();
    if (field.textContent !== taskCounter(t)) field.textContent = taskCounter(t);
  }
}

function taskBookView() {
  const state = syncTutorialProgress(zoo);
  const current = currentTutorialStep(zoo);
  const tutorial = state.status === 'completed' ? woodPanel('Tutorial abgeschlossen',
    '<button class="secondary wide" data-tutorial-read="buy">Erste Schritte nachlesen</button>') : state.status === 'skipped' ?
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
  const list = starterProgress(zoo);
  const collected = list.filter(t => t.status === 'claimed').length;
  const tasks = woodPanel(taskGroups[0].title,
    '<ul class="task-book-steps">' + list.map(t => {
      const claimed = t.status === 'claimed';
      const action = claimed ? '<span>✓ Abgeholt</span>' : t.status === 'ready'
        ? '<button type="button" class="primary" data-claim-task="' + t.id +
          '" aria-label="Abholen – ' + escapeText(t.title) + '">Abholen</button>'
        : '<span data-task-value="' + t.id + '">' + taskCounter(t) + '</span>';
      return '<li class="starter-row"' + (claimed ? ' data-claimed' : '') + '><div>' +
        escapeText(t.title) + '<div class="starter-reward">' + money(t.cash,'coin',true) +
        money(t.tokens,'token',true) + '</div></div>' + action + '</li>';
    }).join('') + '</ul>', { detail:'<small>' + collected + ' / ' + list.length + '</small>' });
  return '<div class="task-book">' + tutorial + dailyChestPanel() + tasks +
    '<button type="button" class="quiet" data-open="faq">Hilfe öffnen</button></div>';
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
        '<p>In der Tierakte siehst du den aktuellen Status und bei Trächtigkeit oder Zuchtpause die verbleibende Zeit.</p>'],
      ['Was kostet die Auswilderung?', '<p>Im Tier-Wiki stehen die Kosten je Art. Jungtiere kosten die Hälfte des Erwachsenenpreises, Senioren ein Fünftel. Die Reserve gilt nur für die Automatik.</p>'],
      ['Wie schütze ich Zuchttiere?', '<p>Unter Gehege → Automatik legst du getrennte Grenzen für normale Jungtiere und Albinos fest. Ab der Grenze bleibt das Tier. „Albinos immer behalten“ hat Vorrang. Senioren können auf einen passenden, nicht verwandten Nachfolger warten. Offene Vorgänge findest du im Übergangslager und in den Finanzen.</p>'],
      ['Was passiert bei einer Geburt im vollen Gehege?', '<p>Die freiwillige Auswilderung prüft neue Jungtiere zuerst. Verbleibende Jungtiere belegen freie Plätze. Alle weiteren ziehen ins Übergangslager. Unter Automatik kannst du mit „Zucht pausieren“ neue Versuche verhindern. Bestehende Trächtigkeiten laufen weiter.</p>'],
      ['Wie wirkt sich Fruchtbarkeit aus?', '<p>Jede Tierart hat eine feste Basischance. Bei 50 % Fruchtbarkeit hat das Männchen einen Versuch pro Runde. Bei 100 % bekommt es mit 50 % Wahrscheinlichkeit einen zweiten Versuch. Die Fruchtbarkeit des Weibchens verändert die Basischance um bis zu ±25 %. Aus 20 % werden so 15 bis 25 %.</p>'],
    ]],
    ['Tierhaltung und Aufzucht', [
      ['Welche Haltungsgrenzen gelten?', '<p>Das Wiki zeigt die Höchstzahlen für ausgewachsene Männchen und Weibchen einschließlich Senioren. Ein festes Verhältnis gibt es nicht. Jungtiere brauchen nur einen Platz. Beim Erwachsenwerden ziehen sie ins Übergangslager, falls ihre Grenze erreicht ist.</p>' +
        '<button type="button" class="primary" data-page="wiki">Zum Tier-Wiki</button>'],
      ['Was ist der Unterschied zwischen Übergangslager und Aufzuchtstation?', '<p>Im Übergangslager pausiert das Alter. ' +
        'Die Aufzuchtstation kostet 5.000 Zoogeld inklusive eines Platzes. Du kannst einzeln auf bis zu ' + nurseryCapacity + ' Plätze erweitern. Hier wachsen Jungtiere weiter. Sobald sie erwachsen sind, kehren sie automatisch ins Übergangslager zurück.</p>' +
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
      ['Was verrät die Genanalyse?', '<p>Das Genlabor bestimmt einmalig für Zoogeld, ob ein Tier die Anlage trägt. Der Befund bleibt gespeichert. Nach der Geburt eines Albinos sind seine Eltern automatisch bekannt. Bei allen anderen unklaren Fällen steht „Unbekannt“.</p><button class="primary" data-open="genlabor">Zum Genlabor</button>'],
      ['Was passiert, wenn ich länger nicht spiele?', '<p>Dein Zoo läuft bis zu 24 Stunden weiter. Danach beginnt die Winterpause, bis du wieder spielst.</p>' +
        '<p>Welche Todesfälle, Geburten und Trächtigkeiten du bei der Rückkehr im Bericht siehst, stellst du je Gehege unter <strong>Automatik</strong> ein.</p>'],
    ]],
  ];
  const panels = sections.map(([title, questions]) => woodPanel(title, '<div class="faq-questions">' +
    questions.map(([question, answer]) => '<details class="faq-question"><summary><span>' + question +
      '</span>' + chromeIcon('map-chevron') + '</summary><div class="faq-answer">' + answer + '</div></details>').join('') +
    '</div>')).join('');
  return '<article class="office-home faq-page"><h1 class="page-title" tabindex="-1">Hilfe</h1>' +
    '<div class="detail-sections">' + tutorialFaqPanel() + panels + '</div></article>';
}

function researchUnlockPanel() {
  const shortfall = Math.max(0, Math.ceil(researchStationCost - zoo.cash));
  return '<div class="wood-dialog-panel">' +
    '<p>Genlabor jetzt für einmalig ' + format.format(researchStationCost) + ' Zoogeld freischalten?</p>' +
    '<button type="button" class="primary wide" data-action="unlock-research"' + (shortfall ? ' disabled' : '') +
    '><span>Jetzt freischalten</span>' + money(researchStationCost, 'coin', true) + '</button>' +
    (shortfall ? '<p class="research-unlock-shortfall">Dir fehlen ' + format.format(shortfall) + ' Zoogeld.</p>' : '') + '</div>';
}

function genLabPage() {
  const unknown = zoo.animals.filter(a => traitStatus(a) === 'unknown');
  const lab = woodPanel('Albino-Anlage',zoo.research.unlocked ? (unknown.length ? unknown.map(a =>
    '<div class="detail-actions"><button class="secondary" data-open="animal" data-id="' + a.id + '">' +
    escapeText(a.name) + '</button>' + analysisButton(a) + '</div>').join('') :
    '<p>Alle Befunde sind bekannt.</p>') : '<p>Finde heraus, welche Tiere die Albino-Anlage tragen.</p><button class="primary" data-open="research-unlock">Genlabor freischalten</button>');
  return '<article class="office-home genlabor"><h1 class="page-title" tabindex="-1">Genlabor</h1>' +
    '<div class="detail-sections">' + lab + '</div></article>';
}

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
    .filter(({ type }) => type === 'birth' || type === 'death' || type === 'release' || type === 'refund')
    .sort((a, b) => a.time - b.time)
    .map(({ type, message }) => ({ type, message })));
  const content = JSON.stringify(months);
  if (body.dataset.content === content) return;
  body.dataset.content = content;
  body.innerHTML = months.map((entries, index) => entries.length ? '<section><h2>Monat ' + (index + 1) + '</h2>' +
    '<ul>' + entries.map(({ type, message }) => '<li>' +
      (type === 'birth' ? chromeIcon('juvenile') : type === 'refund' ? chromeIcon('coin') : detailIcon(type)) +
      '<span>' + escapeText(message) + '</span></li>').join('') + '</ul></section>' : '').join('') || '<p>Noch keine Einträge.</p>';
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

// Lokale Aktionen und abgelehnte Cloud-Befehle erklären denselben aktuellen Zustand.
function actionProblem(action,animal,pen,kind) {
  if (action === 'daily-chest') return 'Tageskiste aktualisiert.';
  const missing=cost=>'Dir fehlen '+format.format(Math.ceil(cost-zoo.cash))+' Zoogeld.';
  switch(action){
    case 'buy':
      if(!kind || !species[kind]) return 'Wähle die Tierart erneut im Tiermarkt.';
      if(!remainingPurchases(zoo,kind))return 'Tageslimit erreicht. Ab 00:00 Uhr kannst du wieder kaufen.';
      if(zoo.tokens<species[kind].price)return 'Dir fehlen '+(species[kind].price-zoo.tokens)+' Tiermünzen.';
      return 'Prüfe das aktuelle Angebot im Tiermarkt.';
    case 'assign-group': return 'Die Auswahl passt nicht mehr ins Gehege.';
    case 'build-habitat': return 'Prüfe Gehege und Zoogeld.';
    case 'assign': case 'place':
      if(!pen || !animal || !isInHolding(animal))return 'Öffne „Tiere“ und wähle erneut ein Tier.';
      if(pen.kind!==animal.kind)return 'Wähle ein Gehege derselben Tierart.';
      if(residents(zoo,pen.id).length>=pen.capacity)return 'Gehege voll. Schaffe einen freien Platz.';
      if(atAdultLimit(zoo,pen,animal))return 'Haltungsgrenze für '+(animal.sex==='m'?'Männchen':'Weibchen')+' erreicht.';
      return 'Prüfe das Gehege unter „Tiere“.';
    case 'demolish': return pen?'Bringe zuerst alle Tiere ins Übergangslager.':'Das Gehege existiert nicht mehr.';
    case 'release-holding': {
      const quote=holdingReleaseQuote();
      return zoo.cash<quote.cost?missing(quote.cost):'Wähle die Tiere im Übergangslager erneut aus.';
    }
    case 'release': case 'return': case 'analyze': {
      if(!animal)return 'Dieses Tier ist nicht mehr im Zoo.';
      if(action==='return')return 'Nur gekaufte Tiere kannst du zurückgeben.';
      if(action==='analyze' && traitStatus(animal)!=='unknown')return 'Der Befund steht in der Tierakte.';
      const cost=action==='analyze'?genetics[animal.kind].analysis:releaseReward(zoo,animal).cost;
      return zoo.cash<cost?missing(cost):'Öffne die Tierakte erneut.';
    }
    case 'build': if(animal && zoo.cash<enclosurePlans[animal.kind].basePrice)return missing(enclosurePlans[animal.kind].basePrice);
      return 'Wähle im Übergangslager ein Tier ohne Gehege.';
    case 'raise': return 'Wähle ein Jungtier und einen freien Aufzuchtplatz.';
    default: return 'Der Spielstand hat sich geändert. Wähle die Aktion erneut.';
  }
}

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
      prompt: animal.name + ' am Tiermarkt zurückgeben?', tokens: species[animal.kind].price };
  }
  const { cost, tokens } = releaseReward(zoo, animal);
  if (zoo.cash < cost) return null;
  return { action, id, label: 'Tier auswildern', prompt: animal.name + ' dauerhaft auswildern?', breakdown:releaseBreakdown([animal]), cost,
    ...(animal.bred ? { tokens } : { note: 'Gekaufte Tiere bringen beim Auswildern keine Belohnung.' }) };
}

function confirmationView({ action, id, label, prompt, note, cost, tokens, breakdown=[] }) {
  const values = [
    ...breakdown,
    ...(cost === undefined ? [] : [['Kosten', gold(cost)]]),
    ...(tokens === undefined ? [] : [[action === 'return' ? 'Erstattung' : 'Belohnung', money(tokens, 'token', true)]]),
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
    'build-config': [species[buildChoice(id)?.kind]?.enclosureName.replace(/gehege$/,'\u00adgehege'), () => configView(buildChoice(id))],
    'animal-add': [pen && 'Tier einsetzen', () => animalAddView(pen)],
    assign: [pen && 'Aus Lager hinzufügen', () => assignView(pen)],
    'nursery-species': [officeSection() === 'aufzuchtstation' && Number.isInteger(id) && id >= 0 &&
      id < zoo.nurseryPlaces && 'Jungtier aufnehmen', () => nurseryPicker(id)],
    'nursery-animals': [officeSection() === 'aufzuchtstation' && species[id?.kind]?.name,
      () => nurseryPicker(id.slot, id.kind)],
    place: [isInHolding(animal) && 'Tier ins Gehege setzen', () => placeView(animal)],
    visitors: ['Besucher', visitorsView],
    'task-book': ['Aufgabenbuch', taskBookView],
    settings: ['Einstellungen', settingsView],
    'research-unlock': [!zoo.research.unlocked && 'Genlabor freischalten', researchUnlockPanel],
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
  if (key==='assign') updateMovePicker();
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
  const choice=buildChoice(id);
  if(!choice) return updateConfig(event.target);
  const {kind,animal}=choice;
  if(cloud && !(animal ? await submitCloud('build',{animalId:animal.globalId}) :
    await submitCloud('build-habitat',{kind}))) return;
  const pen = cloud ? zoo.pens.find(p=>p.kind===kind) :
    animal ? buildEnclosure(zoo,id) : buildHabitat(zoo,kind);
  if (!pen) {
    updateConfig(event.target);
    if (event.target.isConnected) toast('Prüfe das verfügbare Zoogeld.');
    return;
  }
  save();
  openPen(pen.id);
  toast(animal ? animal.name + ' ist eingezogen.' : 'Gehege gebaut.');
});

function runAction(data) {
  const id = Number(data.id);
  switch (data.action) {
    case 'demolish': return demolish(zoo, id) && 'Gehege abgerissen.';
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
    case 'stand-setting': return configureStand(zoo,id,data.setting,data.product??'',Number(data.value)) && 'Gespeichert.';
    case 'stand-upgrade': return upgradeStand(zoo,id) && 'Verkaufsstand ausgebaut.';
    case 'stand': return buildStand(zoo, data.kind) && 'Stand eröffnet.';
    case 'buy': return buy(zoo, data.kind, data.sex) && 'Tier wartet im Übergangslager.';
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
      return 'Gespeichert.';
    }
    case 'enclosure-upgrade': return upgradeEnclosure(zoo, id) && 'Ein Tierplatz freigeschaltet.';
    case 'analyze': return analyzeAnimal(zoo,id) && animalById(id).name + ' · ' + traitLabel(animalById(id));
    case 'unlock-research': return unlockResearch(zoo) && 'Genlabor freigeschaltet.';
    default: return false;
  }
}

document.addEventListener('click', async event => {
  if(cloudBusy||connection?.locked)return;
  const button = event.target.closest('button');
  if (!button || button.type === 'submit' && button.form) return;
  const data = button.dataset;
  if (data.openChest && view?.key === 'task-book') {
    if (cloud) {
      if (!await submitCloud('daily-chest',{day:data.openChest})) return;
    } else {
      // Lokale Spielstände können in mehreren Tabs desselben Kontos offen sein.
      const collect = () => {
        if (!session.current() || session.deleting) return false;
        syncTime(false, false);
        const next = structuredClone(zoo);
        if (!claimDailyChest(next, Date.now(), data.openChest)) return false;
        try { store.save(next); } catch {
          toast('Kiste konnte nicht gespeichert werden.');
          return false;
        }
        zoo = next;
        return true;
      };
      const ok = navigator.locks
        ? await navigator.locks.request('meinzoo-daily-' + session.uid, collect)
        : collect();
      if (!ok) return updateView();
    }
    updateHeader();
    updateView();
    const prize = zoo.taskBook.dailyChest;
    toast('+' + (prize.cash ? format.format(prize.cash) + ' Zoogeld' : prize.tokens + ' Tiermünzen'));
    return;
  }
  if (data.claimTask && view?.key === 'task-book') {
    syncTime();
    if (cloud) {
      if (!await submitCloud('task-claim',{id:data.claimTask})) return;
    } else if (!claimTask(zoo, data.claimTask)) return updateView();
    const saved = save();
    updateHeader();
    updateView();
    if (saved !== false) toast('Belohnung abgeholt!');
    return;
  }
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
        if (ensureTaskBook(zoo).status === 'completed') toast('Tutorial geschafft!');
      }
    }
    return;
  }
  if (data.moveConfirm !== undefined && view?.key==='assign') {
    const ids=moveIds(), id=view.id;
    syncTime();
    const pen=penById(id);
    if (!pen || !ids.length || moveCheck(zoo,pen)(ids)) {
      updateView();
      toast('Auswahl geändert. Bitte erneut prüfen.');
      return;
    }
    if (cloud) {
      if (!await submitCloud('assign-group',{penId:pen.globalId,animalIds:ids.map(i=>animalById(i).globalId)})) return;
    } else if (!assignGroup(zoo,ids,id)) return;
    save();
    openPen(id,false,'tiere');
    toast(ids.length===1?'Tier eingezogen.':ids.length+' Tiere eingezogen.');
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
      setWikiTab(app, wikiState, zoo, data.wikiTab);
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
  } else if (data.open === 'genlabor') {
    goToPage('office', '#buero/genlabor');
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
    showView(data.open, data.open==='build-config' && data.kind ? data.kind : data.id === undefined ? null : Number(data.id));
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
        toast(actionProblem(data.action,animalById(id),penById(id)));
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
    // Die Sofortschalter dürfen den noch ungespeicherten Entwurf darunter nicht zurücksetzen.
    const releaseDraft = data.action === 'breeding-automation' && app.querySelector('.release-settings[data-dirty]');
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
        toast(actionProblem('buy',null,null,data.kind));
        return;
      }
      if (data.action === 'place') updateView();
      toast(actionProblem(data.action,animalById(Number(data.id)),penById(Number(data.penId ?? view?.id))));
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
      if (releaseDraft && releaseDraft.dataset.releasePen === data.id) {
        app.querySelector('.release-settings[data-release-pen="' + Number(data.id) + '"]')?.replaceWith(releaseDraft);
      }
      app.querySelector('[data-action="' + data.action + '"][data-setting="' + data.setting + '"]')?.focus({ preventScroll: true });
    }
    if (removedAnimal?.id === activeAnimalId) {
      leaveAnimal(removedAnimal);
    } else if (data.confirm !== undefined || data.action === 'stand-design' || data.action === 'entrance-design') {
      closeView();
    } else if (data.action === 'unlock-research' && view?.key === 'research-unlock') {
      closeView();
      app.querySelector('.genlabor h1')?.focus({ preventScroll: true });
    } else if (data.action === 'place') {
      backView();
    } else if (data.action === 'raise' && view?.key === 'nursery-animals') {
      closeView();
      app.querySelector('[data-nursery-slot="' + Number(data.nurserySlot) + '"]')?.focus({ preventScroll: true });
    } else {
      updateView();
    }
    renderTutorialGuide();
    toast(message, data.action === 'breeding-automation');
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

function syncTime(returning = false, persist = true) {
  if(cloud){
    if(connection.locked)return null;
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
  if (persist) save();
  if (wasPaused) toast('Dein Zoo ist aus der Winterpause zurück.');
  return report;
}

function enclosureUpgradeShortfall(id) {
  const pen = penById(id);
  const price = pen && enclosureUpgradePrice(zoo, pen);
  return price ? Math.max(0, Math.ceil(price - zoo.cash)) : 0;
}

function refresh(returning = false) {
  if(cloudBusy||connection?.locked)return;
  const office = page === 'office' ? officeSection() : null;
  const shopping = office === 'tierkauf';
  const inNursery = office === 'aufzuchtstation';
  const inAnimalDirectory = page === 'office' && !activeAnimalId && managementPage()?.view === 'animals';
  // Änderungen an Kontostand oder Tierbestand lösen die gleiche Prüfung wie
  // beim Öffnen aus. Ein separater Preischeck würde Ausbaustufe und Ansehen übergehen.
  const snapshot = () => {
    const selected = animalById(activeAnimalId);
    const section = penSection();
    return JSON.stringify([zoo.log[0],
      office==='finanzen' && zoo.ledger.net,
      office==='gastronomie-bauen' && zoo.cash,
      activeStandId && [standById(activeStandId)?.declined,standById(activeStandId)?.sold,standById(activeStandId)?.lost,waitingParties(standById(activeStandId)??{}),zoo.cash],
      section==='zucht' && zoo.animals.filter(a=>a.pen===activePenId).map(a=>[a.retryAt>zoo.time, a.nextAttempt && realDuration(a.nextAttempt-zoo.time), a.pregnancy && realDuration(a.pregnancy.due-zoo.time)]),
      section==='statistik' && zoo.gate.records?.[activePenId],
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
      office === 'genlabor' && zoo.research.unlocked &&
        zoo.animals.filter(a => traitStatus(a) === 'unknown').map(a => zoo.cash >= genetics[a.kind].analysis),
      view?.key === 'research-unlock' && Math.max(0, Math.ceil(researchStationCost - zoo.cash)),
      activePenId && [
        penSection() === 'verwaltung' && enclosureUpgradeShortfall(activePenId)], zoo.cash > 0]);
  };
  const before = snapshot();
  const lastLog = zoo.log[0];
  const report = syncTime(returning);
  const after = snapshot();
  syncVisitors(zoo);
  updateHeader();
  refreshTasks();
  if (shopping) updateMarket(before !== after);
  const inDiary = office === 'tagebuch';
  if (inDiary) updateDiary();
  if (before !== after) {
    const editingLayout = office === 'aufbau' && !activeAnimalId;
    if (!app.querySelector('.release-settings[data-dirty]') && page !== 'wiki' && !['faq', 'konto'].includes(office) && !editingLayout && !shopping && !inDiary) {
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
    if (view?.key==='assign') updateMovePicker();
    else if (!['build-config', 'return-report'].includes(view?.key)) updateView();
    if (!returning && view?.key !== 'return-report' && zoo.log[0]?.message !== lastLog?.message) toast(zoo.log[0].message);
  }
  showReturnReport(report);
  renderTutorialGuide();
  updateHoldingRelease();
  const form = modal.querySelector('#config');
  if (form) updateConfig(form);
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
  if(document.hidden||session.deleting||cloudBusy||connection?.locked)return;
  if(cloud&&(returning||performance.now()-lastConfirmed>=120000)){
    const reply=await submitCloud('resume');
    if(!reply)return;
    if(!app.querySelector('.release-settings[data-dirty]')&&!['konto','aufbau'].includes(officeSection()))renderPage();
    if(returning)showReturnReport(collectReturnReport(zoo,reply.report));
  }
  refresh(returning);
}
if(cloud){
  window.addEventListener('offline',()=>pauseCloud());
  if(!navigator.onLine)pauseCloud();
}
setInterval(()=>refreshSession(),1000);
document.addEventListener('visibilitychange',()=>refreshSession(true));
