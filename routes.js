import { species } from './balance.js';

// Nur die Adresse auswerten. Ob das Ziel im Spielstand existiert und wohin
// „Zurück“ führt, entscheidet app.js anhand von Zoo und Browserverlauf.
export const penSections = { verwaltung: 'Gehege verwalten', tiere: 'Tiertafel', forschung: 'Forschung', automatik: 'Automatik' };
const penRoute = (hash = window.location.hash) => hash.match(/^#gehege-(\d+)(?:\/(verwaltung|tiere|forschung|automatik))?$/);
export const penFromHash = (hash = window.location.hash) => Number(penRoute(hash)?.[1]) || null;
export const penSection = (hash = window.location.hash) => penRoute(hash)?.[2] ?? '';
export const animalFromHash = (hash = window.location.hash) => Number(hash.match(/^#tier-(\d+)$/)?.[1]) || null;
export const holdingRoute = '#buero/uebergangslager';
export const holdingSpeciesRoute = kind => holdingRoute + '/' + kind;
const holdingRouteMatch = (hash = window.location.hash) => hash.match(/^#buero\/uebergangslager(?:\/([a-z][a-z0-9_-]*))?$/);
export const holdingKind = (hash = window.location.hash) => {
  const kind = holdingRouteMatch(hash)?.[1];
  return Object.hasOwn(species, kind) ? kind : null;
};
export const nurseryRoute = '#buero/aufzuchtstation';
export const gastronomyBuildRoute = '#buero/gastronomie-bauen';
export const faqRoute = '#buero/faq';
export const accountRoute = '#buero/konto';
export const diaryRoute = '#buero/tagebuch';
export const marketRoute = '#buero/tierkauf';
export const marketRouteMatch = (hash = window.location.hash) => hash.match(/^#buero\/tierkauf(?:\/(\d+))?$/);
export const managementRoute = '#buero/verwaltung';
export const managementPages = {
  gehege: { view: 'pens', title: 'Gehege', motif: 'verwaltung', officeMotif: 'office-pens', description: 'Ansehen und freie Plätze prüfen.' },
  tiere: { view: 'animals', title: 'Tiere', motif: 'tiere', officeMotif: 'office-animals', description: 'Tiere finden und ihren Aufenthaltsort prüfen.' },
  gastronomie: { view: 'stands', title: 'Stände', motif: 'shop-design', officeMotif: 'office-stands', description: 'Essensstände, Getränkestände und Souvenirshops verwalten.' },
};
export const managementPage = (hash = window.location.hash) => {
  if (hash === managementRoute) return managementPages.gehege;
  const slug = hash.match(/^#buero\/verwaltung\/([a-z]+)$/)?.[1];
  return Object.hasOwn(managementPages, slug) ? managementPages[slug] : null;
};
export const officeSection = (hash = window.location.hash) => marketRouteMatch(hash) ? 'tierkauf' :
  holdingRouteMatch(hash) ? 'uebergangslager' :
  managementPage(hash) ? 'verwaltung' :
    hash.match(/^#buero\/(aufbau|forschung|aufzuchtstation|gastronomie-bauen|faq|finanzen|tagebuch|konto)$/)?.[1];
export const standFromHash = (hash = window.location.hash) => Number(hash.match(/^#stand-(\d+)$/)?.[1]) || null;
