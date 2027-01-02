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
// Startsortiment. Preis und Nachfrage sind je Produkt separat justierbar.
export const levels = [
  { reputation:0, factor:1, staff:0, slots:1, places:1, register:2 },
  { reputation:150, factor:3, staff:25, slots:2, places:2, register:4 },
  { reputation:1000, factor:8, staff:65, slots:2, places:3, register:6 },
];
export const standWidth = (level=1) => 20 + 10 * level;
export const standExtras={places:[2500,5000],register:[250,500,1000,1500,1500,2000]};
export const assortmentBonus=5;
export const concessions = {
  drinks: { name:'Limonadenwagen', label:'Getränke', cost:1000, legacy:450,
    names:['Limonadenwagen','Getränkewagen','Getränkebude'],
    products:[
      {id:'lemon',name:'Zitronenlimo',goods:0.3,price:0.5,chance:90},
      {id:'orange',name:'Orangenlimo',goods:0.4,price:0.7,chance:65}
    ] },
  food: { name:'Hotdog-Wagen', label:'Essen', cost:1500, legacy:550,
    names:['Hotdog-Wagen','Imbisswagen','Imbissbude'],
    products:[
      {id:'hotdog',name:'Hotdog',goods:0.6,price:1.0,chance:80},
      {id:'burger',name:'Burger',goods:0.8,price:1.3,chance:60}
    ] },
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
