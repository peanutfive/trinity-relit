import {JUNCTION_WESTERN_DESERT,junctionDesertEntrance} from './junction-western-desert-story.js';
import {parseMountainOptics,missingMountainOptics,mountainOpticsEvents,WEST_FOCUS} from './mountain-optics.js';
import {RANCH_FOOTHILLS,SOUTHERN_FOOTHILLS} from './southern-foothills-story.js';
import {SOUTHERN_DIRT_ROAD} from './southern-dirt-road-story.js';
import {SOUTH_HIGHWAY,FAR_SOUTH_HIGHWAY,CROSSROADS_HIGHWAY} from './south-tower-story.js';
import {EASTERN_HIGHWAY_DESERT} from './highway-desert-story.js';
import {WESTERN_HIGHWAY_DESERT,westernHighwayDesertEntrance} from './western-highway-desert-story.js';
import {ROADSIDE_SHED,parseShedAction,freeShedObservation} from './roadside-shed-story.js';
import {BLOCKHOUSE} from './blockhouse-story.js';

export const SOUTHERN_DESERT='tower_southern_desert';
export const CROSSROADS_SOUTHERN_DESERT='crossroads_southern_desert';
export const southernFlatBlocked=['se','s','sw','w','nw'];
export const DESERT_CROSSROADS='tower_desert_crossroads';
export const SOUTHWEST_ROAD='tower_southwest_road';
export const EASTERN_DESERT='tower_eastern_desert';
const northwestSand='tower_southwest_desert',west='west_of_tower',flank='sw_of_tower';
// These indices are stored in existing saves. Append new approaches at the end.
const approaches=[null,flank,DESERT_CROSSROADS,west,SOUTHWEST_ROAD,BLOCKHOUSE];
const originCounter='southern_desert_origin';
const leaveRoadText='You amble for several minutes.\n\n你缓步走了几分钟。';
const desertAmble='You amble along for several minutes.\n\n你缓步走了几分钟。';
export const southernDesertOrigin=s=>approaches[s.counters?.[originCounter]]??null;

const bil=(en,cn)=>en+'\n\n'+cn;
const trackless=[
  bil("There's nothing but trackless desert in that direction.",'那个方向只有无路可循的荒漠。'),
  bil('Nothing but trackless desert lies that way.','那边尽是没有路径的荒地。'),
  bil('Little else but desert lies in that direction.','那个方向除了沙漠，几乎什么也没有。'),
];
export const tracklessDesertRefusal=s=>trackless[(s.counters?.southwest_desert_refusals||0)%trackless.length];

export function enterSouthernDesert(from){
  // A walk from barren ground clears the original's remembered approach.
  const origin=Math.max(0,approaches.indexOf(from));
  const fromFlat=from===CROSSROADS_SOUTHERN_DESERT||from===northwestSand;
  return {
    to:SOUTHERN_DESERT,walkTurns:fromFlat?30:20,
    canRun:origin>0||fromFlat,
    text:fromFlat||from===west?desertAmble:leaveRoadText,
    act(s){s.setCnt(originCounter,origin);},
  };
}
function southernExits(s){
  // A recorded zero means the last leg crossed open sand. Older saves may
  // instead lack this counter, in which case keep their original routes.
  const saved=s.counters?.[originCounter];
  const known=Number.isInteger(saved)&&saved>=0&&saved<approaches.length;
  const origin=southernDesertOrigin(s);
  const longRoad={walkTurns:30,canRun:known,text:desertAmble};
  const returnToRoad=origin===DESERT_CROSSROADS||origin===SOUTHWEST_ROAD;
  const exits={
    n:{...longRoad,to:northwestSand,act(s){s.setCnt('southwest_desert_origin',0);}},
    ne:{...longRoad,to:west},
    // The short trail takes a single turn even while running. From the
    // southwest road, the same heading retraces a much longer walk.
    se:origin===SOUTHWEST_ROAD||origin===BLOCKHOUSE ? {...longRoad,to:origin}
      : {to:DESERT_CROSSROADS,walkTurns:1,canRun:known},
    e:returnToRoad||origin===flank ? {...longRoad,to:origin}
      : {...longRoad,to:SOUTHWEST_ROAD,possibleTargets:[SOUTHWEST_ROAD,flank]},
  };
  if(returnToRoad||origin===BLOCKHOUSE)exits.s={...longRoad,to:origin};
  else if(known)exits.s={...longRoad,to:CROSSROADS_SOUTHERN_DESERT,
    possibleTargets:[CROSSROADS_SOUTHERN_DESERT,DESERT_CROSSROADS]};
  for(const dir of ['sw','w','nw'])exits[dir]={to:SOUTHERN_DESERT,when:()=>false,fail:tracklessDesertRefusal};
  return exits;
}

const roadNames={
  dirt:['dirt road','dirt trail','trail','土路','土道','土径','小径'],
  southeast:['southeast road','东南公路','东南道路','东南方的公路'],
  southwest:['southwest road','西南公路','西南道路','西南方的公路'],
  paved:['paved road','铺面公路','铺面路'],
  general:['road','路','道路','公路'],
};
const observation=(id,noun,text)=>({id,match:{verb:['examine'],noun},text});
const sandView=bil('Gray, empty desert stretches away on either side of a road that leads southeast.','一条土路通向东南，路的两旁都是灰蒙蒙的空旷荒漠。');
const crossingView=bil('A paved road bears off in a straight northeast/southwest line. Another road bends southeast, and a dirt trail peters off to the northwest.','一条铺面公路笔直地贯穿东北和西南。另一条路弯向东南，还有一条土路往西北延伸，渐渐消失在荒地里。');
const highwayView=bil('The tower is a faint outline on the northeast horizon. The paved road leading from it continues southwest, into the desert.','东北方的地平线上，高塔只剩一道模糊的轮廓。从塔边延伸过来的公路继续向西南伸入荒漠。');
const southwestRoadView=bil('The road leads northeast towards the tower, and southwest into the desert.','公路向东北通往高塔，向西南伸入沙漠。');
const instrumentLinesView=bil("You don't see anything unusual about the instrument lines.",'这些线缆看上去没什么特别。');
const seeTower=bil('You see the tower that way.','朝那个方向能望见高塔。');
const tower=bil('The tower is a gray finger on the horizon.','高塔像一根灰色的手指，竖在地平线上。');
const mountains=bil('The mountains loom on the eastern horizon.','群山的轮廓隐现在东方的地平线上。');
const horizon=bil("Little can be seen from where you're standing.",'从你站的地方望去，看不清多少东西。');
const dirtSoutheast=bil('The dirt road leads southeast.','土路通往东南。');
const dirtNorthwest=bil('The dirt road leads northwest.','土路通往西北。');
const seeSand=bil('You see the desert that way.','往那边看去，是一片荒漠。');
const seeDirt=bil('You see the dirt road that way.','你看见土路伸向那边。');
const seeSoutheast=bil('You see the southeast road that way.','往那边能看到向东南弯去的路。');
const seeSouthwest=bil('You see the southwest road that way.','往那边能看到那条东北至西南的公路。');
const lines=['lines','instrument lines','poles','线缆','矮杆','杆子'];

function landscape(room,description,views){
  return [
    observation(room+'_tower',['tower','distant tower','塔','高塔','远塔'],tower),
    observation(room+'_mountains',['mountains','mountain','群山','山脉','远山'],mountains),
    observation(room+'_horizon',['horizon','地平线'],horizon),
    observation(room+'_desert',['desert','沙漠','荒漠'],description),
    ...Object.entries(views).map(([dir,text])=>({
      id:room+'_look_'+dir,match:{verb:['southern_look_direction'],noun:[dir]},text,
    })),
    {id:room+'_look_desert',match:{verb:['southern_look_direction']},text:seeSand},
  ];
}
const directions={
  n:'n',north:'n',北:'n',ne:'ne',northeast:'ne',东北:'ne',e:'e',east:'e',东:'e',se:'se',southeast:'se',东南:'se',
  s:'s',south:'s',南:'s',sw:'sw',southwest:'sw',西南:'sw',w:'w',west:'w',西:'w',nw:'nw',northwest:'nw',西北:'nw',
};
const local=s=>[SOUTHERN_DESERT,DESERT_CROSSROADS,SOUTHWEST_ROAD].includes(s.room);
const towerRoads=[SOUTH_HIGHWAY,FAR_SOUTH_HIGHWAY,CROSSROADS_HIGHWAY];
const highwayFlats=[WESTERN_HIGHWAY_DESERT,EASTERN_HIGHWAY_DESERT,JUNCTION_WESTERN_DESERT,CROSSROADS_SOUTHERN_DESERT];
const towerOutlooks=[EASTERN_DESERT,'north_of_tower','ne_of_tower','east_of_tower','south_of_tower',
  ROADSIDE_SHED,SOUTHERN_DIRT_ROAD,...highwayFlats,...towerRoads];
const quietGround=[...highwayFlats,SOUTHERN_DIRT_ROAD,SOUTHERN_FOOTHILLS,RANCH_FOOTHILLS];
const namedRoad=Object.values(roadNames).flat();

export function parseSouthDesert(s,raw){
  if(s.room==='base_of_tower'||s.room==='tower_landing'||(WEST_FOCUS[s.room]&&!local(s)))return parseMountainOptics(s,raw.trim().toLowerCase());
  if(!local(s)&&s.room!=='tower_eastern_foothills'&&s.room!==SOUTHERN_FOOTHILLS&&s.room!==RANCH_FOOTHILLS&&!towerOutlooks.includes(s.room))return null;
  const text=raw.trim().toLowerCase();
  const lens=parseMountainOptics(s,text,s.room===DESERT_CROSSROADS?roadNames:null);
  if(lens)return lens;
  if(quietGround.includes(s.room)&&['listen','听听','倾听','听听四周'].includes(text)){
    return {type:'simple',verb:'highway_desert_listen',noun:'surroundings'};
  }
  const shedAction=parseShedAction(s,text);
  if(shedAction)return shedAction;
  const look=/^look(?: towards| to the)? (.+)$/.exec(text)||/^(?:向|往|朝)(.+?)看$/.exec(text);
  if(look&&Object.hasOwn(directions,look[1]))return {type:'simple',verb:'southern_look_direction',noun:directions[look[1]]};
  // Allow the player to name one of the roads in the crossroads clarification.
  if(s.room===DESERT_CROSSROADS&&namedRoad.includes(text))return {type:'simple',verb:'examine',noun:text};
  return null;
}
const whichRoad=bil('Which road do you mean, the southeast road, the southwest road, or the dirt road?','你指的是弯向东南的公路、贯穿西南的公路，还是土路？');
const whichPaved=bil('Which paved road do you mean, the southeast road or the southwest road?','你指的是弯向东南的公路，还是贯穿西南的公路？');
const notHere=(noun,cn)=>bil("You can't see any "+noun+' here.','这里看不到'+cn+'。');
export function freeSouthDesertObservation(s,cmd){
  if(s.room===ROADSIDE_SHED&&cmd?.verb==='shed_missing')return freeShedObservation(cmd);
  if(cmd?.verb==='mountain_focus')return missingMountainOptics(s,cmd);
  if(s.room===ROADSIDE_SHED&&cmd?.verb==='roadside_listen'&&cmd.noun==='voices'){
    return "You can't hear that here.\n\n你在这里听不清那声音。";
  }
  if((s.room===SOUTHERN_FOOTHILLS||s.room===RANCH_FOOTHILLS)&&cmd?.verb==='examine'){
    if(s.room===RANCH_FOOTHILLS&&['ranch house','牧场房屋'].includes(cmd.noun))return notHere('ranch house','牧场房屋');
    if(['rocks','岩石'].includes(cmd.noun))return notHere('rocks','岩石');
    if(['dirt road','土路'].includes(cmd.noun))return notHere('dirt road','土路');
    if(['steep slopes','陡坡'].includes(cmd.noun))return notHere('steep slopes','陡坡');
  }
  if(towerOutlooks.includes(s.room)&&cmd?.verb==='examine'){
    const highwayFlat=highwayFlats.includes(s.room);
    const dirt=s.room===SOUTHERN_DIRT_ROAD;
    if((towerRoads.includes(s.room)||highwayFlat)&&roadNames.southeast.includes(cmd.noun))return notHere('southeast road','东南公路');
    if(highwayFlat||dirt){
      if(roadNames.paved.includes(cmd.noun))return notHere('paved road','铺面公路');
      if(['sand','沙子'].includes(cmd.noun))return notHere('sand','沙子');
      if(['canyon','峡谷'].includes(cmd.noun))return notHere('canyon','峡谷');
    }
    if(s.room===SOUTH_HIGHWAY||s.room===CROSSROADS_HIGHWAY||highwayFlat){
      if(['northwest road','西北公路'].includes(cmd.noun))return notHere('northwest road','西北公路');
      if(['dirt road','土道'].includes(cmd.noun))return notHere('dirt road','土路');
      if(['dirt trail','土径'].includes(cmd.noun))return notHere('dirt trail','土径');
    }
    if(s.room===CROSSROADS_HIGHWAY||highwayFlat||dirt){
      if(['lines','线缆'].includes(cmd.noun))return notHere('lines','线缆');
      if(cmd.noun==='instrument lines')return notHere('instrument lines','线缆');
      if(['poles','矮杆'].includes(cmd.noun))return notHere('poles','线杆');
      if(['south road','南方公路'].includes(cmd.noun))return notHere('south road','南面的公路');
    }
    if((towerRoads.includes(s.room)||s.room===ROADSIDE_SHED||highwayFlat||dirt||s.room==='east_of_tower'||s.room==='south_of_tower')&&['crater','浅坑'].includes(cmd.noun))return notHere('crater','浅坑');
    if(['foothills','山麓','山脚'].includes(cmd.noun))return notHere('foothills','山麓');
    if(s.room!==EASTERN_DESERT&&['hills','丘陵'].includes(cmd.noun))return notHere('hills','丘陵');
  }
  if(!local(s)||cmd?.verb!=='examine')return null;
  const noun=cmd.noun;
  if(s.room===DESERT_CROSSROADS){
    if(roadNames.general.includes(noun))return whichRoad;
    if(roadNames.paved.includes(noun))return whichPaved;
  }else if(s.room===SOUTHERN_DESERT){
    if(roadNames.paved.includes(noun))return notHere('paved road','铺面公路');
    if(roadNames.southeast.includes(noun))return notHere('southeast road','东南公路');
    if(roadNames.southwest.includes(noun))return notHere('southwest road','西南公路');
    if(lines.includes(noun)){
      const poles=['poles','矮杆','杆子'].includes(noun);
      return poles?notHere('poles','线杆'):notHere('lines','线缆');
    }
  }
  if(s.room===SOUTHWEST_ROAD){
    if(roadNames.southeast.includes(noun))return notHere('southeast road','东南公路');
    if(roadNames.dirt.includes(noun)&&noun!=='trail'){
      return noun==='dirt trail'||noun==='小径'?notHere('dirt trail','土径'):notHere('dirt road','土路');
    }
  }
  if(noun==='northeast road'||noun==='东北公路')return notHere('northeast road','东北公路');
  if(noun==='northwest road'||noun==='西北公路')return notHere('northwest road','西北公路');
  if(noun==='sand'||noun==='沙子')return notHere('sand','沙子');
  return null;
}

export const SOUTH_DESERT_ROOMS={
  [SOUTHERN_DESERT]:{
    name:'Desert',cn:'南面荒地',desc:()=>sandView,exits:southernExits,
    events:[...mountainOpticsEvents(SOUTHERN_DESERT),...landscape(SOUTHERN_DESERT,sandView,{se:seeDirt}),
      observation('southern_desert_dirt_road',[...roadNames.general,...roadNames.dirt],dirtSoutheast)],
  },
  [SOUTHWEST_ROAD]:{
    name:'Paved Road',cn:'西南公路',desc:()=>highwayView,
    exits(){
      const leavePavement=enterSouthernDesert(SOUTHWEST_ROAD);
      return {n:leavePavement,ne:{to:flank,walkTurns:20},e:westernHighwayDesertEntrance,se:westernHighwayDesertEntrance,s:westernHighwayDesertEntrance,sw:{to:DESERT_CROSSROADS,walkTurns:20},w:leavePavement,nw:leavePavement};
    },
    events:[...mountainOpticsEvents(SOUTHWEST_ROAD),...landscape(SOUTHWEST_ROAD,highwayView,{ne:seeTower,sw:seeSouthwest}),
      observation('southwest_highway_pavement',[...roadNames.general,...roadNames.paved,...roadNames.southwest],southwestRoadView),
      observation('southwest_highway_lines',lines,instrumentLinesView),
      observation('southwest_highway_trail',['trail'],highwayView)],
  },
  [DESERT_CROSSROADS]:{
    name:'Crossroads',cn:'十字路口',desc:()=>crossingView,
    exits(){
      const leaveRoad=enterSouthernDesert(DESERT_CROSSROADS);
      return {n:leaveRoad,ne:{to:SOUTHWEST_ROAD,walkTurns:20},e:westernHighwayDesertEntrance,se:{to:CROSSROADS_HIGHWAY,walkTurns:20},s:junctionDesertEntrance,
        sw:{to:BLOCKHOUSE,walkTurns:20,canRun:true,text:leaveRoadText},w:leaveRoad,nw:leaveRoad};
    },
    events:[...mountainOpticsEvents(DESERT_CROSSROADS),...landscape(DESERT_CROSSROADS,crossingView,{se:seeSoutheast,ne:seeSouthwest,sw:seeSouthwest}),
      observation('crossroads_dirt_road',roadNames.dirt,dirtNorthwest),
      observation('crossroads_southeast_road',roadNames.southeast,bil('The road bends southeast, into the desert.','这条公路向东南弯去，伸入沙漠。')),
      observation('crossroads_southwest_road',roadNames.southwest,southwestRoadView),
      observation('crossroads_instrument_lines',lines,instrumentLinesView)],
  },
};
