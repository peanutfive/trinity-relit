// The original charges twenty moves for each of these walks in either direction.
// Adjacent indoor rooms and the paths from the front yard use the ordinary move.
const longRoads = new Set([
  'base_of_tower/shallow_crater',
  'base_of_tower/west_of_tower',
  'base_of_tower/nw_of_tower',
  'nw_of_tower/west_of_tower',
  'sw_of_tower/west_of_tower',
  'base_of_tower/sw_of_tower',
  'nw_of_tower/tower_nw_road',
  'tower_nw_road/tower_outer_road',
  'nw_ranch/shallow_crater',
  'ne_ranch/nw_ranch',
  'ne_ranch/north_reservoir',
  'north_reservoir/under_windmill',
  'nw_ranch/sw_ranch',
  'se_ranch/sw_ranch',
  'se_ranch/south_reservoir',
  'south_reservoir/under_windmill',
]);

const sand='tower_southwest_desert';
const sandNeighbors=new Set(['tower_nw_road','tower_outer_road','nw_of_tower','west_of_tower','sw_of_tower']);

export function ranchRoadTurns(fromRoom, toRoom) {
  if(fromRoom===sand&&sandNeighbors.has(toRoom))return 30;
  if(toRoom===sand&&sandNeighbors.has(fromRoom))return 20;
  const key = [fromRoom, toRoom].sort().join('/');
  return longRoads.has(key) ? 20 : 1;
}

export function departingRanchRoad(state,room,direction,random=Math.random) {
  if(state.chapter!=='ranch' && state.chapter!=='desert')return null;
  const exits=typeof room.exits==='function'?room.exits(state):room.exits;
  const route=exits?.[direction];
  if(!route)return null;
  if(route.when&&!route.when(state))return null;
  // Rendering and pathfinding read exits often. Only a committed walk chooses its destination.
  const to=route.possibleTargets
    ?route.possibleTargets[Math.floor(random()*route.possibleTargets.length)]
    :typeof route==='string'?route:route.to;
  const turns=route.walkTurns ?? ranchRoadTurns(state.room,to);
  if(turns===1)return null;
  const chapter=typeof route.chapter==='function'?route.chapter(to):route.chapter;
  const westTrail=(state.room==='west_of_tower' && (to==='base_of_tower'||to==='sw_of_tower')) ||
    (to==='west_of_tower' && (state.room==='base_of_tower'||state.room==='sw_of_tower'));
  const text=route.text ?? (westTrail ? 'You amble along for several minutes.\n\n你缓步走了几分钟。'
    : 'You walk along for several minutes.\n\n你沿路走了几分钟。');
  return {to,turns,...(chapter?{chapter}:{}),act:route.act,text};
}
