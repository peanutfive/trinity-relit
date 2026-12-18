import {mountainOpticsEvents} from './mountain-optics.js';
import {JUNCTION_WESTERN_DESERT,junctionDesertRoom,junctionDesertFromSouthernFlat,uncertainSoutheast,junctionDesertEntrance} from './junction-western-desert-story.js';
import {BLOCKHOUSE,blockhouseRoom} from './blockhouse-story.js';
import {frameEvents} from './west-frame.js';
import {RANCH_FOOTHILLS,ranchFoothillRoom,southboundRidge,SOUTHERN_FOOTHILLS,southernFoothillRoom,handleSouthernFoothills} from './southern-foothills-story.js';
import {SOUTHERN_DIRT_ROAD,enterSouthernDirtRoad,southernDirtRoadRoom,tracklessSouthDirections} from './southern-dirt-road-story.js';
import {CROSSROADS_SOUTHERN_DESERT,southernFlatBlocked,SOUTHERN_DESERT,DESERT_CROSSROADS,SOUTHWEST_ROAD,EASTERN_DESERT,SOUTH_DESERT_ROOMS,enterSouthernDesert,tracklessDesertRefusal} from './south-desert-story.js';
import {easternFoothillRooms,enterFoothills,handleFoothillSlope,towerWalkText,EASTERN_FOOTHILLS} from './eastern-foothills-story.js';
import {easternTowerRooms} from './northeast-tower-story.js';
import {SOUTH_OF_TOWER,SOUTH_HIGHWAY,FAR_SOUTH_HIGHWAY,CROSSROADS_HIGHWAY,southTowerRooms} from './south-tower-story.js';
import {EASTERN_HIGHWAY_DESERT,easternHighwayDesertRoom,easternHighwayDesertEntrance,highwayDesertEvents} from './highway-desert-story.js';
import {WESTERN_HIGHWAY_DESERT,westernHighwayDesertEntrance,westernHighwayDesertRoom} from './western-highway-desert-story.js';
import {ROADSIDE_SHED} from './roadside-shed-story.js';
import {outerJeepDoorOpen,parkedDoorEvents,parkedJeepEntrance,parkedJeepRoom} from './parked-jeep-story.js';
export {outerJeepDoorOpen};
export {EASTERN_DESERT};

const towerView='The tower is a gray finger on the horizon.\n\n高塔像一根灰色的手指，竖在地平线上。';
const mountainView='The mountains loom on the eastern horizon.\n\n群山的轮廓隐现在东方的地平线上。';
const westernTrail='The dirt trail bends north and south around the tower.\n\n土路向南北两头弯去，绕着高塔延伸。';
const northwesternTrail='The dirt trail bends south around the tower.\n\n土路向南弯去，绕着高塔延伸。';
const pavedRoad='The road leads southeast towards the tower, and northwest into the desert.\n\n这条公路向东南通往高塔，向西北伸入沙漠。';
const linesView="You don't see anything unusual about the instrument lines.\n\n这些线缆看上去没什么特别。";
const roadLines=['lines','instrument lines','poles','线缆','矮杆','杆子'];
const roadNouns=['road','paved road','路','公路'];
const outerRoad='tower_outer_road';
const warned='tower_outer_shelters_recognized';
const warning='Perhaps you should take a moment to examine the shelters.\n\n也许你该先花点时间，看看远处那几座房舍。';
const shelters='The area around the shelters is brightly illuminated by light spilling from the searchlights. Anyone looking this way will probably see you if you get much closer.\n\n探照灯的光把房舍四周照得透亮。你要是再往前走，朝这边看的人多半会发现你。';
function jeepView(s){
  const open=outerJeepDoorOpen(s);
  return "The body of the jeep is caked with mud; it's obviously been used a lot lately. The door facing you is "+
    (open?'still open.':'closed.')+'\n\n吉普车上结着一层厚泥，看得出最近用得很勤。朝向你的那扇车门'+(open?'还开着。':'关着。');
}
export const SOUTHWEST_DESERT='tower_southwest_desert';
const road='tower_nw_road',northwest='nw_of_tower',west='west_of_tower',flank='sw_of_tower';
const northTower='north_of_tower',northeastTower='ne_of_tower';
// Saved indices identify the last non-desert ground. Append any new origins at the end.
const approaches=[null,road,outerRoad,northwest,west,flank];
const originCounter='southwest_desert_origin';
function originIndex(s,key,origins){
  const value=s.counters?.[key];
  return Number.isInteger(value)&&value>=0&&value<origins.length?value:undefined;
}
export const southwestDesertOrigin=s=>approaches[originIndex(s,originCounter,approaches)]??null;
const sandWalk='You amble for several minutes.\n\n你在荒漠中走了几分钟。';
const enterSand={to:SOUTHWEST_DESERT,canRun:true,text:sandWalk,act(s){s.setCnt(originCounter,approaches.indexOf(s.room));}};
export const NORTHERN_DESERT='tower_northern_desert';
const northFromRoad='northern_desert_from_road';
const enterNorthernFlat={to:NORTHERN_DESERT,walkTurns:20,act(s){s.setCnt(northFromRoad,1);}};
const returnToWestSand={to:SOUTHWEST_DESERT,walkTurns:30,act(s){s.setCnt(originCounter,0);}};
const northRefusals=['n','ne','nw','w','sw'];
const northernLand='Bleak, featureless desert stretches away in every direction.\n\n举目四望，只有一片荒凉的沙地，找不到一处显眼的地标。';
const easternLand="You're surrounded by a vast desert landscape, utterly barren and featureless.\n\n四周是一望无际的荒漠，没有一处可以辨认的地标。";
const trudge='You trudge for several minutes.\n\n你在沙地里跋涉了几分钟。';
const easternRefusals=['n','ne','nw'];
const easternOrigins=[null,outerRoad,road,northwest,northTower,northeastTower];
const easternOriginCounter='eastern_desert_origin';
export const easternDesertOrigin=s=>easternOrigins[originIndex(s,easternOriginCounter,easternOrigins)]??null;
function enterEasternDesert(from){
  const origin=Math.max(0,easternOrigins.indexOf(from));
  const text=[northTower,northeastTower].includes(from)?towerWalkText:from===EASTERN_FOOTHILLS?sandWalk:trudge;
  return {to:EASTERN_DESERT,walkTurns:origin?20:30,text,
    act(s){s.setCnt(easternOriginCounter,origin);}};
}
function clearNorthRoadOnArrival(s,_engine,destination){
  if(destination===NORTHERN_DESERT)s.setCnt(northFromRoad,0);
}
function easternExits(s){
  const from=easternDesertOrigin(s);
  const exits={
    e:enterFoothills(EASTERN_DESERT),
    se:{...sandRoute([northTower,northeastTower].includes(from)?[from]:[northTower,northeastTower]),walkTurns:30},
    s:{...sandRoute([northwest,road,northTower].includes(from)?[from]:[northTower,northwest]),walkTurns:30},
    sw:{...sandRoute([outerRoad,road,northwest].includes(from)?[from]:[road,northwest]),walkTurns:30},
    w:from===outerRoad||from===road?{...sandRoute([from]),walkTurns:30}
      :{...sandRoute([outerRoad,NORTHERN_DESERT]),walkTurns:30,act:clearNorthRoadOnArrival},
  };
  // Zero records a crossing from another stretch of sand. A missing field
  // in an older save must not be mistaken for this known approach.
  if(originIndex(s,easternOriginCounter,easternOrigins)!==undefined){
    for(const route of Object.values(exits))if(route.possibleTargets)route.canRun=true;
  }
  for(const dir of easternRefusals)exits[dir]={to:EASTERN_DESERT,when:()=>false,canRun:true,fail:tracklessDesertRefusal};
  return exits;
}
function northernExits(s){
  const cameFromRoad=s.cnt(northFromRoad)===1;
  const roadReturn={to:outerRoad,walkTurns:30};
  const exits={s:cameFromRoad?roadReturn:returnToWestSand,se:returnToWestSand};
  exits.e=cameFromRoad?roadReturn:enterEasternDesert(NORTHERN_DESERT);
  for(const dir of northRefusals)exits[dir]={to:NORTHERN_DESERT,when:()=>false,canRun:true,fail:tracklessDesertRefusal};
  return exits;
}
const sandLand="Nothing breaks the monotony of the barren desert around you.\n\n四下里尽是荒漠，一眼望去，处处都是同样的景象。";
const refusedCounter='southwest_desert_refusals';
const westward=new Set(['sw','w','nw']);

function sandRoute(candidates){
  return candidates.length===1?{to:candidates[0],text:sandWalk}
    :{to:candidates[0],possibleTargets:candidates,text:sandWalk};
}
function sandExits(s){
  const from=southwestDesertOrigin(s);
  const north=[road,outerRoad].includes(from);
  const northeast=[road,outerRoad,northwest].includes(from)?[from]:[road,northwest];
  const east=[road,northwest,west].includes(from)?[from]:[northwest,road];
  const southeast=[west,flank].includes(from)?[from]:[west,flank];
  const exits={s:enterSouthernDesert(SOUTHWEST_DESERT)};
  exits.n=north?sandRoute([from]):{
    ...sandRoute([outerRoad,NORTHERN_DESERT]),walkTurns:30,
    act:clearNorthRoadOnArrival,
  };
  // Crossing from another stretch of desert explicitly records zero. Older
  // saves with no approach still expose their walking routes.
  const canRun=originIndex(s,originCounter,approaches)!==undefined;
  exits.n.canRun=canRun;
  for(const [heading,targets] of [['ne',northeast],['e',east],['se',southeast]]){
    exits[heading]={...sandRoute(targets),canRun};
  }
  for(const dir of westward)exits[dir]={to:SOUTHWEST_DESERT,when:()=>false,fail:tracklessDesertRefusal};
  return exits;
}

export const OUTER_ROAD_ENDING='tower_outer_road_terminal_river';
import {haltEn,haltCn,detentionEn,detentionCn} from './desert-detention.js';
export {haltEn,haltCn,detentionEn,detentionCn,lieutenantEn,lieutenantCn} from './desert-detention.js';
export const outerRoadEndingIntro=
  'You march confidently towards the shelters. ' +
  'Excited shouts ring out as you approach the nearest shelter. One of the giant lights sweeps across the ground until its beam aims directly into your eyes. ' +
  haltEn + detentionEn+'\n\n'+
  '你径直朝那几座房舍走去。快到最近的一座时，四下响起急促的呼喊。一道强光扫过地面，直射你的双眼。\n'+
  haltCn + detentionCn;

const openGround=new Set([
  SOUTHWEST_DESERT,SOUTHERN_DESERT,DESERT_CROSSROADS,SOUTHWEST_ROAD,NORTHERN_DESERT,
  EASTERN_DESERT,EASTERN_FOOTHILLS,northTower,northeastTower,'east_of_tower',
  CROSSROADS_SOUTHERN_DESERT,JUNCTION_WESTERN_DESERT,SOUTH_OF_TOWER,SOUTH_HIGHWAY,FAR_SOUTH_HIGHWAY,CROSSROADS_HIGHWAY,ROADSIDE_SHED,WESTERN_HIGHWAY_DESERT,EASTERN_HIGHWAY_DESERT,SOUTHERN_DIRT_ROAD,SOUTHERN_FOOTHILLS,RANCH_FOOTHILLS,
]);
// Both reading the distant scene and receiving the free warning acknowledge it.
export function handleTowerOuterApproach(s,e,cmd){
  if(cmd?.type!=='direction')return false;
  if(handleSouthernFoothills(s,e,cmd)||handleFoothillSlope(s,e,cmd))return true;
  if(openGround.has(s.room)){
    const trackless=s.room===CROSSROADS_SOUTHERN_DESERT ? southernFlatBlocked.includes(cmd.dir)
      : s.room===JUNCTION_WESTERN_DESERT ? ['s','sw'].includes(cmd.dir)
        || (cmd.dir==='se' && uncertainSoutheast(s) && Math.random()<.5)
      : s.room===SOUTHERN_DIRT_ROAD ? tracklessSouthDirections.includes(cmd.dir)
      : s.room===NORTHERN_DESERT ? northRefusals.includes(cmd.dir)
      : s.room===EASTERN_DESERT ? easternRefusals.includes(cmd.dir)
      : (s.room===SOUTHWEST_DESERT||s.room===SOUTHERN_DESERT) && westward.has(cmd.dir);
    if(trackless){
      e.print(tracklessDesertRefusal(s));
      s.setCnt(refusedCounter,((s.cnt(refusedCounter)||0)+1)%3);
      e._autosave();return true;
    }
    if(['in','u','d','out'].includes(cmd.dir)){
      e.print(cmd.dir==='out'?"You're already outside.\n\n你已经在外面了。":"You can't go that way.\n\n你不能往那个方向走。");
      return true;
    }
  }
  if(s.room!==outerRoad||cmd.dir!=='nw')return false;
  if(!s.hasFlag(warned)){
    s.setFlag(warned);
    e.print(warning);
    e._autosave();
  }else{
    s.setFlag(OUTER_ROAD_ENDING);
    s.dead=true;
    e.print(outerRoadEndingIntro);
  }
  return true;
}

const examine = (id,nouns,text)=>({id,match:{verb:['examine'],noun:nouns},text});
function horizonEvents(room){
  return [
    ...mountainOpticsEvents(room),
    examine(room+'_distant_tower',['tower','distant tower','高塔','塔','远塔'],towerView),
    examine(room+'_mountains',['mountains','mountain','群山','山脉','远山'],mountainView),
  ];
}
function landscapeEvents(room,trail){
  return [
    ...horizonEvents(room),
    examine(room+'_dirt_trail',['trail','dirt trail','土路','小径'],trail),
  ];
}

export const TOWER_WEST_ROOMS={
  [BLOCKHOUSE]:blockhouseRoom(junctionDesertEntrance,horizonEvents,enterSouthernDesert(BLOCKHOUSE),DESERT_CROSSROADS,CROSSROADS_SOUTHERN_DESERT),
  [CROSSROADS_SOUTHERN_DESERT]:{
    name:'Desert',cn:'十字路口南部荒地',
    desc:()=>'The desert is still and expectant in the gray light of dawn.\n\n灰蒙蒙的晨光里，荒漠一片寂静，仿佛在等待着什么。',
    exits(s){
      const blocked={to:CROSSROADS_SOUTHERN_DESERT,when:()=>false,canRun:true,fail:tracklessDesertRefusal};
      const back={to:BLOCKHOUSE,walkTurns:30,canRun:true,text:sandWalk};
      const routes=s?.counters?.southern_flat_from_blockhouse===1?{n:back,ne:back,e:back}:
        {n:enterSouthernDesert(CROSSROADS_SOUTHERN_DESERT),ne:junctionDesertFromSouthernFlat,e:junctionDesertFromSouthernFlat};
      return {...routes,...Object.fromEntries(southernFlatBlocked.map(dir=>[dir,blocked]))};
    },
    events:highwayDesertEvents(CROSSROADS_SOUTHERN_DESERT,null,horizonEvents),
  },
  [JUNCTION_WESTERN_DESERT]:junctionDesertRoom(horizonEvents,tracklessDesertRefusal),
  [RANCH_FOOTHILLS]:ranchFoothillRoom(horizonEvents,{...enterFoothills(RANCH_FOOTHILLS),
    text:'You walk along for several minutes.\n\n你沿路走了几分钟。'}),
  [SOUTHERN_FOOTHILLS]:southernFoothillRoom(easternHighwayDesertEntrance,enterSouthernDirtRoad(SOUTHERN_FOOTHILLS),horizonEvents),
  [SOUTHERN_DIRT_ROAD]:southernDirtRoadRoom({...easternHighwayDesertEntrance,walkTurns:30,text:towerWalkText},horizonEvents,tracklessDesertRefusal),
  [EASTERN_HIGHWAY_DESERT]:easternHighwayDesertRoom(horizonEvents),
  [WESTERN_HIGHWAY_DESERT]:westernHighwayDesertRoom(horizonEvents),
  ...SOUTH_DESERT_ROOMS,
  ...easternFoothillRooms(enterEasternDesert(EASTERN_FOOTHILLS),horizonEvents,southboundRidge),
  ...easternTowerRooms({enterEasternDesert,enterFoothills,horizonEvents}),
  ...southTowerRooms(horizonEvents),
  parked_jeep_interior:parkedJeepRoom,
  [northTower]:{
    name:'North of Tower',cn:'塔北',
    desc:()=>"The tower is visible not far to the south. It's the only landmark in this empty desert.\n\n向南望去，不远处便是那座高塔。这片空旷的荒漠里，只有它可以指引方向。",
    exits:()=>({n:enterEasternDesert(northTower),ne:enterFoothills(northTower),e:{to:northeastTower,walkTurns:20},
      se:{to:'east_of_tower',walkTurns:20},s:{to:'base_of_tower',walkTurns:20},sw:{to:west,walkTurns:20},w:{to:northwest,walkTurns:20},nw:enterEasternDesert(northTower)}),
    events:[...horizonEvents(northTower),
      examine('north_tower_horizon',['horizon','地平线'],"Little can be seen from where you're standing.\n\n从你站的地方望去，看不清多少东西。"),
      {id:'north_tower_look_south',match:{verb:['southern_look_direction'],noun:['s']},text:'You see the tower that way.\n\n朝那个方向能望见高塔。'},
      {id:'north_tower_look_desert',match:{verb:['southern_look_direction']},text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'},
      {id:'north_tower_ground',match:{verb:['examine'],noun:['desert','road','trail','荒地','沙漠','土路','公路']},act(s,e){e.describeRoom();},text:''}],
  },
  [EASTERN_DESERT]:{
    name:'Desert',cn:'东面荒地',desc:()=>easternLand,exits:easternExits,
    events:[...horizonEvents(EASTERN_DESERT),
      {id:'eastern_desert_terrain',match:{verb:['examine'],noun:['desert','road','trail','荒地','沙漠','土路','公路']},
        act(s,e){e.describeRoom();},text:''},
      {id:'eastern_desert_direction',match:{verb:['southern_look_direction']},
        text:'You see the desert that way.\n\n往那边看去，是一片荒漠。'}],
  },
  [NORTHERN_DESERT]:{
    name:'Desert',cn:'北面荒地',desc:()=>northernLand,exits:northernExits,
    events:[...horizonEvents(NORTHERN_DESERT),
      {id:'northern_desert_ground',match:{verb:['examine'],noun:['desert','road','trail','荒地','沙漠','地面','土路']},
        act(s,e){e.describeRoom();},text:''}],
  },
  [SOUTHWEST_DESERT]:{
    name:'Desert',cn:'西南荒漠',desc:()=>sandLand,exits:sandExits,
    events:[...horizonEvents(SOUTHWEST_DESERT),
      {id:'southwest_desert_terrain',match:{verb:['examine'],noun:['desert','road','trail','landscape','沙漠','荒漠','地面','土路','公路']},
        text:sandLand}],
  },
  [flank]:{
    name:'Southwest of Tower',cn:'塔西南',
    desc:()=>"A paved road leads northeast towards the tower, and southwest into the desert. There's also a dirt trail bearing north.\n\n铺面公路朝东北通往高塔，朝西南伸入沙漠。另有一条土路通向北面。",
    exits:()=>({n:west,ne:'base_of_tower',e:{to:SOUTH_OF_TOWER,walkTurns:20},se:westernHighwayDesertEntrance,s:westernHighwayDesertEntrance,sw:{to:SOUTHWEST_ROAD,walkTurns:20},nw:enterSand,w:enterSouthernDesert(flank)}),
    events:[...horizonEvents(flank),
      examine('tower_flank_lines',roadLines,linesView),
      examine('tower_flank_paved_road',roadNouns,'The road leads northeast towards the tower, and southwest into the desert.\n\n公路向东北通往高塔，向西南伸入沙漠。'),
      examine('tower_flank_dirt_trail',['trail','dirt trail','土路','小径'],'The dirt trail bends north around the tower.\n\n土路向北弯去，绕着高塔延伸。')],
  },
  west_of_tower:{
    name:'West of Tower',cn:'塔西',
    desc:()=> 'A tall framework of steel has been erected here, cousin to the larger tower visible not far to the east. A dirt trail curves north and south.\n\n这里竖着一座高高的钢架，东边不远处能望见一座与它相似、更高大的塔。一条土路向南北两头弯去。',
    exits:()=>({e:'base_of_tower',ne:{to:northTower,walkTurns:20},n:northwest,se:{to:SOUTH_OF_TOWER,walkTurns:20},s:flank,sw:enterSouthernDesert(west),w:enterSand,nw:enterSand}),
    events:[
      ...landscapeEvents('west_of_tower',westernTrail),...frameEvents,
      examine('west_of_tower_framework',['framework','frame','钢架','框架'],
        'The framework is a boxlike affair of steel girders, about fifty feet high. The enormous barrel hanging inside fills much of its open interior.\n\n钢梁搭成一个箱形框架，高约五十英尺。悬在里面的巨筒占去了钢架中大半的空间。'),
      examine('west_of_tower_barrel',['barrel','悬筒','巨筒','圆筒','金属筒'],
        "Why would anyone hang a giant barrel in the middle of nowhere like this? There don't seem to be any openings, windows or markings of any kind; as far as you can tell, the thing is utterly useless.\n\n谁会在这种荒无人烟的地方吊起一个巨筒？你看不出上面有什么开口、窗户或标记。就你所见，这东西一点用处也没有。"),
      {id:'west_of_tower_road',match:{verb:['examine'],noun:['road','paved road','路','公路']},
        act(s,e){e.describeRoom();},text:''},
    ],
  },
  nw_of_tower:{
    name:'Northwest of Tower',cn:'塔西北',
    desc:()=> 'Stubby poles draped with instrument lines follow a paved road northwest into the desert, while a dirt trail curves away to the south. The tower is a dim outline against the southeast mountains.\n\n矮杆上垂着线缆，沿着铺面公路向西北伸入沙漠，另一条土路则弯向南方。东南面的群山前，高塔只剩一道模糊的轮廓。',
    exits:()=>({n:enterEasternDesert(northwest),ne:enterEasternDesert(northwest),e:{to:northTower,walkTurns:20},s:west,se:'base_of_tower',nw:road,sw:enterSand,w:enterSand}),
    events:[
      ...landscapeEvents('nw_of_tower',northwesternTrail),
      examine('nw_of_tower_lines',roadLines,linesView),
      examine('nw_of_tower_paved_road',roadNouns,pavedRoad),
    ],
  },
  tower_nw_road:{
    name:'Paved Road',cn:'塔西北公路',
    desc:()=> 'A paved road leads northwest across the gray desert, and southeast towards the tower.\n\n一条铺面公路向西北穿过灰色的沙漠，向东南通往高塔。',
    exits:()=>({n:enterEasternDesert(road),ne:enterEasternDesert(road),e:enterEasternDesert(road),se:northwest,nw:outerRoad,s:enterSand,sw:enterSand,w:enterSand}),
    events:[
      ...horizonEvents('tower_nw_road'),
      examine('tower_nw_road_pavement',roadNouns,pavedRoad),
      examine('tower_nw_road_lines',roadLines,linesView),
      {id:'tower_nw_road_landscape',match:{verb:['examine'],noun:['desert','trail','沙漠','土路']},
        act(s,e){e.describeRoom();},text:''},
    ],
  },
  [outerRoad]:{
    name:'Paved Road',cn:'灯光公路',
    desc:()=> 'Your eyes follow the instrument lines northwest, where a cluster of shelters and searchlights is visible on the horizon. The paved road continues in that direction, and also leads southwest. An abandoned jeep is parked nearby.\n\n你顺着线缆朝西北望去，地平线上能看见几座房舍和探照灯。铺面公路继续伸向西北，也通往西南。附近停着一辆弃置的吉普车。',
    exits:()=>({n:enterNorthernFlat,ne:enterEasternDesert(outerRoad),e:enterEasternDesert(outerRoad),w:enterNorthernFlat,se:road,in:parkedJeepEntrance,s:enterSand,sw:enterSand,nw:{to:outerRoad,when:()=>false,fail:warning}}),
    events:[
      ...horizonEvents(outerRoad),
      examine('tower_outer_road_pavement',roadNouns,pavedRoad),
      examine('tower_outer_road_lines',roadLines,linesView),
      examine('tower_outer_road_jeep',['jeep','吉普','吉普车'],jeepView),
      ...parkedDoorEvents('tower_outer_jeep'),
      {id:'tower_outer_road_shelters',match:{verb:['examine'],noun:['shelters','shelter','searchlights','lights','房舍','远处房舍','探照灯','灯光']},
        act(s){s.setFlag(warned);},text:shelters},
    ],
  },
};
