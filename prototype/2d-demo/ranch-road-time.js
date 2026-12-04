// The original charges twenty moves for each of these walks in either direction.
// Adjacent indoor rooms and the paths from the front yard use the ordinary move.
const longRoads = new Set([
  'base_of_tower/shallow_crater',
  'base_of_tower/west_of_tower',
  'base_of_tower/nw_of_tower',
  'nw_of_tower/west_of_tower',
  'nw_of_tower/tower_nw_road',
  'tower_nw_road/tower_outer_road',
  'nw_ranch/shallow_crater',
  'ne_ranch/nw_ranch',
  'nw_ranch/sw_ranch',
]);

export function ranchRoadTurns(fromRoom, toRoom) {
  const key = [fromRoom, toRoom].sort().join('/');
  return longRoads.has(key) ? 20 : 1;
}

export function departingRanchRoad(state,room,direction) {
  if(state.chapter!=='ranch' && state.chapter!=='desert')return null;
  const exits=typeof room.exits==='function'?room.exits(state):room.exits;
  const route=exits?.[direction];
  if(!route)return null;
  const to=typeof route==='string'?route:route.to;
  const turns=ranchRoadTurns(state.room,to);
  if(turns===1 || (route.when && !route.when(state)))return null;
  return {to,turns,act:route.act,text:route.text ?? 'You walk along for several minutes.\n\n你沿路走了几分钟。'};
}
