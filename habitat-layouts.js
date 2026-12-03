// Coordinates are percentages of the artwork. Only the access branch of a
// place can reach that place. Routes between the open-ground nodes bypass it.
const meerkatNodes = {
  leftBack: [29, 62], back: [53, 58.8], rightBack: [73, 60.5],
  left: [13, 65.8], innerLeft: [38, 68], middle: [55, 66.5], farRight: [87, 66],
  leftEdge: [10, 82], leftFront: [26, 83.5], innerFront: [44, 80],
  front: [61, 79], rightFront: [77, 79], rightEdge: [88, 75.5],
};
const meerkatConnections = [
  ['leftBack', 'back'], ['back', 'rightBack'], ['leftBack', 'left'],
  ['leftBack', 'innerLeft'], ['back', 'middle'], ['rightBack', 'middle'],
  ['rightBack', 'farRight'], ['left', 'innerLeft'], ['left', 'leftEdge'],
  ['leftEdge', 'leftFront'], ['leftFront', 'innerFront'], ['innerLeft', 'middle'],
  ['innerLeft', 'innerFront'], ['middle', 'front'], ['innerFront', 'front'],
  ['front', 'rightFront'], ['farRight', 'rightEdge'], ['rightEdge', 'rightFront'],
];
const meerkatPlaces = {
  burrow: { point: [29, 56.5], access: 'leftBack', pose: 1 },
  farSand: { point: [41, 56.7], access: 'back', pose: 2 },
  lookout: { point: [72, 66.1], access: 'rightBack', pose: 1 },
  root: { point: [20.5, 73.6], access: 'left', pose: 1 },
  rootSand: { point: [32.5, 73.5], access: 'innerLeft', pose: 2 },
  frontSand: { point: [49.5, 84.3], access: 'innerFront', pose: 2 },
  rightSand: { point: [86, 82.5], access: 'rightEdge', pose: 2 },
  sunnySand: { point: [53, 72.7], access: 'middle', pose: 2 },
};
const meerkatPlaceOrder = ['burrow', 'rightSand', 'frontSand', 'lookout', 'root', 'sunnySand', 'farSand', 'rootSand'];

export const habitatLayouts = {
  meerkat: {
    nodes: meerkatNodes,
    connections: meerkatConnections,
    places: meerkatPlaces,
    placeOrder: meerkatPlaceOrder,
    playNodes: ['innerLeft', 'middle', 'front'],
    playKinds: ['circle'],
    pauseAction: 'scratch',
    glassTop: 86,
    residentWidth: 12,
    speed: [5.5, 9.5],
    pauses: { 1: [12, 30], 2: [20, 45] },
  },

  // The woodland routes skirt the fallen trunk and the lookout boulder.
  fox: {
    nodes: {
      birchTrail: [20, 65], rearLeft: [37, 61], rear: [54, 59.6], rearRight: [72, 61.4],
      denTrail: [86, 65.2], right: [87, 73.2], rightFront: [77, 78.6], front: [57, 78.4],
      leftFront: [34, 78.8], leftEdge: [10.5, 72.7], innerLeft: [41, 71.8], middle: [55, 69.8],
    },
    connections: [
      ['birchTrail', 'rearLeft'], ['rearLeft', 'rear'], ['rear', 'rearRight'],
      ['rearRight', 'denTrail'], ['denTrail', 'right'], ['right', 'rightFront'],
      ['rightFront', 'front'], ['front', 'leftFront'], ['leftFront', 'leftEdge'],
      ['leftEdge', 'birchTrail'], ['rearLeft', 'innerLeft'], ['rear', 'middle'],
      ['innerLeft', 'middle'], ['innerLeft', 'leftFront'], ['middle', 'front'], ['middle', 'rightFront'],
    ],
    places: {
      den: { point: [81, 59.7], access: 'denTrail', pose: 1 },
      log: { point: [27.5, 68.3], access: 'birchTrail', pose: 1 },
      lookout: { point: [67.5, 65.6], access: 'rearRight', pose: 1 },
      birchShade: { point: [17.5, 61.2], access: 'birchTrail', pose: 2 },
      grass: { point: [44.5, 64.7], access: 'rearLeft', pose: 2 },
      leftMeadow: { point: [19, 80.4], access: 'leftFront', pose: 2 },
      frontMeadow: { point: [50, 81.5], access: 'front', pose: 2 },
      sunnyMeadow: { point: [74.6, 72.6], access: 'rightFront', pose: 2 },
    },
    placeOrder: ['log', 'lookout', 'frontMeadow', 'den', 'birchShade', 'sunnyMeadow', 'leftMeadow', 'grass'],
    playNodes: ['innerLeft', 'middle', 'front'],
    playKinds: ['hop', 'circle'],
    pauseAction: 'sniff',
    glassTop: 83.5,
    residentWidth: 13.175,
    speed: [6, 10.5],
    pauses: { 1: [12, 28], 2: [20, 43] },
  },

  // Trails follow the clearing between the shaded bank and the sandstone ridge.
  lion: {
    nodes: {
      shade: [26.5, 57.4], rearClearing: [43, 54.2], innerShade: [35, 64.5],
      upperClearing: [54, 60], middle: [52.5, 69.2], caveApron: [75.5, 59.1],
      rightClearing: [69, 66], ridgeFoot: [78, 70.8], rightFront: [71, 81.3],
      frontClearing: [50, 81.4], leftFront: [25.5, 81], leftTurn: [16.5, 73.5],
      leftShade: [17, 65.5],
    },
    connections: [
      ['shade', 'rearClearing'], ['shade', 'innerShade'], ['shade', 'leftShade'],
      ['rearClearing', 'upperClearing'], ['innerShade', 'upperClearing'],
      ['upperClearing', 'caveApron'], ['upperClearing', 'middle'],
      ['caveApron', 'rightClearing'], ['rightClearing', 'middle'],
      ['rightClearing', 'ridgeFoot'], ['rightClearing', 'rightFront'], ['ridgeFoot', 'rightFront'],
      ['middle', 'frontClearing'], ['rightFront', 'frontClearing'], ['frontClearing', 'leftFront'],
      ['leftFront', 'leftTurn'], ['leftTurn', 'leftShade'],
    ],
    places: {
      rock: { point: [34.5, 71], access: 'innerShade', pose: 2 },
      acacia: { point: [23.8, 63.8], access: 'shade', pose: 2 },
      cave: { point: [77.5, 53.6], access: 'caveApron', pose: 1 },
      ridgeSand: { point: [66.8, 75.5], access: 'rightFront', pose: 2 },
      frontSand: { point: [44, 85.6], access: 'frontClearing', pose: 2 },
      sun: { point: [61, 62.8], access: 'upperClearing', pose: 1 },
    },
    placeOrder: ['rock', 'cave', 'frontSand', 'acacia', 'ridgeSand', 'sun'],
    playNodes: ['middle', 'frontClearing', 'rightFront'],
    playKinds: ['pounce'],
    pauseAction: 'groom',
    glassTop: 88,
    residentWidth: 17.82,
    speed: [4.1, 7.1],
    pauses: { 1: [18, 38], 2: [30, 65] },
  },
  wombat: {
    nodes: {
      leftRear: [22, 70], back: [49.5, 67.5], rightRear: [74, 69],
      left: [18, 77], center: [51, 75], right: [82, 77],
      leftFront: [29, 82], front: [52, 83], rightFront: [76, 82.5],
    },
    connections: [
      ['leftRear', 'back'], ['back', 'rightRear'], ['rightRear', 'right'],
      ['right', 'rightFront'], ['rightFront', 'front'], ['front', 'leftFront'],
      ['leftFront', 'left'], ['left', 'leftRear'], ['left', 'center'],
      ['back', 'center'], ['center', 'right'], ['center', 'front'],
    ],
    places: {
      burrow: { point: [79, 65.5], access: 'rightRear', pose: 2 },
      clearing: { point: [40, 78], access: 'center', pose: 2 },
      eucalyptus: { point: [15.5, 72], access: 'leftRear', pose: 1 },
      sunnyPatch: { point: [64, 79], access: 'rightFront', pose: 2 },
    },
    placeOrder: ['clearing', 'burrow', 'eucalyptus', 'sunnyPatch'],
    playNodes: ['center', 'front', 'leftFront'],
    playKinds: ['pounce'],
    pauseAction: 'sniff',
    glassTop: 86,
    residentWidth: 13.4,
    speed: [4.6, 8.2],
    pauses: { 1: [14, 32], 2: [23, 50] },
  },
  bear: {
    nodes: {
      leftRear: [29, 66.3], back: [49.5, 65], rightRear: [71.5, 66],
      left: [18.5, 73.5], center: [51, 72.5], right: [83, 73.5],
      leftFront: [29.5, 79.5], front: [52, 79.5], rightFront: [74, 79.8],
    },
    connections: [
      ['leftRear', 'back'], ['back', 'rightRear'], ['rightRear', 'right'],
      ['right', 'rightFront'], ['rightFront', 'front'], ['front', 'leftFront'],
      ['leftFront', 'left'], ['left', 'leftRear'], ['left', 'center'],
      ['back', 'center'], ['center', 'right'], ['center', 'front'],
    ],
    places: {
      meadow: { point: [37.5, 75.8], access: 'leftFront', pose: 2 },
      den: { point: [77.5, 62.8], access: 'rightRear', pose: 2 },
      shore: { point: [24, 67.7], access: 'leftRear', pose: 1 },
      sun: { point: [65, 75.8], access: 'rightFront', pose: 2 },
    },
    placeOrder: ['meadow', 'den', 'shore', 'sun'],
    playNodes: ['center', 'front', 'rightFront'],
    playKinds: ['pounce'],
    pauseAction: 'sniff',
    glassTop: 83,
    residentWidth: 17.2,
    speed: [3.8, 6.8],
    pauses: { 1: [18, 38], 2: [26, 60] },
  },
};
