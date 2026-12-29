export const HOUR = 3600000;
export const DAY = HOUR * 24;
export const MONTH = HOUR * 2;
export const nurseryPrices = [5000,5000,10000,15000,20000,30000,40000,50000,75000,100000];
export const nurseryCapacity = nurseryPrices.length;
export const adultReleasePrices = {meerkat:100,fox:200,wombat:400,lion:1000,bear:1400};
const realDays = days => Math.round(days * DAY / 365);
export const researchStationCost = 100000;
export const researchProjects = {
  fox: { cost: 10000, duration: 12 * HOUR },
  meerkat: { cost: 5000, duration: 6 * HOUR },
  lion: { cost: 40000, duration: 36 * HOUR },
  wombat: { cost: 15000, duration: 16 * HOUR },
  bear: { cost: 60000, duration: 30 * HOUR },
};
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
export const concessions = {
  drinks: { name:'Getränkeautomat', label:'Getränke', demand:.60, price:2, goods:1, cost:1000, legacy:450,
    names:['Getränkeautomat','Getränkewagen','Getränkebude','Saftbar','Getränkehalle'] },
  food: { name:'Snackautomat', label:'Essen', demand:.35, price:4, goods:2, cost:1500, legacy:550,
    names:['Snackautomat','Imbisswagen','Imbissbude','Bistro','Restaurant'] },
  merch: { name:'Souvenirautomat', label:'Souvenirs', demand:.15, price:8, goods:3, cost:2000, legacy:700,
    names:['Souvenirautomat','Souvenirwagen','Souvenirbude','Zooshop','Souvenirhaus'] },
};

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
export const species = {
  fox: { name: 'Rotfuchs', enclosureName: 'Rotfuchsgehege', latin: 'Vulpes vulpes', region: 'Wald & offene Landschaften', climate: 'forest', area: 25, adultGroup: { m: [1, 2], w: [2, 6] }, price: 24, lifespan: [12, 16], bodyLength: [45, 90], adult: { w: 10 / 12, m: 10 / 12 }, reproduction: { attempts: 1, base: 10, maxBonus: 10, gestation: realDays(52), birthInterval: DAY, litter: [2, 4] }, appeal: 10, releaseBonus: { conservation: 0, breeding: 10 }, feed: 5, fact: 'Rotfüchse nutzen ihr feines Gehör, um kleine Beutetiere unter Gras oder Schnee aufzuspüren.', food: 'Kleinsäuger, Insekten und Früchte' },
  meerkat: { name: 'Erdmännchen', enclosureName: 'Erdmännchengehege', latin: 'Suricata suricatta', region: 'Trockengebiete im südlichen Afrika', climate: 'dry', area: 15, adultGroup: { m: [2, 2], w: [2, 4] }, price: 18, lifespan: [8, 12], bodyLength: [25, 35], adult: { w: 1.5, m: 1.5 }, reproduction: { attempts: 2, base: 10, maxBonus: 15, gestation: realDays(70), birthInterval: 4 * MONTH, litter: [2, 4] }, appeal: 8, releaseBonus: { conservation: 0, breeding: 0 }, feed: 3, fact: 'Erdmännchen leben in Gruppen. Während einige nach Nahrung suchen, halten andere Ausschau nach Gefahr.', food: 'Vor allem Insekten und andere Wirbellose' },
  lion: { name: 'Löwe', enclosureName: 'Löwengehege', latin: 'Panthera leo', region: 'Savannen und offene Wälder', climate: 'savanna', area: 80, adultGroup: { m: [0, 1], w: [2, 4] }, price: 65, lifespan: [25, 35], bodyLength: [140, 250], adult: { w: 2, m: 2.5 }, reproduction: { attempts: 1, base: 3, maxBonus: 10, gestation: realDays(110), birthInterval: 20 * MONTH, litter: [1, 4] }, appeal: 38, releaseBonus: { conservation: 10, breeding: 30 }, feed: 18, fact: 'Löwen leben in Rudeln. Ihre Mitglieder verteidigen gemeinsam ein Revier und jagen häufig zusammen.', food: 'Vor allem größere Huftiere' },
  wombat: {
    name: 'Wombat', enclosureName: 'Wombatgehege', latin: 'Vombatus ursinus',
    region: 'Südostaustralien und Tasmanien', climate: 'forest', area: 40,
    adultGroup: { m: [1, 1], w: [1, 1] }, price: 32, lifespan: [15, 23], bodyLength: [80, 120],
    adult: { w: 2, m: 2 }, reproduction: { attempts: 1, base: 15, maxBonus: 15,
      gestation: realDays(30), birthInterval: 8 * MONTH, litter: [1, 1] },
    appeal: 17, releaseBonus: { conservation: 0, breeding: 15 }, feed: 7,
    fact: 'Wombats graben unterirdische Baue. Die Öffnung ihres Beutels zeigt nach hinten.',
    food: 'Gräser, Kräuter und Seggen',
  },
  bear: {
    name: 'Braunbär', enclosureName: 'Braunbärengehege', latin: 'Ursus arctos',
    region: 'Europa, Asien und Nordamerika', climate: 'forest', area: 95,
    adultGroup: { m: [1, 1], w: [1, 1] }, price: 72, lifespan: [22, 32], bodyLength: [150, 280],
    adult: { w: 4, m: 5 }, reproduction: { attempts: 1, base: 3, maxBonus: 10,
      gestation: realDays(210), birthInterval: 30 * MONTH, litter: [1, 3] },
    appeal: 44, releaseBonus: { conservation: 0, breeding: 22 }, feed: 22,
    fact: 'Braunbären finden Futter mit ihrem feinen Geruchssinn. Die Jungen kommen meist in der Winterhöhle zur Welt.',
    food: 'Beeren, Wurzeln, Insekten, Fisch und Fleisch',
  },
};
export function enclosureCapacity({ adultGroup: { m, w }, reproduction: { litter } }) {
  return { min: 3, max: Math.min(13, Math.max(5, m[1] + w[1] + litter[1])) };
}

export function adultGroupLabel({ m, w }) {
  return 'max. ' + m[1] + ' Männchen und ' + w[1] + ' Weibchen';
}

export const enclosurePlans = {
  fox: { ...enclosureCapacity(species.fox), max: 12, area: 80, fence: 'wood', basePrice: 3500 },
  meerkat: { ...enclosureCapacity(species.meerkat), max: 11, area: 80, fence: 'mesh', basePrice: 3000 },
  lion: { ...enclosureCapacity(species.lion), area: 260, fence: 'steel', basePrice: 18000 },
  wombat: { ...enclosureCapacity(species.wombat), area: 140, fence: 'mesh', basePrice: 6000 },
  bear: { ...enclosureCapacity(species.bear), area: 320, fence: 'steel', basePrice: 25000 },
};

export const dailyPurchaseLimit = 4;
export const purchaseGeneTotal = 85;
export const purchaseGeneMin = 5;
export const purchaseGeneMax = 65;
// All lengths in cm. bodyLength on species is only used to migrate legacy adults.
// Mean at 0/100 % size gene, standard deviation, start of the rare tail and
// distance that halves the probability of exceeding a given length.
export const growth = {
  fox:     { means: [60,75],     sigma: 3,  tail: 82.5, half: 0.75 },
  meerkat: { means: [27.5,32.5], sigma: 1,  tail: 35,   half: 0.25 },
  wombat:  { means: [92.5,107.5],sigma: 3,  tail: 115,  half: 0.75 },
  lion:    { means: [170,210],   sigma: 8,  tail: 230,  half: 2 },
  bear:    { means: [190,240],   sigma: 10, tail: 265,  half: 2.5 },
};

// Senior range, earliest natural death (zoo years), purchase fertility and lab fee (ZG).
export const genetics = {
  fox:     { senior: [7,9],   mortality: 10, fertility: [30,60], analysis: 250 },
  wombat:  { senior: [15,19], mortality: 20, fertility: [30,60], analysis: 500 },
  lion:    { senior: [12,15], mortality: 16, fertility: [10,40], analysis: 2000 },
  bear:    { senior: [20,25], mortality: 26, fertility: [10,40], analysis: 3000 },
  meerkat:{ senior: [8,8],   mortality: 10, fertility: [30,60], analysis: 250 },
};

export const economyRules = Object.freeze({
  startingCash: 8000, baseGuests: 720, appealFactor: 26, baseTicket: 1, extraTicket: .25,
  firstUpgradePercent: 25, upgradeStepPercent: 10,
  groupSizes: [1,2,1,3,2,1,2,3],
  visitSeconds: { entrance: 42, enclosure: 30, stand: 18 }, startingTokens: 64,
  giftChance: .10, gifts: [[.5,1,2],[1,1,3],[1.5,2,4],[2,3,5],[3,4,7],[Infinity,5,10]],
  maxStep: HOUR / 60, offlineLimit: DAY,
});
