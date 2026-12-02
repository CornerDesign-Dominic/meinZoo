// Four tiles per row. The first five rows run from side to front diagonal,
// rear, rear diagonal, and front. Later rows hold the stationary poses.
export const foxAtlasColumns = 4;
const walkRows = [2, 3, 0, 1, 4];
const stride = 5.2;
const standingTiles = [20, 32, 33, 34, 35];
const lookingTiles = [36, 37, 33, 38, 39];
const tile = {
  stand: 20, sniff: 21, halfSit: 22, sit: 23,
  crouch: 24, lie: 25, curl: 26, sleep: 27,
  sleepBreath: 29,
};

export function foxWalkRow(dx, dy) {
  const angle = Math.atan2(dy, Math.abs(dx));
  return walkRows[Math.round(angle / (Math.PI / 4)) + 2];
}

export function foxAnimationFrame(position) {
  const walkRow = position.foxWalkRow ?? 0;
  const walkStart = walkRow * foxAtlasColumns;
  if (position.play?.kind === 'hop') {
    const { progress } = position.play;
    return progress < .12 || progress > .88 ? standingTiles[walkRow] : walkStart + 1;
  }
  if (position.pose === 0) {
    return walkStart + Math.floor((position.walkDistance ?? 0) / stride * foxAtlasColumns) % foxAtlasColumns;
  }
  if (!position.foxAction) return position.pose === 1 ? tile.sit : tile.lie;
  const { waiting, foxAction } = position;
  const elapsed = position.foxPauseDuration - waiting;
  const standInHeading = standingTiles[walkRow];
  if (foxAction === 'stand') return elapsed >= .45 && waiting >= .2 ? lookingTiles[walkRow] : standInHeading;
  if (foxAction === 'sniff') {
    if (elapsed < .15 || waiting < .15) return tile.stand;
    return tile.sniff;
  }
  if (elapsed < .18) return standInHeading;
  if (waiting < .23) return tile.stand;
  if (foxAction === 'sit') return elapsed < .48 || waiting < .5 ? tile.halfSit : tile.sit;
  if (elapsed < .45 || waiting < .48) return tile.crouch;
  if (foxAction === 'lie' || elapsed < 1.15 || waiting < .75) return tile.lie;
  if (elapsed < 1.55 || waiting < 1.05) return tile.curl;
  return Math.floor(elapsed / 1.1) % 2 ? tile.sleep : tile.sleepBreath;
}

export function foxFrameFacing(frame, facing) {
  const row = Math.floor(frame / foxAtlasColumns);
  return row === 2 || row === 4 || frame === 33 || frame === 35 || frame === 39 ? 1 : facing;
}
