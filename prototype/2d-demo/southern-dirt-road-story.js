import {SOUTHERN_FOOTHILLS,southernFoothillEntrance} from './southern-foothills-story.js';
export const SOUTHERN_DIRT_ROAD='southern_dirt_road';
const junction='tower_far_south_highway',shed='tower_roadside_shed',flat='highway_eastern_desert';
const originCounter='southern_dirt_road_origin';
const sources=[null,junction,shed,flat,SOUTHERN_FOOTHILLS];
export const tracklessSouthDirections=['se','s','sw'];

export const returningToShed=s=>sources[s.counters?.[originCounter]]===shed;

export function enterSouthernDirtRoad(from){
  return {to:SOUTHERN_DIRT_ROAD,walkTurns:from===flat||from===SOUTHERN_FOOTHILLS?30:20,
    text:'You amble for several minutes.\n\n你缓步走了几分钟。',
    act(s){s.setCnt(originCounter,sources.indexOf(from));}};
}
export function southernDirtRoadRoom(north,horizonEvents,tracklessRefusal){
  const road='southern_dirt_road';
  return {name:'Desert',cn:'南部土路',
    desc:()=>'A lone road wanders northwest across the empty desert.\n\n空旷的荒漠中，只有一条土路蜿蜒着伸向西北。',
    exits(s){
      const fromShed=returningToShed(s);
      const west=fromShed?{to:shed,walkTurns:30,text:'You walk for several minutes.\n\n你走了几分钟。'}:junction;
      const exits={n:north,ne:southernFoothillEntrance,e:southernFoothillEntrance,w:west,nw:west};
      for(const dir of tracklessSouthDirections)exits[dir]={to:road,when:()=>false,fail:tracklessRefusal};
      return exits;
    },
    events:[...horizonEvents(road),
      {id:road+'_look_northwest',match:{verb:['southern_look_direction'],noun:['nw']},
        text:'You see the dirt road that way.\n\n往那边能看到土路。'},
      {id:road+'_look_desert',match:{verb:['southern_look_direction']},
        text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:road+'_track',match:{verb:['examine'],noun:['road','dirt road','dirt trail','trail','路','土路','土径','小径','公路']},
        act(s){s.setFlag('southern_track_seen');},
        text:'The dirt road leads northwest.\n\n土路通往西北。'},
      {id:road+'_horizon',match:{verb:['examine'],noun:['horizon','地平线']},
        text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"},
      {id:road+'_ground',match:{verb:['examine'],noun:['desert','荒地','沙漠']},act(s,e){e.describeRoom();},text:''},
      {id:road+'_listen',match:{verb:['highway_desert_listen']},
        text:"You don't hear anything unusual.\n\n你没有听见什么异样的动静。"}]};
}
