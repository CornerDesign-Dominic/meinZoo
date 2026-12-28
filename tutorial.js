import { breedingSatisfaction } from './game.js';

// Tutorial and task definitions are kept separate from the economy. The same
// explanations are used by the in-game guide and the permanent FAQ.
export const tutorialSteps = [
  {
    id: 'buy', title: 'Kaufe dein erstes Tier',
    explanation: 'Im Tiermarkt kaufst du Tiere mit Tiermünzen. Gekaufte Tiere warten im Übergangslager. Plane auch Tiermünzen für ein zweites Tier derselben Art ein.',
    faq: 'Ein Paar aus Männchen und Weibchen ermöglicht später die Zucht. Die empfohlene Gruppengröße findest du im Tier-Wiki.',
  },
  {
    id: 'build', title: 'Baue dein erstes Gehege',
    explanation: 'Wähle ein Tier aus dem Übergangslager. Ein passendes Gehege kostet Zoogeld. Das ausgewählte Tier zieht nach dem Bau direkt ein.',
    faq: 'Für jede Tierart gibt es ein eigenes Gehege. Später kannst du im Gehege unter Verwaltung weitere Plätze freischalten.',
  },
  {
    id: 'settle', title: 'Lass ein zweites Tier einziehen',
    explanation: 'Kaufe bei Bedarf ein weiteres Tier derselben Art, möglichst mit dem anderen Geschlecht. Lass es aus dem Übergangslager in dein Gehege einziehen.',
    faq: 'In der Tiertafel kannst du weitere Tiere kaufen oder aus dem Lager in freie Plätze einziehen lassen.',
  },
  {
    id: 'welfare', title: 'Prüfe die Zufriedenheit',
    explanation: 'In den Tierdetails siehst du die Zufriedenheit und ihre Einflussfaktoren: Gruppenzusammensetzung, Gehegezustand, Platz und Eingewöhnung.',
    faq: 'Tiere brauchen eine passende Gruppe und genügend Platz. Reparaturen verbessern den Gehegezustand; nach einem Einzug lässt die anfängliche Eingewöhnung mit der Zeit nach.',
    manual: true,
  },
  {
    id: 'stand', title: 'Eröffne einen Gastronomiestand',
    explanation: 'Über Gastronomie bauen im Büro kannst du einen Stand eröffnen. Deine Zoobesucher kaufen dort automatisch ein und bringen dir weitere Einnahmen.',
    faq: 'In den Finanzen siehst du die Einnahmen. Stände müssen regelmäßig repariert werden, damit ihre Verkäufe nicht nachlassen.',
  },
  {
    id: 'breeding', title: 'Lerne die Zucht kennen',
    explanation: 'Zuchtversuche laufen automatisch, wenn ein geeignetes Paar, ausreichend Zufriedenheit und Platz vorhanden sind. Unter Automatik kannst du Jungtiere bei Platzmangel ins Lager umziehen lassen.',
    faq: 'Ein erwachsenes, nicht eng verwandtes Paar benötigt mindestens ' + breedingSatisfaction + ' % Gehegezufriedenheit. Die Automatik „Jungtiere einlagern, wenn das Gehege voll ist“ schützt vor Überbelegung. In der Tiertafel und in den Tierdetails findest du den Zuchtstatus.',
    manual: true,
  },
];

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
  if (zoo.animals.length || zoo.pens.length) completed.add('buy');
  if (zoo.pens.length) completed.add('build');
  if (zoo.pens.some(pen => zoo.animals.filter(animal => animal.pen === pen.id).length >= 2)) completed.add('settle');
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
