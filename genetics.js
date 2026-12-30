// Regeln für einzelne Tiere. Kosten und Änderungen am Zoo bleiben in game.js.
import { genetics, growth, species, purchaseGeneTotal, purchaseGeneMin, purchaseGeneMax } from './balance.js';

export const geneLabels = { longevity: 'Lebensdauer', size: 'Körpergröße', charisma: 'Charisma', fertility: 'Fruchtbarkeit' };
const geneKeys = Object.keys(geneLabels);
const makeGenes = getValue => Object.fromEntries(geneKeys.map(key => [key, getValue(key)]));
const purchaseGeneSplits = [];
for (let first = purchaseGeneMin; first <= purchaseGeneMax; first++) {
  for (let second = purchaseGeneMin; second <= purchaseGeneMax; second++) {
    const third = purchaseGeneTotal - first - second;
    if (third >= purchaseGeneMin && third <= purchaseGeneMax) {
      purchaseGeneSplits.push([first, second, third]);
    }
  }
}

export function rollPurchaseGenes(kind, randomInt) {
  // All valid ordered splits are equally likely, with no bias toward a specific gene.
  const [longevity, size, charisma] = purchaseGeneSplits[randomInt(0, purchaseGeneSplits.length - 1)];
  return { longevity, size, charisma, fertility: randomInt(...genetics[kind].fertility) };
}

export const animalGenes = animal => animal.genes && typeof animal.genes === 'object' ?
  (animal.genes.fertility == null ? { ...animal.genes, fertility: 50 } : animal.genes) : makeGenes(() => animal.genes ?? 50);
const geneSum = animal => {
  const genes = animalGenes(animal);
  return geneKeys.reduce((sum, key) => sum + genes[key], 0);
};
export const geneQuality = animal => geneSum(animal) / geneKeys.length;

// Zeilen und Spalten folgen derselben Reihenfolge: normal, Träger, Albino.
// Ein Paar enthält [Albino %, nur Träger %]. Der Rest ist kein Träger.
// Für jedes Jungtier wird einzeln gewürfelt, unabhängig von der Fruchtbarkeit.
const inheritance = [
  [[0, 5],  [0, 25],  [0, 50]],
  [[0, 25], [10, 50], [20, 60]],
  [[0, 50], [20, 60], [30, 70]],
];
const traitIndex = animal => animal.albino ? 2 : animal.carrier ? 1 : 0;
export function traitStatus(animal) {
  if (animal.albino) return 'albino';
  if (!animal.traitKnown && animal.bred) return 'unknown';
  return animal.carrier ? 'carrier' : 'normal';
}

export function albinoChance(a,b) {
  return inheritance[traitIndex(a)][traitIndex(b)][0];
}

export function visibleAlbinoChance(a,b) {
  const states = [traitStatus(a), traitStatus(b)];
  if (states.includes('normal')) return 0;
  return states.includes('unknown') ? null : albinoChance(a,b);
}

// Endgröße einmal beim Erwachsenwerden bestimmen, bei erwachsenen Käufen sofort.
// Das Größengen verschiebt den Mittelwert der Normalverteilung zwischen den Artwerten.
// Ab „tail“ halbiert sich die Chance auf jeweils weitere „half“ cm. Es gibt keine feste
// Obergrenze. Intern speichern wir Millimeter für genau eine Nachkommastelle in cm.
export function rollLengthMm(animal, random = Math.random) {
  const {means: [min, max], sigma, tail, half} = growth[animal.kind];
  const mean = min + (max-min) * animalGenes(animal).size / 100;
  const normal = Math.sqrt(-2 * Math.log1p(-random())) * Math.cos(2 * Math.PI * random());
  const sample = mean + sigma * normal;
  const cm = sample < tail ? sample : tail - half * Math.log2(1-random());
  return Math.max(1, Math.round(cm * 10));
}

export function charismaBonus(animal) {
  return (animalGenes(animal).charisma - 25) / 5;
}

// Die Mitte der beiden Artmittelwerte ist neutral. Ab der Rekordschwelle
// gibt es +5 Punkte, danach je Halbwertsdistanz einen weiteren bis maximal +15.
export function sizeBonus(animal) {
  if (animal.lengthMm == null) return 0;
  const {means, tail, half} = growth[animal.kind];
  const neutralMm = (means[0] + means[1]) / 2 * 10;
  const above = animal.lengthMm - tail * 10;
  return above <= 0 ? Math.max(-5, 5 * (animal.lengthMm-neutralMm) / (tail*10-neutralMm))
    : Math.min(15, 5 + above / (half*10));
}

// Charisma und Größe addieren sich in Prozentpunkten. Der Albino-Bonus
// wirkt anschließend auf den Gesamtwert, auch bei der Gewichtung von Spenden.
export function animalAppeal(animal) {
  const percent = 100 + charismaBonus(animal) + sizeBonus(animal);
  const score = species[animal.kind].appeal * percent * (animal.albino ? 1.5 : 1) / 100;
  // Retain small improvements for visitors, donation weights and unlocks.
  return Math.round(score * 1e6) / 1e6;
}

// Pro Gen zählt das gerundete Elternmittel. Die Tabelle begrenzt den Zugewinn
// je Stufe, ab 80 sinkt zusätzlich das Gewicht positiver Abweichungen.
// Die kumulierten Gewichte werden einmal für alle 101 möglichen Mittelwerte berechnet.
const gains = [[24,20],[39,16],[49,14],[59,12],[69,9],[79,7],[84,6],[89,5],[94,4],[97,3],[99,2]];
const geneDistributions = Array.from({length:101}, (_, mean) => {
  const minimum = Math.max(0, mean - 10);
  const weights = [];
  if (mean === 100) {
    weights.push(4,4,4,4,4,12,18,20,15,10,5);
  } else {
    const gain = gains.find(([limit]) => mean <= limit)[1];
    const factor = mean < 80 ? 1 : mean < 90 ? .85 : mean < 95 ? .65 : .40;
    for (let d = minimum - mean; d <= Math.min(gain,100-mean); d++) {
      weights.push(d <= 0 ? 1 + d/11 : (1 - d/(gain+1)) * factor);
    }
  }
  let total = 0;
  const cumulative = weights.map(weight => total += weight);
  return {minimum, cumulative, total};
});

export function inheritGene(a, b, draw = Math.random()) {
  const {minimum, cumulative, total} = geneDistributions[Math.round((a+b)/2)];
  const target = draw * total;
  const index = cumulative.findIndex(value => value > target);
  return minimum + (index < 0 ? cumulative.length - 1 : index);
}

export function inheritTraits(mother, father) {
  const [visible, hidden] = inheritance[traitIndex(mother)][traitIndex(father)];
  const draw = Math.random() * 100;
  const albino = draw < visible;
  const carrier = draw < visible + hidden;
  const traitKnown = albino || Boolean(mother.albino && father.albino);
  const a = animalGenes(mother);
  const b = animalGenes(father);
  const genes = makeGenes(key => inheritGene(a[key], b[key]));
  return { genes, albino, carrier, traitKnown, parents: [mother.id, father.id] };
}

export function seniorAge(animal) {
  const [min, max] = genetics[animal.kind].senior;
  return animal.seniorAge ?? (min + (max-min)*animalGenes(animal).longevity / 100);
}

// Das Seniorenalter steht bei Geburt fest, das Todesdatum bleibt offen.
// Erst nach der artspezifischen Schonzeit steigt das Risiko exponentiell.
// Das Gen bremst den Anstieg. Integriert wird nur über die verstrichenen Zoojahre.
export function deathRisk(animal, from, to) {
  const threshold = genetics[animal.kind].mortality;
  if (to <= threshold || to <= from) return 0;
  const slope = .85 - .004 * animalGenes(animal).longevity;
  const start = Math.max(0, from - threshold);
  const hazard = .05 / slope * Math.exp(slope * start) * Math.expm1(slope * (to-threshold-start));
  return -Math.expm1(-hazard);
}

// Männchen erhalten je 100 Punkte einen Versuch, der Rest ist die Chance
// auf einen weiteren. Beim Weibchen ändert sich die Erfolgsrate um ±25 %.
export function attemptCount(male, draw = Math.random()) {
  const points = 50 + animalGenes(male).fertility;
  return Math.floor(points / 100) + Number(draw * 100 < points % 100);
}

export function pregnancyRate(rate, mother) {
  return Math.min(1, rate * (.75 + animalGenes(mother).fertility / 200));
}
