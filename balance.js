import { HOUR, DAY } from './species-rules.js';
export * from './species-rules.js';
export { species, enclosurePlans, adultReleasePrices, growth, genetics } from './species-data.js';

export const nurseryPrices = [5000,5000,10000,15000,20000,30000,40000,50000,75000,100000];
export const nurseryCapacity = nurseryPrices.length;
export const researchStationCost = 100000;
export const releaseByStage = {
  Jungtier: { factor: .5, percent: 50 },
  Erwachsen: { factor: 1, percent: 100 },
  Senior: { factor: .2, percent: 20 },
};
export const operating = {
  base:60, threshold:1200, extra:.13, cleaning:.35, facilities:.10, medical:5, maintenance:8,
  // Monthly staff per additional occupied pen. New tiers never reprice earlier pens.
  staffing: [
    {through:3, rate:130},
    {through:5, rate:195},
    {through:10, rate:75},
    {through:Infinity, rate:142},
  ],
};
export const levels = [
  { reputation:0, capacity:400, factor:1, staff:0, queue:3, patience:45000 },
  { reputation:50, capacity:800, factor:2, staff:25, queue:4, patience:50000 },
  { reputation:150, capacity:1300, factor:4, staff:65, queue:5, patience:55000 },
  { reputation:400, capacity:2000, factor:8, staff:125, queue:6, patience:60000 },
  { reputation:1000, capacity:3200, factor:16, staff:230, queue:8, patience:65000 },
];
// Spielweg und sichtbare Standfläche wachsen mit derselben Stufe.
export const standWidth = (level=1) => 20 + 10 * level;

export const concessions = {
  drinks: { name:'Limonadenwagen', label:'Getränke', demand:.60, price:2, goods:1, cost:1000, legacy:450,
    names:['Limonadenwagen','Getränkewagen','Getränkebude','Saftbar','Getränkepavillon'] },
  food: { name:'Hotdog-Wagen', label:'Essen', demand:.35, price:4, goods:2, cost:1500, legacy:550,
    names:['Hotdog-Wagen','Imbisswagen','Imbissbude','Grillstand','Imbisspavillon'] },
  merch: { name:'Andenkenwagen', label:'Souvenirs', demand:.15, price:8, goods:3, cost:2000, legacy:700,
    names:['Andenkenwagen','Souvenirwagen','Souvenirbude','Zooshop','Souvenirpavillon'] },
};

export function adultGroupLabel({ m, w }) {
  return 'max. ' + m[1] + ' Männchen und ' + w[1] + ' Weibchen';
}

export const dailyPurchaseLimit = 4;
export const purchaseGeneTotal = 85;
export const purchaseGeneMin = 5;
export const purchaseGeneMax = 65;
export const economyRules = Object.freeze({
  startingCash: 8000, baseGuests: 720, appealFactor: 26, baseTicket: 1, extraTicket: .25,
  firstUpgradePercent: 25, upgradeStepPercent: 10,
  groupSizes: [1,2,1,3,2,1,2,3],
  visitSeconds: { entrance: 42, enclosure: 30, stand: 18 }, startingTokens: 64,
  giftChance: .10, gifts: [[.5,1,2],[1,1,3],[1.5,2,4],[2,3,5],[3,4,7],[Infinity,5,10]],
  maxStep: HOUR / 60, offlineLimit: DAY,
});
