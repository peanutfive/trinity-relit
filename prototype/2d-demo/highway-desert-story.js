import {SOUTHERN_FOOTHILLS,southernFoothillEntrance} from './southern-foothills-story.js';
import {SOUTHERN_DIRT_ROAD,enterSouthernDirtRoad} from './southern-dirt-road-story.js';
export const EASTERN_HIGHWAY_DESERT='highway_eastern_desert';
const south='south_of_tower',straight='tower_south_highway',junction='tower_far_south_highway';
const crater='shallow_crater',ranchCorner='nw_ranch',southwestRanch='sw_ranch',southeastRanch='se_ranch';
const origins=[null,south,straight,junction,SOUTHERN_DIRT_ROAD,SOUTHERN_FOOTHILLS,crater,ranchCorner,southwestRanch,southeastRanch];
const originCounter='eastern_highway_desert_origin';

export function easternHighwayOrigin(s){
  return origins[s.counters?.[originCounter]];
}

export function highwayDesertEntrance(to,origins,counter){
  return {to,walkTurns:20,text:'You amble for several minutes.\n\n你缓步走了几分钟。',
    act(s){s.setCnt(counter,Math.max(0,origins.indexOf(s.room)));}};
}
export const easternHighwayDesertEntrance=highwayDesertEntrance(EASTERN_HIGHWAY_DESERT,origins,originCounter);
const walk='You walk for several minutes.\n\n你走了几分钟。';
export const craterDesertEntrance={...easternHighwayDesertEntrance,text:walk};
export function desertReturnRoute(candidates,origin){
  const targets=candidates.includes(origin)?[origin]:candidates;
  // Old saves without a recorded approach can still walk without guessing a return road.
  const route={to:targets[0],walkTurns:30,canRun:Boolean(origin)};
  if(targets.length>1)route.possibleTargets=targets;
  else route.text=walk;
  return route;
}

export function highwayDesertEvents(id,towerDirection,horizonEvents){
  return [...horizonEvents(id),
      {id:id+'_listen',match:{verb:['highway_desert_listen']},text:"You don't hear anything unusual.\n\n你没有听见什么异样的动静。"},
      ...(towerDirection?[{id:id+'_look_tower',match:{verb:['southern_look_direction'],noun:[towerDirection]},text:'You see the tower that way.\n\n朝那个方向能望见高塔。'}]:[]),
      {id:id+'_look_desert',match:{verb:['southern_look_direction']},text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:id+'_horizon',match:{verb:['examine'],noun:['horizon','地平线']},text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"},
      {id:id+'_ground',match:{verb:['examine'],noun:['desert','road','path','trail','荒地','沙漠','路','公路','小径']},act(s,e){e.describeRoom();},text:''}];
}

function mixedHighwayRoute(candidates,origin){
  return {...desertReturnRoute(candidates),canRun:Boolean(origin),chapter:to=>to===ranchCorner||to===southwestRanch?'ranch':null,
    act(s,e,to){if(to===SOUTHERN_FOOTHILLS)southernFoothillEntrance.act(s,e,to);}};
}

export function easternHighwayDesertRoom(horizonEvents){
  return {name:'Desert',cn:'公路东侧荒地',
    desc:()=>'The desert around you is flat and empty. Only the distant tower relieves the monotony of the landscape.\n\n四周的荒漠平坦空旷，只有远处的高塔让景色有了一点变化。',
    exits(s){
      const origin=easternHighwayOrigin(s);
      const highwayReturn=candidates=>desertReturnRoute(candidates,origin);
      const exits={se:southernFoothillEntrance,s:enterSouthernDirtRoad(EASTERN_HIGHWAY_DESERT),sw:highwayReturn([junction,straight]),w:highwayReturn([straight]),
        nw:highwayReturn([straight,south])};
      exits.n=mixedHighwayRoute([crater,southwestRanch],origin);
      exits.ne=mixedHighwayRoute([ranchCorner,southwestRanch],origin);
      exits.e=mixedHighwayRoute([SOUTHERN_FOOTHILLS,southwestRanch],origin);
      if(origin===crater){
        const back={to:crater,walkTurns:30,text:'You trudge for several minutes.\n\n你在沙地里跋涉了几分钟。'};
        exits.n=back;exits.ne=back;
      }
      if(origin===ranchCorner||origin===southwestRanch){
        const back={to:origin,chapter:'ranch',walkTurns:30,text:'You amble for several minutes.\n\n你缓步走了几分钟。'};
        exits.e=back;exits.ne=back;
        if(origin===southwestRanch){exits.n=back;exits.se=back;}
      }
      if(origin===southeastRanch){
        exits.ne={to:southeastRanch,chapter:'ranch',walkTurns:30,text:walk};
      }
      return exits;
    },
    events:highwayDesertEvents(EASTERN_HIGHWAY_DESERT,'nw',horizonEvents)};
}
