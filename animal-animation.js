// Four tiles per row. The first five rows run from side to front diagonal,
// rear, rear diagonal, and front. Later rows hold the stationary poses.
export const animalAtlasColumns = 4;
const walkRows = [2, 3, 0, 1, 4];
const strides = { fox: 5.2, lion: 7.1, meerkat: 4.1, wombat: 4.8, bear: 7.6 };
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
  const walkRow = position.walkRow ?? 0;
  const walkStart = walkRow * animalAtlasColumns;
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
    return walkStart + Math.floor((position.walkDistance ?? 0) / strides[kind] * animalAtlasColumns) % animalAtlasColumns;
  }
  if (!position.action) return position.pose === 1 ? tile.sit : tile.lie;
  const { waiting, action } = position;
  const elapsed = position.pauseDuration - waiting;
  const standInHeading = (kind === 'fox' ? standingTiles : quietFrames)[walkRow];
  if (action === 'stand') return kind === 'fox' && elapsed >= .45 && waiting >= .2 ? lookingTiles[walkRow] : standInHeading;
  if (action === 'sniff' || action === 'groom' || action === 'scratch') {
    if (elapsed < .15 || waiting < .15) return tile.stand;
    return tile.gesture;
  }
  if (elapsed < .18) return standInHeading;
  if (waiting < .23) return tile.stand;
  if (action === 'sit') {
    if (elapsed < .48 || waiting < .5) return kind === 'fox' ? tile.halfSit : tile.stand;
    return tile.sit;
  }
  if (elapsed < .45 || waiting < .48) return kind === 'meerkat' ? tile.gesture : tile.crouch;
  if (action === 'lie' || elapsed < 1.15 || waiting < .75) return tile.lie;
  if (kind !== 'fox') return tile.sleep;
  if (elapsed < 1.55 || waiting < 1.05) return tile.curl;
  return Math.floor(elapsed / 1.1) % 2 ? tile.sleep : tile.sleepBreath;
}

export function animalFrameFacing(frame, facing) {
  const row = Math.floor(frame / animalAtlasColumns);
  return row === 2 || row === 4 || frame === 33 || frame === 35 || frame === 39 ? 1 : facing;
}
