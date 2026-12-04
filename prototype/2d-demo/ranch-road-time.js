// The original charges twenty moves for each of these walks in either direction.
// Adjacent indoor rooms and the paths from the front yard use the ordinary move.
const longRoads = new Set([
  'base_of_tower/shallow_crater',
  'nw_ranch/shallow_crater',
  'ne_ranch/nw_ranch',
  'nw_ranch/sw_ranch',
]);

export function ranchRoadTurns(fromRoom, toRoom) {
  const key = [fromRoom, toRoom].sort().join('/');
  return longRoads.has(key) ? 20 : 1;
}
