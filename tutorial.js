import { breedingPartners, canAssign, closeFamily, lifeStage, residents, isInHolding, species,
  remainingPurchases, enclosurePlans, hasEnclosure, readyToConceive } from './game.js';

// Der kurze Hinweis begleitet die Aktion. Die ausführliche Erklärung bleibt in der Hilfe.
export const tutorialSteps = [
  { id: 'buy', title: 'Wähle dein erstes Tier', explanation: 'Bei „Empfohlen“ reicht dein Geld für ein Paar und das Gehege.',
    faq: 'Jeder Kauf bringt dir ein Tier. Für ein Paar brauchst du ein Männchen (♂) und ein Weibchen (♀) derselben Art. Gekaufte Tiere warten im Übergangslager. Über die Tierakte kannst du sie zum Kaufpreis zurückgeben.' },
  { id: 'build', title: 'Baue deinem Tier ein Zuhause', explanation: 'Wähle das passende Gehege.',
    faq: 'Du bezahlst das Gehege mit Zoogeld. Du kannst auch vor dem Tierkauf bauen. Unter „Tiere“ setzt du die Tiere ein. Unter Verwaltung kannst du weitere Plätze kaufen.' },
  { id: 'settle', title: 'Finde einen passenden Partner', explanation: 'Lass ein Männchen und ein Weibchen derselben Art zusammen einziehen.',
    faq: 'Tippe unter „Tiere“ auf „Tier einsetzen“. Du kannst ein Tier kaufen oder aus dem Übergangslager holen. Nur erwachsene Tiere, die nicht eng verwandt sind, bilden ein Zuchtpaar.' },
  { id: 'welfare', title: 'Entdecke die Eigenschaften deiner Tiere', explanation: 'Öffne eine Tierakte und sieh dir die Gene an.',
    faq: 'Die Tierakte zeigt Gene, Alter und Haltungsgrenzen. Senioren zählen zur Grenze ihres Geschlechts. Ein Jungtier zieht bei der Geschlechtsreife ins Übergangslager, wenn die Grenze erreicht ist.', manual: true },
  { id: 'stand', title: 'Eröffne deinen ersten Verkaufsstand', explanation: 'Wähle einen Automaten für deinen Zoo.',
    faq: 'Im Büro unter „Verkaufsstände bauen“ startest du mit einem Automaten. Mehr Zoo-Ansehen schaltet den Ausbau frei. Den Umsatz findest du unter Finanzen.' },
  { id: 'breeding', title: 'Schau nach deinem Zuchtpaar', explanation: 'Öffne die Zucht im Gehege.',
    faq: 'Die Zucht läuft automatisch. Die Fruchtbarkeit beeinflusst die Versuche und die Chance auf Nachwuchs. Unter Automatik kannst du neue Versuche pausieren. Bestehende Trächtigkeiten laufen weiter.', manual: true },
];

// Ein vorhandenes Paar zählt auch während einer Trächtigkeit oder Zuchtpause.
export function pairInPen(zoo, pen) {
  return residents(zoo,pen.id).some(a => a.sex === 'm' && breedingPartners(zoo,a).partners.length);
}

export function partnerChoice(zoo,pen) {
  const adults = residents(zoo,pen.id).filter(a => lifeStage(zoo,a)==='Erwachsen');
  const match = zoo.animals.find(a => isInHolding(a) && a.kind===pen.kind &&
    lifeStage(zoo,a)==='Erwachsen' && (!adults.length || adults.some(b=>a.sex!==b.sex && !closeFamily(a,b))) && canAssign(zoo,a,pen));
  const sex = adults.length ? (adults.some(a=>a.sex==='m') ? 'w' : 'm') : null;
  const returnable = !match && zoo.tokens<species[pen.kind].price ?
    zoo.animals.find(a=>!a.bred && a.kind===pen.kind && isInHolding(a)) ?? adults.find(a=>!a.bred) : null;
  return {match,sex,returnable};
}

export function pairOffer(zoo,kind,now) {
  const price = species[kind].price * 2;
  return {price, affordable: zoo.tokens >= price && (hasEnclosure(zoo,kind) || zoo.cash >= enclosurePlans[kind].basePrice) &&
    remainingPurchases(zoo,kind,now)>=2};
}

export function breedingOverview(zoo,pen) {
  const group = residents(zoo,pen.id);
  const fathers = group.filter(a=>a.sex==='m' && lifeStage(zoo,a)==='Erwachsen');
  const females = new Set();
  const males = [];
  let related=false;
  for(const male of fathers){
    const pairs = breedingPartners(zoo,male);
    related ||= pairs.familyOnly;
    const ready = pairs.partners.filter(f=>readyToConceive(zoo,f));
    if(ready.length)males.push(male);
    ready.forEach(f=>females.add(f));
  }
  const due = group.filter(a=>a.pregnancy).map(a=>a.pregnancy.due);
  const active = !pen.breedingPaused && males.length>0;
  const status = pen.breedingPaused ? 'Zucht pausiert' : active ? 'Zucht aktiv' :
    due.length ? 'Nachwuchs erwartet' : pairInPen(zoo,pen) ? 'Noch kein Weibchen bereit' :
    related ? 'Tiere sind eng verwandt' : 'Kein passender Partner';
  const times = males.map(a=>a.nextAttempt).filter(Number.isFinite);
  return {status,males:males.length,females:females.size,
    next:active && times.length ? Math.min(...times) : null, due:due.length ? Math.min(...due) : null};
}

const stepIds = new Set(tutorialSteps.map(step => step.id));
export const tutorialStep = id => tutorialSteps.find(step => step.id === id);

// No actual task targets or rewards until the economy/ balancing is agreed.
// Future groups can use stable IDs and independent progress/reward records.
export const taskGroups = [
  { id: 'one-time', title: 'Aufgaben', tasks: [] },
];

export function ensureTaskBook(zoo, newPlayer = false) {
  const book = zoo.taskBook ??= { version: 1, tutorial: {}, progress: {} };
  const state = book.tutorial ??= {};
  if (!['active', 'skipped', 'completed'].includes(state.status)) state.status = newPlayer ? 'active' : 'skipped';
  state.completed = [...new Set((Array.isArray(state.completed) ? state.completed : []).filter(id => stepIds.has(id)))];
  if (!stepIds.has(state.selected) || state.completed.includes(state.selected)) state.selected = null;
  book.progress ??= {};
  return state;
}

export function syncTutorialProgress(zoo) {
  const state = ensureTaskBook(zoo);
  const completed = new Set(state.completed);
  if (zoo.animals.length) completed.add('buy');
  if (zoo.pens.length) completed.add('build');
  if (!completed.has('settle') && zoo.pens.some(pen => pairInPen(zoo,pen))) completed.add('settle');
  if (zoo.stands.length) completed.add('stand');
  state.completed = tutorialSteps.map(step => step.id).filter(id => completed.has(id));
  if (state.completed.includes(state.selected)) state.selected = null;
  if (state.completed.length === tutorialSteps.length) state.status = 'completed';
  return state;
}

export function currentTutorialStep(zoo) {
  const state = syncTutorialProgress(zoo);
  if (state.status !== 'active') return null;
  return tutorialStep(state.selected) ?? tutorialSteps.find(step => !state.completed.includes(step.id)) ?? null;
}

export function activateTutorial(zoo, id = null) {
  const state = syncTutorialProgress(zoo);
  if (state.status === 'completed') return null;
  state.status = 'active';
  state.selected = stepIds.has(id) && !state.completed.includes(id) ? id : null;
  return currentTutorialStep(zoo);
}

export function skipTutorial(zoo) {
  const state = ensureTaskBook(zoo);
  if (state.status !== 'completed') state.status = 'skipped';
  state.selected = null;
}

export function acknowledgeTutorialStep(zoo, id) {
  const state = syncTutorialProgress(zoo);
  if (state.status !== 'active' || !tutorialStep(id)?.manual || state.completed.includes(id)) return false;
  state.completed.push(id);
  state.selected = null;
  syncTutorialProgress(zoo);
  return true;
}
