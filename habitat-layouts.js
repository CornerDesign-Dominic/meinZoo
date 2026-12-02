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
    glassTop: 86,
    residentWidth: 12,
    stepDuration: .43,
    stepLift: -4,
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
    glassTop: 83.5,
    residentWidth: 15.5,
    stepDuration: .46,
    stepLift: -3.2,
    speed: [6, 10.5],
    pauses: { 1: [12, 28], 2: [20, 43] },
  },

  // The savanna has broad turns around the lying rock and in front of the cave.
  lion: {
    nodes: {
      leftBack: [26, 63.4], rockTrail: [39, 65], back: [48, 59.5], rightBack: [64, 59.5],
      denTrail: [78, 64.5], rightEdge: [85, 69], rightFront: [82, 78.8], front: [59, 78.8],
      leftFront: [36, 79.6], leftEdge: [13, 77.8], leftTurn: [18, 66], middle: [51, 70.5],
    },
    connections: [
      ['leftBack', 'rockTrail'], ['rockTrail', 'back'], ['back', 'rightBack'],
      ['rightBack', 'denTrail'], ['denTrail', 'rightEdge'], ['rightEdge', 'rightFront'],
      ['rightFront', 'front'], ['front', 'leftFront'], ['leftFront', 'leftEdge'],
      ['leftEdge', 'leftTurn'], ['leftTurn', 'leftBack'], ['rockTrail', 'middle'],
      ['back', 'middle'], ['rightBack', 'middle'], ['middle', 'front'],
    ],
    places: {
      rock: { point: [30, 70.5], access: 'rockTrail', pose: 2 },
      acacia: { point: [20.5, 62], access: 'leftBack', pose: 2 },
      cave: { point: [79, 60.7], access: 'denTrail', pose: 1 },
      rightSand: { point: [76, 72.9], access: 'rightFront', pose: 2 },
      frontSand: { point: [46, 82.1], access: 'leftFront', pose: 2 },
      centerSand: { point: [59, 68], access: 'rightBack', pose: 1 },
    },
    placeOrder: ['rock', 'cave', 'frontSand', 'acacia', 'rightSand', 'centerSand'],
    glassTop: 84,
    residentWidth: 19.8,
    stepDuration: .62,
    stepLift: -2.4,
    speed: [4.1, 7.1],
    pauses: { 1: [18, 38], 2: [30, 65] },
  },
};
