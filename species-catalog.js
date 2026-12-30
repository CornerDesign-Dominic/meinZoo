import { species } from './balance.js';

// Eine Reihenfolge für Markt, Lager, Forschung und Wiki. Suchbegriffe werden
// nur bei Eingabe normalisiert, die Namen der Arten einmal beim Laden.
export const speciesList = Object.entries(species).sort(([,a],[,b]) => a.name.localeCompare(b.name,'de'));
export const normalizeName = text => text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('de-DE').replace(/ß/g,'ss');
const names = speciesList.map(([,info]) => [info.name, info.latin].map(normalizeName));

export function findSpecies(text) {
  const query = normalizeName(text.trim());
  return speciesList.filter((_,index) => names[index].some(name => name.includes(query)));
}
