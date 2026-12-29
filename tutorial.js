// Tutorial and task definitions are kept separate from the economy. The same
// explanations are used by the in-game guide and the permanent FAQ.
export const tutorialSteps = [
  {
    id: 'buy', title: 'Kaufe dein erstes Tier',
    explanation: 'Im Tiermarkt kaufst du Tiere mit Tiermünzen. Gekaufte Tiere warten im Übergangslager. Plane auch Tiermünzen für ein zweites Tier derselben Art ein.',
    faq: 'Ein erwachsenes Paar reicht zur Zucht. Die Haltungsgrenzen findest du im Tier-Wiki.',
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
    id: 'welfare', title: 'Prüfe die Haltungsgrenzen',
    explanation: 'Unter Haltung in den Tierdetails siehst du, wie viele ausgewachsene Männchen und Weibchen zusammen leben dürfen.',
    faq: 'Es gibt kein festes Verhältnis. Senioren zählen mit. Jungtiere brauchen nur einen Platz und wechseln beim Erwachsenwerden ins Lager, wenn ihre Grenze erreicht ist.',
    manual: true,
  },
  {
    id: 'stand', title: 'Eröffne einen Gastronomiestand',
    explanation: 'Unter „Gastronomie bauen“ im Büro startest du mit einem Automaten ab 1.000 Zoogeld. Je mehr Ansehen dein Zoo hat, desto weiter kannst du ihn ausbauen.',
    faq: 'Im Büro unter Finanzen siehst du, wie viel deine Stände einnehmen.',
  },
  {
    id: 'breeding', title: 'Lerne die Zucht kennen',
    explanation: 'Ein erwachsenes, nicht eng verwandtes Paar reicht aus. Die Art bestimmt die Basis, Fruchtbarkeit beeinflusst Versuche und Chance. Forschung erhöht sie um je einen Prozentpunkt. Mit „Zucht pausieren“ stoppst du neue Versuche in diesem Gehege.',
    faq: 'Im Übergangslager pausiert das Alter. Für 5.000 Zoogeld baust du die Aufzuchtstation mit einem Platz. Sie lässt sich auf zehn Plätze erweitern. Die Forschungsstation kostet 100.000 Zoogeld.',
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
