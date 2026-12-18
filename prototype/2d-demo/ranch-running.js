import {RANCH_FOOTHILLS,SOUTHERN_FOOTHILLS,steepFoothillText} from './southern-foothills-story.js';
import {isReservoirWallDirection} from './ranch-screen-observation.js';

// All pairs below were run in both directions in the original game.
const trails = [
  ['base_of_tower','north_of_tower'], ['base_of_tower','ne_of_tower'],
  ['base_of_tower','east_of_tower'], ['base_of_tower','nw_of_tower'],
  ['north_of_tower','nw_of_tower'], ['north_of_tower','west_of_tower'],
  ['north_of_tower','ne_of_tower'], ['north_of_tower','east_of_tower'],
  ['north_of_tower','tower_eastern_foothills'], ['ne_of_tower','tower_eastern_foothills'],
  ['east_of_tower','ne_of_tower'], ['east_of_tower','shallow_crater'],
  ['south_of_tower','east_of_tower'], ['south_of_tower','shallow_crater'],
  ['south_of_tower','sw_of_tower'], ['south_of_tower','west_of_tower'],
  ['west_of_tower','nw_of_tower'], ['nw_of_tower','tower_nw_road'],
  ['tower_nw_road','tower_outer_road'],
  ['north_of_tower','tower_eastern_desert'], ['ne_of_tower','tower_eastern_desert'],
  ['nw_of_tower','tower_eastern_desert'], ['tower_nw_road','tower_eastern_desert'],
  ['tower_outer_road','tower_eastern_desert'],
  ['tower_eastern_desert','tower_eastern_foothills'],
  ['tower_outer_road','tower_northern_desert'],
  ['tower_northern_desert','tower_southwest_desert'],
  ['tower_northern_desert','tower_eastern_desert'],
  ['base_of_tower','west_of_tower'], ['west_of_tower','sw_of_tower'],
  ['base_of_tower','sw_of_tower'], ['sw_of_tower','tower_southwest_road'],
  ['tower_southwest_road','tower_desert_crossroads'],
  ['base_of_tower','south_of_tower'], ['south_of_tower','tower_south_highway'],
  ['tower_south_highway','tower_far_south_highway'], ['tower_far_south_highway','tower_crossroads_highway'],
  ['tower_far_south_highway','southern_dirt_road'],
  ['tower_far_south_highway','tower_roadside_shed'], ['tower_roadside_shed','southern_dirt_road'],
  ['tower_crossroads_highway','tower_desert_crossroads'],
  ['base_of_tower','shallow_crater'], ['shallow_crater','nw_ranch'],
  ['nw_ranch','ne_ranch'], ['nw_ranch','sw_ranch'], ['sw_ranch','se_ranch'],
  ['ne_ranch','front_yard'], ['se_ranch','front_yard'],
  ['front_yard','north_reservoir'], ['front_yard','south_reservoir'],
  ['ne_ranch','north_reservoir'], ['se_ranch','south_reservoir'],
  ['north_reservoir','under_windmill'], ['south_reservoir','under_windmill'],
  ['se_ranch','highway_eastern_desert'], ['nw_ranch','highway_eastern_desert'],
  ['nw_ranch',RANCH_FOOTHILLS], ['ne_ranch',RANCH_FOOTHILLS],
  // The fixed tower-side approaches cost 20 moves out and 30 back.
  // Branching exits still check their own source-dependent canRun flag.
  ['shallow_crater',RANCH_FOOTHILLS], ['east_of_tower',RANCH_FOOTHILLS],
  ['ne_of_tower',RANCH_FOOTHILLS],
  ['north_reservoir',RANCH_FOOTHILLS], ['under_windmill',RANCH_FOOTHILLS],
  ['southern_dirt_road',SOUTHERN_FOOTHILLS], ['highway_eastern_desert',SOUTHERN_FOOTHILLS],
  ['southern_dirt_road','highway_eastern_desert'],
  ['sw_ranch',SOUTHERN_FOOTHILLS], ['se_ranch',SOUTHERN_FOOTHILLS], ['south_reservoir',SOUTHERN_FOOTHILLS],
  ['under_windmill',SOUTHERN_FOOTHILLS],
  ['sw_ranch','highway_eastern_desert'], ['shallow_crater','highway_eastern_desert'],
];
const trailKeys = new Set(trails.flatMap(([a,b]) => [a + '/' + b, b + '/' + a]));

export const runningText = 'You run for a few minutes.\n\n你跑了几分钟。';

export function runningHeading(input) {
  const english = input.match(/^run\s+([a-z]+)$/);
  if (english) return english[1];
  const chinese = input.match(/^(?:跑向([东西南北]{1,2})|[向往]([东西南北]{1,2})跑)$/);
  return chinese ? chinese[1] || chinese[2] : null;
}

export function canRunRanchDirection(state, room, direction) {
  if (state.chapter !== 'ranch' && state.chapter !== 'desert') return false;
  const exits = typeof room?.exits === 'function' ? room.exits(state) : room?.exits;
  const route = exits?.[direction];
  if (!route) return false;
  if (route.possibleTargets) return route.canRun===true;
  const to = typeof route === 'string' ? route : route.to;
  if (route.when && !route.when(state)) {
    const onRidge=state.room===RANCH_FOOTHILLS || state.room===SOUTHERN_FOOTHILLS;
    return to === state.room && (route.canRun===true || isReservoirWallDirection(state.room, direction) ||
      (onRidge && route.fail===steepFoothillText));
  }
  return route.canRun===true || trailKeys.has(state.room + '/' + to);
}
