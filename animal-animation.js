import { animations } from './habitat-layouts.js';
// Four tiles per row. The first five rows run from side to front diagonal,
// rear, rear diagonal, and front. Later rows hold the stationary poses.
export const animalAtlasColumns = 4;
const walkRows = [2, 3, 0, 1, 4];
export const climbTakeoff = .16, climbLanding = .85;

const quietFrames = [20, 5, 9, 13, 17];
const standingTiles = [20, 32, 33, 34, 35];
const tile = {
  stand: 20, gesture: 21, halfSit: 22, sit: 23,
  crouch: 24, lie: 25, curl: 26, sleep: 27,
};

export function animalWalkRow(dx, dy) {
  const angle = Math.atan2(dy, Math.abs(dx));
  return walkRows[Math.round(angle / (Math.PI / 4)) + 2];
}

// Each wait has a short one-way entrance and exit, with one stable target pose.
export function quietPose(position, entry, target, step = .16) {
  const duration = Math.max(0, position.pauseDuration ?? 0);
  const remaining = Math.max(0, position.waiting ?? duration);
  const elapsed = Math.max(0, duration - remaining);
  const interval = Math.min(step, duration / (entry.length * 4 || 1));
  if (interval > 0) {
    if (elapsed < entry.length * interval) return entry[Math.floor(elapsed / interval)];
    if (remaining < entry.length * interval) return entry[Math.floor(remaining / interval)];
  }
  return target;
}

// 0 = dry walk; 1 = shallow wading; 2 = middle water; 3 = swimming.
export function animalSwimDepthStage(position) {
  const depth = position.swim?.depth ?? 0;
  return depth <= 0.001 ? 0 : depth < 1.5 ? 1 : depth < 2.5 ? 2 : 3;
}
export function usesSwimAtlas(position) { return animalSwimDepthStage(position) > 0; }

export function animalAnimationFrame(kind, position) {
  const {stride,extendedPoses,actionFrames = {},swimming,continuousClimb} = animations[kind];
  const walkRow = position.walkRow ?? 0;
  const walkStart = walkRow * animalAtlasColumns;
  const depth = animalSwimDepthStage(position);
  if(swimming && depth > 0) {
    const start=[20,24,32,28,36][walkRow];
    if(depth < 3) return start+depth;
    if(position.swim.phase==='float') return start+3;
    return walkStart+Math.floor((position.walkDistance??0)/swimming.stride*4)%4;
  }
  if(swimming && position.swim?.phase==='float') return standingTiles[walkRow];
  if (continuousClimb) {
    // Opt-in arboreal locomotion: alternate grips continuously; no leap.
    if (position.climb != null) {
      if(position.climbSurface==='beam') return Math.floor((position.walkDistance??0)/continuousClimb.stride*4)%4;
      const phase = Math.floor((position.walkDistance ?? 0) / continuousClimb.stride * continuousClimb.frames.length);
      return continuousClimb.frames[phase % continuousClimb.frames.length];
    }
    if (position.treeRest) return continuousClimb.rest;
    if (position.treeHold) return position.climbSurface==='beam'?tile.stand:continuousClimb.hold;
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
  if (action === 'stand') return standInHeading;
  if (['graze','gnaw','drink','eat','feed'].includes(action)) return quietPose(position,[standInHeading],actionFrames[action]?.frames[0]??tile.gesture);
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
  if (action === 'sit') return quietPose(position, extendedPoses?[standInHeading,tile.halfSit]:[standInHeading],tile.sit);
  if (action === 'lie') return quietPose(position,[standInHeading,tile.crouch],tile.lie);
  if (action === 'sleep') return quietPose(position,[standInHeading,tile.crouch,extendedPoses?tile.curl:tile.lie],tile.sleep);
  return standInHeading;
}

export function animalFrameFacing(frame, facing, swimming = false) {
  const row = Math.floor(frame / animalAtlasColumns);
  if(swimming)return [2,4,8,9].includes(row)?1:facing;
  return row === 2 || row === 4 || frame === 33 || frame === 35 || frame === 39 ? 1 : facing;
}
