import { animations } from './habitat-layouts.js';
// Four tiles per row. The first five rows run from side to front diagonal,
// rear, rear diagonal, and front. Later rows hold the stationary poses.
export const animalAtlasColumns = 4;
const walkRows = [2, 3, 0, 1, 4];
export const climbTakeoff = .16, climbLanding = .85;

const quietFrames = [20, 5, 9, 13, 17];
const standingTiles = [20, 32, 33, 34, 35];
const lookingTiles = [36, 37, 33, 38, 39];
const tile = {
  stand: 20, gesture: 21, halfSit: 22, sit: 23,
  crouch: 24, lie: 25, curl: 26, sleep: 27,
  sleepBreath: 29,
};

export function animalWalkRow(dx, dy) {
  const angle = Math.atan2(dy, Math.abs(dx));
  return walkRows[Math.round(angle / (Math.PI / 4)) + 2];
}

export function animalAnimationFrame(kind, position) {
  const {stride,extendedPoses,actionFrames = {},swimming,continuousClimb,groundSleepBreath} = animations[kind];
  const walkRow = position.walkRow ?? 0;
  const walkStart = walkRow * animalAtlasColumns;
  if(swimming&&position.swim){
    const {phase,progress,elapsed}=position.swim;
    if(phase==='enter'||phase==='exit'){
      // Transition rows: side, front diagonal, rear diagonal, rear, front.
      const start=[20,24,32,28,36][walkRow];
      const step=Math.min(3,Math.floor(progress*4));
      return start+(phase==='exit'?3-step:step);
    }
    if(phase==='float')return walkStart+Math.floor(elapsed*3)%4;
    return walkStart+Math.floor((position.walkDistance??0)/swimming.stride*4)%4;
  }
  if (continuousClimb) {
    // Opt-in arboreal locomotion: alternate grips continuously; no leap.
    if (position.climb != null) {
      const phase = Math.floor((position.walkDistance ?? 0) / continuousClimb.stride * continuousClimb.frames.length);
      return continuousClimb.frames[phase % continuousClimb.frames.length];
    }
    if (position.treeRest) return continuousClimb.rest;
    if (position.treeHold && position.pose !== 0) return continuousClimb.hold;
  }
  // Marked ascent/descent edges: prepare, leap, land. Other species keep their existing walk cycles.
  if (position.climb != null) {
    if (position.climb < climbTakeoff) return tile.crouch;
    if (position.climb < climbLanding) return 28;
    return tile.stand;
  }
  if (position.play?.kind === 'pounce') {
    const { progress } = position.play;
    if (progress < .24 || progress >= .8) return progress >= .92 ? tile.stand : tile.crouch;
    return 28;
  }
  if (position.play?.kind === 'hop') {
    const { progress } = position.play;
    return progress < .12 || progress > .88 ? standingTiles[walkRow] : walkStart + 1;
  }
  if (position.pose === 0) {
    return walkStart + Math.floor((position.walkDistance ?? 0) / stride * animalAtlasColumns) % animalAtlasColumns;
  }
  if (!position.action) return position.pose === 1 ? tile.sit : tile.lie;
  const { waiting, action } = position;
  const elapsed = position.pauseDuration - waiting;
  const standInHeading = (extendedPoses ? standingTiles : quietFrames)[walkRow];
  if (action === 'stand') return extendedPoses && elapsed >= .45 && waiting >= .2 ? lookingTiles[walkRow] : standInHeading;
  const cycle = actionFrames[action];
  if (cycle) {
    // Opt-in repeated stationary gestures. No position change or sliding.
    if (elapsed < .15 || waiting < .15) return tile.stand;
    return cycle.frames[Math.floor((elapsed - .15) / cycle.seconds) % cycle.frames.length];
  }
  if (action === 'sniff' || action === 'groom' || action === 'scratch') {
    if (elapsed < .15 || waiting < .15) return tile.stand;
    return tile.gesture;
  }
  if (elapsed < .18) return standInHeading;
  if (waiting < .23) return tile.stand;
  if (action === 'sit') {
    if (elapsed < .48 || waiting < .5) return extendedPoses ? tile.halfSit : tile.stand;
    return tile.sit;
  }
  if (elapsed < .45 || waiting < .48) return tile.crouch;
  if (action === 'lie' || elapsed < 1.15 || waiting < .75) return tile.lie;
  if (!extendedPoses) return tile.sleep;
  if (elapsed < 1.55 || waiting < 1.05) return tile.curl;
  return Math.floor(elapsed / 1.1) % 2 ? tile.sleep : (groundSleepBreath ?? tile.sleepBreath);
}

export function animalFrameFacing(frame, facing, swimming = false) {
  const row = Math.floor(frame / animalAtlasColumns);
  if(swimming)return [2,4,8,9].includes(row)?1:facing;
  return row === 2 || row === 4 || frame === 33 || frame === 35 || frame === 39 ? 1 : facing;
}
