// Alle Zeiten in Millisekunden. Ein echter Tag entspricht einem Zoojahr.
export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const MONTH = HOUR * 2;
export const climates = {
  forest: { label: 'Gemäßigt' },
  dry: { label: 'Trocken' },
  savanna: { label: 'Savanne' },
};
export const fences = {
  wood: { label: 'Holzzaun', cost: 0 },
  mesh: { label: 'Gitterzaun', cost: 160 },
  steel: { label: 'Stahlzaun', cost: 340 },
};
export function enclosureCapacity({ adultGroup: { m, w }, reproduction: { litter } }) {
  return { min: 3, max: Math.min(13, Math.max(5, m[1] + w[1] + litter[1])) };
}

