import {MOUNTAIN_FOCUS} from './mountain-optics.js';
import {DESERT_ARRIVAL_LAYOUT} from './desert-arrival-layout.js';

const views = {
  southern_foothills: {mountains:[369,64], foothills:[390,143]},
  ranch_foothills: {mountains:[202,77], foothills:[267,97]},
  tower_eastern_foothills: {mountains:[412,60], foothills:[399,129]},
  highway_eastern_desert: {mountains:[433,99]},
  southern_dirt_road: {mountains:[437,98]},
};

export function mountainLensMotion(before,after,command) {
  const view = views[before.room];
  if (!view || before.room !== after.room || !(after.turns > before.turns)) return null;
  const target = /^look at (mountains|foothills) through binoculars$/.exec(command)?.[1];
  if (!view[target] || !['inventory','worn'].includes(after.itemLoc?.binoculars)) return null;
  const focus = MOUNTAIN_FOCUS[target];
  if (after.counters?.binoculars_shore_target !== focus) return null;
  const retained = before.counters?.binoculars_shore_target === focus &&
    !before.flags?.includes('binoculars_focused_on_roadrunner');
  return {
    kind:'focus', from:before.room, to:after.room, start:before.visual.player, end:after.visual.player,
    target, plateURL:DESERT_ARRIVAL_LAYOUT[before.room].image,
    focusAt:view[target], zoom:target === 'mountains' ? 4.6 : 3.8,
    duration:2.25, still:retained || after.visual.effects === false,
  };
}
