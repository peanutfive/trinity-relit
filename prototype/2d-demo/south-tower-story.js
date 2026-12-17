import {junctionDesertEntrance} from './junction-western-desert-story.js';
import {enterSouthernDirtRoad} from './southern-dirt-road-story.js';
import {easternHighwayDesertEntrance} from './highway-desert-story.js';
import {westernHighwayDesertEntrance} from './western-highway-desert-story.js';
import {ROADSIDE_SHED,roadsideShedRoom} from './roadside-shed-story.js';

export const SOUTH_OF_TOWER='south_of_tower';
export const SOUTH_HIGHWAY='tower_south_highway';
export const FAR_SOUTH_HIGHWAY='tower_far_south_highway';
export const CROSSROADS_HIGHWAY='tower_crossroads_highway';
const crater='shallow_crater',routeCounter='crater_west_route';
const enterEastFlat={...easternHighwayDesertEntrance,canRun:true};
const walk=to=>({to,walkTurns:20,text:to===ROADSIDE_SHED?'You amble for several minutes.\n\n你缓步走了几分钟。':'You walk for several minutes.\n\n你走了几分钟。'});

export function recordCraterApproach(s,destination){
  if(s.room===destination)return;
  if(destination===crater){
    s.setCnt(routeCounter,legacySand(s.room)?2:1);
  }else if(s.room===crater&&s.counters[routeCounter]===2&&!legacySand(destination)){
    s.setCnt(routeCounter,1);
  }
}

const legacySand=room=>room==='desert_5'||room==='desert_6';

export function westFromCrater(s){
  return s.counters?.[routeCounter]===2?'desert_5':walk(SOUTH_OF_TOWER);
}

// The retired desert rooms keep their original east passage for games that explored them.
// Both live states and the chapter-chart view provide the same saved list of visits.
export function hasLegacyCraterEast(s){
  if(s.counters?.[routeCounter]===2 || s.flags?.has?.('legacy_crater_east'))return true;
  for(const id of s.visited ?? []){
    if(/^(?:desert_[1-9]|foothills_[1-3]|paved_road_[1-6])$/.test(id))return true;
  }
  return false;
}

export function restoreCraterApproach(s){
  if(s.room!==crater)return;
  if(s.counters[routeCounter]==null)s.setCnt(routeCounter,2);
  // A detour can change the western approach before the first visit to the old sand.
  if(s.counters[routeCounter]===2)s.setFlag('legacy_crater_east');
}

const generalRoad=['road','paved road','公路','路','铺面公路'];
const mainRoad=['south road','南方公路','南北公路','南路'];
const alongMain='The road leads north towards the tower, and south into the desert.\n\n公路向北通往高塔，向南深入荒漠。';
const seeMain='You see the south road that way.\n\n往那边能看见南面的公路。';
const seeDesert='You see the desert that way.\n\n往那边看去，是一片荒漠。';

function highwayEvents(room,prefix,horizonEvents){
  const junction=room===FAR_SOUTH_HIGHWAY;
  const event=(suffix,verb,noun,text)=>({id:prefix+suffix,match:{verb:[verb],noun},text});
  const look=(suffix,noun,text)=>event(suffix,'southern_look_direction',noun,text);
  const examine=(suffix,noun,text)=>event(suffix,'examine',noun,text);
  const events=[...horizonEvents(room)];
  if(junction){
    events.push(
      examine('_pavement',[...generalRoad,'northwest road','西北公路','西北弯道'],
        'The road curves northwest, into the desert.\n\n公路弯向西北，伸入荒漠。'),
      examine('_main_road',mainRoad,alongMain),
      examine('_trail',['trail','dirt road','dirt trail','土路','土径','东南土路'],
        'The dirt road leads southeast.\n\n土路通往东南。'),
      look('_look_trail',['nw','se'],'You see the dirt road that way.\n\n往那边能看到土路。'),
      look('_look_road',['n','s'],seeMain)
    );
  }else{
    events.push(examine('_pavement',[...generalRoad,...mainRoad],alongMain));
    if(room===ROADSIDE_SHED){
      events.push(look('_look_road',['n','s'],seeMain),
        look('_look_northeast',['ne'],'You see the shelter that way.\n\n往那边能看到掩体。'));
    }else{
      events.push(look('_look_tower',['n'],'You see the tower that way.\n\n朝那个方向能望见高塔。'),
        look('_look_road',['s'],seeMain));
    }
  }
  const ground=['desert','荒地','沙漠'];
  if(!junction)ground.push('trail','土路');
  return [...events,
    {id:prefix+'_look_desert',match:{verb:['southern_look_direction']},text:seeDesert},
    examine('_lines',['instrument lines','lines','poles','线缆','矮杆'],
      "You don't see anything unusual about the instrument lines.\n\n这些线缆看上去没什么特别。"),
    examine('_horizon',['horizon','地平线'],"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"),
    {id:prefix+'_ground',match:{verb:['examine'],noun:ground},act(s,e){e.describeRoom();},text:''}];
}

export function southTowerRooms(horizonEvents){
  return {
    [ROADSIDE_SHED]:roadsideShedRoom(walk(FAR_SOUTH_HIGHWAY),highwayEvents(ROADSIDE_SHED,'roadside_shed',horizonEvents)),
    [SOUTH_OF_TOWER]:{
      name:'South of Tower',cn:'塔南',
      desc:()=>'A paved road bears north towards the tower, and south into the desert.\n\n一条铺面公路向北通往高塔，向南延伸进荒漠。',
      exits:()=>({n:walk('base_of_tower'),ne:walk('east_of_tower'),e:walk(crater),se:enterEastFlat,s:walk(SOUTH_HIGHWAY),sw:westernHighwayDesertEntrance,w:walk('sw_of_tower'),nw:walk('west_of_tower')}),
      events:highwayEvents(SOUTH_OF_TOWER,'tower_south',horizonEvents),
    },
    [SOUTH_HIGHWAY]:{
      name:'Paved Road',cn:'塔南公路',
      desc:()=>'A paved road, straight and level, bears in a north/south line across the desert.\n\n笔直平坦的铺面公路从北向南穿过荒漠。',
      exits:()=>({n:walk(SOUTH_OF_TOWER),ne:enterEastFlat,e:enterEastFlat,se:enterEastFlat,s:walk(FAR_SOUTH_HIGHWAY),sw:westernHighwayDesertEntrance,w:westernHighwayDesertEntrance,nw:westernHighwayDesertEntrance}),
      events:highwayEvents(SOUTH_HIGHWAY,'tower_south_highway',horizonEvents),
    },
    [FAR_SOUTH_HIGHWAY]:{
      name:'Paved Road',cn:'南部公路岔口',
      desc:()=>'A paved road bears north and south across the desert. Another road bends northwest, and a dirt trail wanders off to the southeast.\n\n一条铺面公路自北向南穿过荒漠。另一条路弯向西北，还有一条土路蜿蜒着通向东南。',
      exits:()=>({n:walk(SOUTH_HIGHWAY),ne:enterEastFlat,e:enterSouthernDirtRoad(FAR_SOUTH_HIGHWAY),se:enterSouthernDirtRoad(FAR_SOUTH_HIGHWAY),nw:walk(CROSSROADS_HIGHWAY),s:walk(ROADSIDE_SHED),w:junctionDesertEntrance,sw:junctionDesertEntrance}),
      events:highwayEvents(FAR_SOUTH_HIGHWAY,'tower_far_south_highway',horizonEvents),
    },
    [CROSSROADS_HIGHWAY]:{
      name:'Paved Road',cn:'路口东南公路',
      desc:()=>'A paved road leads southeast and northwest across the desert.\n\n一条铺面公路从东南向西北穿过荒漠。',
      exits:()=>({n:westernHighwayDesertEntrance,ne:westernHighwayDesertEntrance,e:westernHighwayDesertEntrance,nw:walk('tower_desert_crossroads'),se:walk(FAR_SOUTH_HIGHWAY),
        s:junctionDesertEntrance,sw:junctionDesertEntrance,w:junctionDesertEntrance}),
      events:[...horizonEvents(CROSSROADS_HIGHWAY),
        {id:'crossroads_highway_pavement',match:{verb:['examine'],noun:generalRoad},
          text:'The paved road leads southeast and northwest, into the desert.\n\n铺面公路向东南和西北延伸，两头都通向荒漠。'},
        {id:'crossroads_highway_look_road',match:{verb:['southern_look_direction'],noun:['se','nw']},
          text:'You see the paved road that way.\n\n往那边能看到铺面公路。'},
        {id:'crossroads_highway_look_desert',match:{verb:['southern_look_direction']},text:seeDesert},
        {id:'crossroads_highway_horizon',match:{verb:['examine'],noun:['horizon','地平线']},
          text:"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"},
        {id:'crossroads_highway_ground',match:{verb:['examine'],noun:['trail','desert','土路','沙漠','荒地']},
          act(s,e){e.describeRoom();},text:''}],
    },
  };
}
