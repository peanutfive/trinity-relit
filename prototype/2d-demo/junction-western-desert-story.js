import {highwayDesertEvents} from './highway-desert-story.js';
import {BLOCKHOUSE} from './blockhouse-story.js';

export const JUNCTION_WESTERN_DESERT='junction_western_desert';
const junction='tower_far_south_highway',bend='tower_crossroads_highway',crossing='tower_desert_crossroads';
const originCounter='junction_western_desert_origin';
const southernFlat='crossroads_southern_desert';
// Save files store the index. Always append a newly connected approach.
const shed='tower_roadside_shed';
const approaches=[null,junction,bend,crossing,southernFlat,shed,BLOCKHOUSE];
const originOf=s=>approaches[s.counters?.[originCounter]];
export {originOf as junctionOrigin};
export const uncertainSoutheast=s=>originOf(s)!==shed;

export const junctionDesertEntrance={
  to:JUNCTION_WESTERN_DESERT, walkTurns:20, canRun:true,
  text:'You amble for several minutes.\n\n你缓步走了几分钟。',
  act(s){s.setCnt(originCounter,Math.max(0,approaches.indexOf(s.room)));},
};

// Approaching across sand takes longer than leaving a paved road.
export const junctionDesertFromSouthernFlat={...junctionDesertEntrance,walkTurns:30};

export function junctionDesertRoom(horizonEvents,refusal){
  function returnRoad(candidates,origin){
    if(candidates.includes(origin))return {to:origin,walkTurns:30,canRun:true};
    return {to:candidates[0],possibleTargets:candidates,walkTurns:30,canRun:Boolean(origin)};
  }
  const trackless={to:JUNCTION_WESTERN_DESERT,when:()=>false,canRun:true,fail:refusal};
  return {
    name:'Desert',cn:'岔口西侧荒地',
    desc:()=>'Empty tracts of desert surround you on every side.\n\n四面望去，尽是空旷的荒漠。',
    exits(s){
      // Even a save missing its approach must have a way out on foot.
      const origin=originOf(s);
      const toShed={to:shed,walkTurns:30,canRun:true,text:'You walk for several minutes.\n\n你走了几分钟。'};
      const east=origin===shed?toShed:returnRoad([junction,bend],origin);
      return {n:returnRoad([bend,crossing],origin),ne:east,e:east,
        se:{...toShed,mayRefuse:uncertainSoutheast(s)},s:trackless,sw:trackless,
        w:origin===BLOCKHOUSE?{to:BLOCKHOUSE,walkTurns:30,canRun:true}
          :{to:BLOCKHOUSE,possibleTargets:[BLOCKHOUSE,southernFlat],walkTurns:30,canRun:true},
        nw:{to:BLOCKHOUSE,walkTurns:30,canRun:true}};
    },
    events:highwayDesertEvents(JUNCTION_WESTERN_DESERT,null,horizonEvents),
  };
}
