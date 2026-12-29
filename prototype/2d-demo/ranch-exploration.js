import {nearestExitPoint,exitApproachPoint} from './world.js';
import {RANCH_FOOTHILLS as northRidge,ridgeApproach,southernApproach} from './southern-foothills-story.js';
import {returningToShed} from './southern-dirt-road-story.js';
import {southernDesertOrigin,CROSSROADS_SOUTHERN_DESERT as dawn,SOUTHERN_DESERT as southern,SOUTHWEST_ROAD as highway} from './south-desert-story.js';
import {southwestDesertOrigin,SOUTHWEST_DESERT as western,NORTHERN_DESERT as northern,
  easternDesertOrigin,EASTERN_DESERT as eastern} from './tower-west-story.js';
import {EASTERN_FOOTHILLS as ridge} from './eastern-foothills-story.js';
import {easternHighwayOrigin} from './highway-desert-story.js';
import {WESTERN_HIGHWAY_DESERT as westFlat,westernHighwayOrigin} from './western-highway-desert-story.js';
import {JUNCTION_WESTERN_DESERT as junctionFlat,junctionOrigin} from './junction-western-desert-story.js';
import {shedView} from './shed-clock.js';
import {watchTravelBudget,shepherdPresent,desertClockView} from './desert-clock.js';
import {ranchRoadTurns} from './ranch-road-time.js';
import {reservoirBottomLit} from './ranch-story.js';

// Only the established perimeter and bank trails have predictable destinations.
// In particular a direction towards the hills can have several different costs.
const perimeter=new Set(['shallow_crater','nw_ranch','ne_ranch','sw_ranch','se_ranch',
  'front_yard','north_reservoir','south_reservoir','under_windmill']);
const banks=new Set(['north_reservoir','south_reservoir','under_windmill','edge_reservoir']);

const dirt='southern_dirt_road',shed='tower_roadside_shed',fork='tower_far_south_highway';
const southRoad=['base_of_tower','south_of_tower','tower_south_highway',fork,shed];
const bend='tower_crossroads_highway',crossing='tower_desert_crossroads',wall='desert_blockhouse';
const flank='sw_of_tower';
// These are independent branches. The shed is not next to the bend.
const towerRoad=[crossing,highway,flank,'base_of_tower'];
const lightsRoad=['base_of_tower','nw_of_tower','tower_nw_road','tower_outer_road'];
const highways=[['shallow_crater','south_of_tower','tower_south_highway',fork,shed],
  [fork,bend,crossing,wall],towerRoad,lightsRoad,['south_of_tower',flank,'west_of_tower']];
const paved=(room,target)=>highways.some(path=>{
  const i=path.indexOf(room),j=path.indexOf(target);
  return i>=0 && j>=0 && Math.abs(i-j)===1;
});
const hills='southern_foothills',flat='highway_eastern_desert';
const reverseView=new Set(['north_of_tower','ne_of_tower']);
const towerSides=new Set(['base_of_tower','west_of_tower','nw_of_tower','east_of_tower',...reverseView]);
const eastTower='east_of_tower';
const towerTurn=(room,exit)=>exit.walkTurns===20 && (room===eastTower || exit.target===eastTower ||
  (towerSides.has(room) && towerSides.has(exit.target) && (reverseView.has(room) || reverseView.has(exit.target))));
// Older tower exits only name a destination. Read their cost from the same
// table as the walk itself. Exclude the ladder and the random desert forks.
const towerJunctions=new Set(['base_of_tower','west_of_tower','nw_of_tower',flank,'south_of_tower','shallow_crater']);
const towerLeg=(room,exit)=>towerJunctions.has(room) && towerJunctions.has(exit?.target) &&
  !exit.locked && !exit.interactionOnly && !exit.possibleTargets?.length &&
  (exit.walkTurns??ranchRoadTurns(room,exit.target))===20;
const flats=new Set([northern,eastern,ridge]);
const sand=new Set([dirt,flat,westFlat,junctionFlat,dawn,hills,southern,western,northRidge,...flats]);
const flatEntry=(room,exit)=>exit.walkTurns===20 && (flats.has(exit.target) || exit.target===flat || exit.target===westFlat || exit.target===hills ||
  (exit.target===junctionFlat && [fork,bend,crossing,wall].includes(room)) ||
  (room===wall && exit.target===dawn) ||
  (exit.target===northRidge && (towerSides.has(room) || room==='shallow_crater')));

// Guide only a straight uphill input between the two posts.
export function northBend({x,y}){
  if(y>137 || y<104 || x<=203 || x>256)return 0;
  return -Math.min(2.2,(x-203)/Math.max(1,y-110));
}

export function flatObstacle(room,exit){
  if(!exit?.locked)return '';
  if(room===northRidge || room===hills)return '陡坡';
  if(room===dirt || room===junctionFlat || room===dawn)return '路迹消失';
  if(!flats.has(room) && room!==western)return '';
  return room===ridge && ['ne','e','se'].includes(exit.dir)?'陡坡':'路迹消失';
}

// On this shoulder the outward and return journeys have different costs.
// Forecast only with a known return, even if other directions vary.
const westShoulder=(room,exit)=>exit.target===western && ranchRoadTurns(room,western)===20;
// A chapter boundary runs through this ordinary two-way trail.
const ranchPass=(room,exit)=>!exit.possibleTargets?.length && (
  room==='shallow_crater'&&exit.dir==='se'&&exit.target==='nw_ranch' ||
  room==='nw_ranch'&&exit.dir==='nw'&&exit.target==='shallow_crater');
const fromPavement=room=>room==='tower_nw_road' || room==='tower_outer_road';

// The same sand track may be a short way back to the junction or a
// seven-and-a-half-minute detour to the shed. Its current exit carries the cost.
export function sandTrail(room,exit){
  if(!exit?.dir || exit.locked || exit.interactionOnly || room===exit.target)return false;
  if(ranchPass(room,exit))return true;
  if(room===northRidge || room===flat || room===westFlat || room===junctionFlat || room===dawn || room===hills || towerTurn(room,exit) || room===western ||
    flats.has(room) || flatEntry(room,exit) || westShoulder(room,exit))return true;
  // At these forks the destination varies but the crossing is always 30 beats.
  if(exit.possibleTargets?.length)return room===southern && exit.walkTurns===30;
  if(room===southern)return exit.walkTurns===1 || exit.walkTurns===30;
  if(room===crossing || room===wall || room===highway || room===flank)return exit.target===southern;
  if(room===fork || room===shed)return exit.target===dirt;
  return sand.has(room) && (sand.has(exit.target) || exit.target===shed || exit.target===fork);
}

export function isRanchTrail(room,exit){
  // After recall the southwest road times out before any destination.
  // Its placeholder target is the wall itself. It is still a timed road.
  if(room===wall && exit?.dir==='sw' && !exit.locked && exit.walkTurns===20)return true;
  if(towerLeg(room,exit) || sandTrail(room,exit))return true;
  return !!exit && !exit.locked && !exit.interactionOnly && !exit.possibleTargets?.length &&
    room!==exit.target && ((perimeter.has(room) && perimeter.has(exit.target)) || paved(room,exit.target));
}

export function trailTime(s,exit,running){
  const arrival=s.counters?.desert_clock_arrival_turn;
  if(!isRanchTrail(s.room,exit) || !Number.isSafeInteger(arrival) || arrival<0 || s.itemLoc.watch!=='worn')return '';
  const budget=watchTravelBudget(s);
  const walk=exit.walkTurns ?? (paved(s.room,exit.target)?20:ranchRoadTurns(s.room,exit.target));
  if(walk===1 && sandTrail(s.room,exit))return budget===0?'来不及了':'15秒';
  if(walk!==20 && walk!==30)return '';
  if(budget!==null && budget<walk-(running?10:0))return running?'赶路也来不及':'步行来不及';
  if(walk===30)return running?'跑 5分':'步行 7分30秒';
  return running?'跑 2分30秒':'步行 5分';
}

// A running leg saves ten turns. A return from the flats takes 30 on
// foot, even after a 20-turn approach. Do not infer a return at a fork.
function sandTrip(s,exit){
  const ring=towerLeg(s.room,exit)||ranchPass(s.room,exit);
  const ridgeTrip=(s.room===eastern && exit.target===ridge) || (s.room===ridge && exit.target===eastern);
  if(exit.possibleTargets?.length || (!ring && !ridgeTrip && !flatEntry(s.room,exit) &&
    !(fromPavement(s.room) && westShoulder(s.room,exit))))return;
  const left=watchTravelBudget(s);
  if(left===null)return;
  const out=exit.walkTurns??ranchRoadTurns(s.room,exit.target),back=ring?20:30;
  if(left<out-10)return;
  if(left<out)return 'run-out';
  if(left<out+back-20)return 'one-way';
  if(left<out+back-10)return 'run-both';
  if(left<out+back)return 'run-once';
}

export function needsSprint(s,exit){
  return keyRunArrival(s,exit)!=='' || sandTrip(s,exit)==='run-both' ||
    (trailTime(s,exit,false)==='步行来不及' && trailTime(s,exit,true)!=='赶路也来不及');
}

// Keep distant terrain legible before the player commits to a long crossing.
export function sandForecast(s,exit,running,touch,canRun=true){
  const slow=trailTime(s,exit,false);
  const fast=canRun?trailTime(s,exit,true):slow;
  const fork=exit.mayRefuse?'可能无路':exit.possibleTargets?.length?'去向不定':'';
  const arrival=canRun && keyRunArrival(s,exit);
  if(arrival)return (touch?'长按跑':'跑')+'至 '+arrival;
  let text=slow;
  if((s.room===shed && exit.dir==='e' || s.room===wall && exit.dir==='nw') &&
    slow==='15秒' && noTimeBack(watchTravelBudget(s)))
    text+=' · 来不及折返';
  else if(fast==='赶路也来不及')text=fast;
  else if(fast!==slow){
    if(touch)text=(s.room===dawn && slow==='步行来不及'?'步行来不及 · ':'')+'长按'+fast;
    else if(running)text=fast;
    else if(slow==='步行来不及')text='只够赶路';
  }
  if(slow && canRun){
    switch(sandTrip(s,exit)){
      case 'run-out':return touch?'只能长按跑去 · 来不及折返':'只够跑去 · 来不及折返';
      case 'one-way':return touch?'长按跑 · 来不及折返':'来不及折返';
      case 'run-both':return touch?'来回都要长按跑':'来回都得赶路';
      case 'run-once':return touch?'长按赶路 · 往返至少跑一程':'往返至少跑一程';
    }
  }
  return [fork,text].filter(Boolean).join(' · ');
}

// One move around the building and twenty more to run back.
const noTimeBack=budget=>budget!==null && budget>0 && budget<21;

function onSouthRoad(room,exit){
  const here=southRoad.indexOf(room);
  if(here<0||!exit||exit.locked||exit.interactionOnly||exit.walkTurns!==20)return false;
  const there=southRoad.indexOf(exit.target);
  return there>=0&&Math.abs(there-here)===1;
}

// Keep the travel estimate while the same key moves from hand to bill.
function bringingKey(s){
  return ['inventory','pocket','roadrunner_beak'].includes(s.itemLoc.key_padlock);
}
function keyRunArrival(s,exit){
  if(exit?.dir!=='n' || !onSouthRoad(s.room,exit) ||
    !bringingKey(s))return '';
  const budget=watchTravelBudget(s),cost=exit.walkTurns-10;
  if(budget===null || budget<cost)return '';
  const {seconds}=desertClockView(s,s.turns+cost);
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(n=>String(n).padStart(2,'0')).join(':');
}

// Check the actual requested speed. A distant running tap is deliberate
// unless even the sprint would end the journey. Unworn watches stay silent.
export function shortOnRoadTime(s,exit,running){
  if(!onSouthRoad(s.room,exit))return false;
  const left=watchTravelBudget(s);
  return left!==null && left<exit.walkTurns-(running?10:0);
}

// Tapping bare sand is also how one approaches the horizon to look around.
// Walk up to an unmarked long crossing first. A second tap on its sign or
// edge commits the trip. Painted bends and the short detour stay direct.
export function sandApproach(room,exit,player,point=player,shownDir){
  // A distant tap towards the tower is ambiguous. Stop short of the
  // vanishing point before spending five minutes on a single road leg.
  const ring=towerLeg(room,exit);
  const skyline=ring || onSouthRoad(room,exit) || ranchPass(room,exit) || (room===wall && exit.walkTurns===20) || towerTurn(room,exit) || room===western || flatEntry(room,exit) || westShoulder(room,exit) || (exit.dir==='ne' && towerRoad.includes(room) && towerRoad.includes(exit.target)) ||
    (['nw','se'].includes(exit.dir) && lightsRoad.includes(room) && lightsRoad.includes(exit.target)) ||
    (room===flank && exit.dir==='n');
  if(exit.locked || (!skyline && (!sand.has(room) || exit.walkTurns!==30 ||
    (room===dirt && ['nw','w'].includes(exit.dir)))))return null;
  // The south opening spans the full gap between the two piles of rocks.
  const {x,y}=nearestExitPoint(exit,point);
  const edge=nearestExitPoint(exit,player);
  const dx=player.x-edge.x,dy=player.y-edge.y,distance=Math.hypot(dx,dy);
  // Two openings can overlap the same preview radius. When another sign
  // is showing, switch to this one before spending a full crossing.
  if(distance<55 && (!shownDir || shownDir===exit.dir || distance<=exit.radius))return null;
  if(ranchPass(room,exit))return room==='shallow_crater'?{x:388,y:252}:{x:50,y:50};
  if(ring || onSouthRoad(room,exit)){
    // Stay on the bends inside the fork, clear of the neighbouring sensor.
    if(room==='shallow_crater' && exit.dir==='nw')return {x:37,y:128};
    if(room==='shallow_crater' && exit.dir==='w')return {x:47,y:151};
    if(room==='west_of_tower' && exit.dir==='n')return {x:246,y:139};
    if(room==='base_of_tower' && exit.dir==='sw')return {x:121,y:259};
    return exitApproachPoint(exit,point,26);
  }
  if(room==='shallow_crater' && exit.target===northRidge){
    if(exit.dir==='e')return {x:434,y:131};
    return exitApproachPoint(exit,point,26);
  }
  if(room===flat || room===hills || room===dirt || room===westFlat || exit.target===westFlat ||
    room===junctionFlat || exit.target===junctionFlat || room===dawn || room===wall ||
    exit.target===flat || exit.target===hills || reverseView.has(room) || room===northRidge ||
    room===eastTower || exit.target===eastTower)
    return exitApproachPoint(exit,point,26);
  if(room==='base_of_tower' && exit.dir==='n')return {x:171,y:151};
  if(room==='base_of_tower' && exit.dir==='ne')return {x:307,y:140};
  if(room==='tower_outer_road' && exit.dir==='n')return {x:230,y:130};
  if(room==='tower_nw_road' && exit.dir==='s')return {x,y:y-26};
  return {x:x+dx*26/distance,y:y+dy*26/distance};
}

export function canRestCage(s,held){
  return held==='cage' && banks.has(s.room) && s.itemLoc.cage==='inventory';
}

export function trailControl(room,touch){
  if(!sand.has(room) && !towerSides.has(room) && !perimeter.has(room) && !highways.some(path=>path.includes(room)))return '';
  return touch?'长按路标赶路':'Shift 赶路';
}

export function exposedRoad(s,exit){
  return s.room==='tower_outer_road' && exit?.dir==='nw' && s.hasFlag('tower_outer_shelters_recognized');
}

// The receding tower makes this look like a single stretch of road.
// Only compare against the watch after the player has actually found the key.
function keyRoadClue(s,budget){
  if(!bringingKey(s))return '';
  const legs=southRoad.indexOf(s.room);
  if(legs<1)return '';
  const path='沿公路往北，到塔底还要走'+['','一','两','三','四'][legs]+'段。';
  if(budget===null)return path;
  const reachable=Math.floor(budget/10);
  if(!reachable)return path+'看一眼表，连赶过下一段公路的时间都不够了。';
  if(reachable<legs){
    const last=['塔底','塔南','塔南公路','南部公路岔口'][legs-reachable];
    return path+'照表上的时间，一路跑也只能到'+last+'。';
  }
  return path+(budget<10*(legs+1)?'每段都得赶路。':'');
}

export function ranchClue(s){
  const room=s.room;
  const broken=s.hasFlag('binoculars_broken');
  const live=s.itemLoc.lemming==='cage';
  const carrying=live && s.itemLoc.cage==='inventory';
  const budget=watchTravelBudget(s);
  const time=budget===null?'':budget<10?'看一眼表，连赶过下一段公路的时间都不够了。':
    budget<20?'步行要五分钟。赶路只需两分半。':'走完一段公路要五分钟，赶路能省下一半。';
  if(room==='shallow_crater')return (s.counters?.crater_west_route===2?'西北能望见高塔。':'左边有岔口。贴着坑沿向西北去塔底，径直往西能到塔南。')+'北坡通往塔东，东南的路回牧场。南边和西南的干沟都通往荒地。'+time;
  if(room==='nw_ranch')return '东南的铁门通后院。西北的铺面公路通向浅坑，往东则沿墙走。'+time;
  if(room==='south_of_tower'||room==='tower_south_highway'||room===fork){
    const north=keyRoadClue(s,budget);
    if(north)return north+(room===fork?'东南是土路，往南能回棚屋。':room==='tower_south_highway'?'朝左边公路尽头的塔光走是北。':'前方是塔光，东边能回到浅坑。');
  }
  if(room==='south_of_tower')return '迎着北面的光束能回塔底，左上方是塔西。向南沿电线杆走，往东能回到浅坑，东南是荒地，西南也能离开公路走进沙地。往西穿过空地能抄近路到塔西南。'+time;
  const toTower=budget===null?'':budget<10?'已经赶不回塔底了。':budget<20?'回塔底只够赶路。':'走回塔底要五分钟，赶路只要两分半。';
  if(room==='west_of_tower')return '沿钢架右边的横路往东能回塔底。土路向北弯到塔西北，右下方的岔路通往塔南。'+toTower;
  if(room==='north_of_tower')return '现在面朝南，北在下方。向上迎着塔影走能回塔底，往左是塔东北，左上是塔东，左下通向山脚。'+toTower;
  if(room==='ne_of_tower')return '面朝南，北在下方。右上方的高塔在西南。往左或左上能到牧场北麓，往下或左下能到东面山麓。往上是塔东，往右是塔北。'+toTower;
  if(room===eastTower)return '北在上方。西边的塔影指向塔底，北边是塔东北，南边是浅坑。沿右侧山线，东北、东和东南都能到牧场北麓。'+toTower;
  if(room==='nw_of_tower')return '顺着矮杆往左上走是西北公路。沿黑色路面向右下走，才能回到塔底。南边的弯道通往塔西。两条沙路向北通往荒地。'+time;
  if(room==='tower_nw_road')return '西北的路尽头有灯光。南边的沙路通往荒漠。沿东南铺面经过塔西北，才能回到塔底。'+
    (budget!==null && budget>=10 && budget<20?'只够赶一段路，回不到塔底了。':time);
  if(room==='tower_outer_road'){
    const lights=s.hasFlag('tower_outer_shelters_recognized')?'探照灯扫到了西北的路面，再往前就会暴露。':
      '顺着线缆望向左上，房舍前的光很刺眼。';
    const back=budget!==null && budget<30?'时间不够赶回塔底了。':'沿东南公路回塔底还要走三段。';
    return lights+'两根矮桩间的浅色小路向左一弯，通往北面荒地。右侧车门旁的沙路通向东面荒地。左边还有一条岔路。'+back+time;
  }
  if(room==='tower_south_highway')return '路在画面左边。朝塔走是北，顺着公路往左下走是南。右侧的三条沙路都通往公路东侧荒地。穿过路面，西边也有三处缺口。'+time;
  if(room===fork)return '直路往北回塔南，往南通棚屋。左上方拐弯的是铺面公路。东北是荒地，东南是土路。'+time;
  if(room===bend)return '沿左上方变窄的路面往西北走，能看见十字路口。回岔口要往右下走。北、东北和正东是同一片西侧荒地。'+time;
  if(room===crossing)return '左上方那道浅色车辙通往西北。铺面公路朝东北伸向高塔，向西南通往碉堡，右下方的弯道通回公路岔口。正东的沙地还能走。'+
    (budget!==null&&budget>=10&&budget<30?'到塔底还要赶三段路，时间不够了。':time);
  if(room===highway)return '沿铺面公路往东北走，过了塔西南才到塔底。反方向往左下走，能回十字路口。向东南绕过石丛，能走进西侧荒地。'+
    (budget!==null&&budget>=10&&budget<20?'只够再赶一段路，赶不到塔底。':time);
  if(room===flank)return '沿公路向右上走是塔底，往左下走是西南公路。土路向北绕到塔西。要回塔南，走右边的空地。南和东南的砾石路在灌木两边分开。'+time;
  if(room===wall){
    if(!shepherdPresent(s)){
      const quiet='墙根下已经没有动静了。';
      if(budget===0)return quiet+'表针指向最后一刻，连绕过墙角也来不及了。';
      if(budget!==null)return quiet+'往西北贴墙绕过去只要15秒。正北也通往那片荒地，但时间只够走近路，绕过去就来不及折返了。';
      return quiet+'贴着左边的墙角往西北走，比往正北穿过荒地近得多。';
    }
    const dog='墙根下传来沉重的呼吸声。';
    return dog+'左侧墙角有道窄缝，贴墙往西北能绕到荒地。沿灯光往东北走能回十字路口。东和东南通往岔口西侧。'+time;
  }
  const longWalk=budget===null?'':budget<20?'穿过荒地至少得五分钟，已经来不及了。':
    budget<30?'穿过荒地得七分半，赶路只要五分钟。':'穿过荒地步行七分半，赶路五分钟。';
  if(room===eastern){
    const origin=easternDesertOrigin(s);
    const bearing={
      tower_outer_road:'向西或西南，都能回到灯光公路。',
      tower_nw_road:'向西、西南或正南，都能回到塔西北公路。',
      nw_of_tower:'向南或西南能回到塔西北。往西走容易迷路。',
      north_of_tower:'往南或东南能回到塔北。',
      ne_of_tower:'往东南能回到塔东北。',
    }[origin];
    return '山脊在右边，往东能走到山脚。'+(bearing || '西边的沙地没有路迹，未必能循原路返回。')+longWalk;
  }
  if(room===northRidge){
    const origin=ridgeApproach(s);
    const back={
      ne_of_tower:'向西或西北能回塔东北。南边和西南的岔路都难辨去向。',
      east_of_tower:'西南、西和西北都能回到塔东。',
      shallow_crater:'往西或西南能回浅坑。西北的岔路难辨去向。',
      tower_eastern_foothills:'南边和西边有几处岔路。',
      nw_ranch:'向南或西南能回牧场西北角。',
      ne_ranch:'东南的豁口能回牧场东北角，往南或西南也能回去。',
      north_reservoir:'东南的豁口能回水库北岸，往西、南或西南也能回去。',
      under_windmill:'往西、南或西南都能回到风车下。',
    }[origin];
    const north='北在上方。东侧坡陡，沿山脚向北能到东面山麓。';
    if(!origin)return north;
    const travel=budget===null?'':budget<20?'已经来不及穿过山麓了。':'沿山脚步行要七分半，能赶路的方向只要五分钟。';
    return north+(back || '南边的岔路难辨去向。')+travel;
  }
  if(room===ridge){
    const bearing=s.counters?.eastern_foothills_origin===2?'往南或西南能回到塔东北。':
      s.counters?.eastern_foothills_origin===1?'沿坡脚往西南能回到塔北。':'西南边的岔路难辨去向。';
    return '右边的碎石坡太陡。远塔在左边，向西是东面荒地。'+bearing+longWalk;
  }
  if(room===northern){
    const bearing=s.counters?.northern_desert_from_road===1?'来时的灯光公路在南边，向东也能绕回去。':
      s.counters?.northern_desert_from_road===0?'往南或东南是西南荒漠。向东能到另一片荒地。':'';
    return '塔影在右边，往北走，脚下的路迹就断了。'+bearing+longWalk;
  }
  if(room===western){
    const origin=southwestDesertOrigin(s);
    if(origin==='tower_outer_road')return '往东北或正北，都能回到来时的灯光公路。'+longWalk;
    if(origin==='tower_nw_road')return '北边是来时的塔西北公路，往东北也能回去。'+longWalk;
    if(origin==='nw_of_tower')return '向东北或正东能回到塔西北。'+longWalk;
    if(origin==='west_of_tower')return '塔西的钢架在东边。向东或东南都能回去。'+longWalk;
    if(origin===flank)return '回塔西南的路在东南边。'+longWalk;
    const known=s.counters?.southwest_desert_origin===0;
    return '荒漠里没有路标。西边走不通，向东边走未必会到同一处。'+(known?longWalk:'');
  }
  if(room===southern){
    const origin=southernDesertOrigin(s);
    const behind=s.counters.runner_leaves_dog>s.turns?'走鹃还留在碉堡那边，没跟上来。':'';
    if(origin===wall)return behind+'东南的车辙和南面的荒地都通回碉堡，两条路都得绕远。'+longWalk;
    if(origin===highway)return '右下方的车辙往东南延伸。回西南公路得走一段长路。'+longWalk;
    const short=budget===null?'':budget===0?'已经来不及了。':'只要15秒。';
    return '沿右下方的车辙往东南走就是十字路口。'+short+
      (origin===crossing?'往东或往南也能回去，但要绕远。':'');
  }
  if(room===dirt){
    const path=s.hasFlag('southern_track_seen')?'顺着车辙的弯道往西北走，':'脚下的车辙向左上方弯去，';
    if(returningToShed(s))return path+'能绕回棚后。来时抄了近路，回程却要绕远。'+longWalk;
    return path+'不远就是公路岔口。北面是荒地，往东能看见山脚。'+longWalk;
  }
  if(room===hills){
    const origin=southernApproach(s);
    const back={
      sw_ranch:'向西北能回牧场西南角。北面的岔路难辨去向。',
      se_ranch:'北和西北两条路都能回牧场东南角。',
      under_windmill:'向北或西北能回风车下。',
      south_reservoir:'东北的山口通向水库南岸，往北或西北也能回去。',
      [dirt]:'北面和西北的岔路难辨去向。',
      [northRidge]:'往北走未必能回到牧场北麓。',
      [flat]:'西北的岔路未必能回到荒地。从土路往北走更稳妥。',
    }[origin];
    const trail='东边的碎石坡很陡。西边的岔路难辨去向，向南或西南能到土路。';
    if(origin!==flat || budget===null)return trail+(back || '')+longWalk;
    // The way back via the dirt road takes two separate 30-turn crossings.
    const around=budget<40?'时间不够绕回荒地了。':budget<50?'两段路都得赶路。':
      budget<60?'两段路至少要跑一段。':'走这两段路要十五分钟，跑只要十分钟。';
    return trail+back+around;
  }
  if(room===dawn){
    // The northern route and the two eastern routes converge only after
    // leaving the blockhouse. All three take the same time across sand.
    const back=s.counters?.southern_flat_from_blockhouse===1
      ? '北、东北和东都通往碉堡外。'
      : '往北能走到土路，东和东北通向岔口西侧。';
    const timeLeft=budget!==null && budget>=20 && budget<30?'步行已经来不及了，赶路还要五分钟。':longWalk;
    const warning=s.counters?.southern_flat_from_blockhouse===1 && s.hasFlag('runner_perched_on_shepherd') && shepherdPresent(s)
      ? '走鹃记得那条牧羊犬。回得太早，恐怕又会惊动它。':'';
    return '左边是塔影，右边是山脊。'+back+warning+timeLeft;
  }
  if(room===junctionFlat){
    const origin=junctionOrigin(s);
    const back={
      [fork]:'沿石堆后方往东或东北，能回到南部公路岔口。',
      [bend]:'往北、东北或正东，都能回到路口东南公路的弯道。',
      [crossing]:'向北走能回到十字路口。右边的岔路难辨去向。',
      [shed]:'往东北、东或东南，都能回到棚屋。',
      [wall]:'往西或西北走能回到碉堡外。',
      [dawn]:'往西未必能回到十字路口南部荒地。',
    }[origin];
    const trail='往南和西南，脚下的小径都断了。';
    return trail+(back?back+longWalk:'远处的塔和山脊还能辨认。');
  }
  if(room===westFlat){
    const origin=westernHighwayOrigin(s);
    const bearing='远塔在东北，脚下的小径越走越淡。';
    const back={
      tower_south_highway:'东北、正东和东南都能回到塔南公路。',
      south_of_tower:'对着塔影往东北走，能回到塔南。',
      [bend]:'往南、西南或正西，都能回到路口东南公路的弯道。',
      [flank]:'向北或西北走能回到塔西南。',
      [highway]:'北、西北和正西都能回到西南公路。',
      [crossing]:'沿小径向西走能回到十字路口。',
    }[origin];
    if(!back)return bearing+'正东是塔南公路，正南是路口东南公路。';
    const uncertain=origin===highway || origin===flank?'东北的岔路难辨去向。':'北面的岔路难辨去向。';
    return bearing+back+uncertain+longWalk;
  }
  if(room===flat){
    const origin=easternHighwayOrigin(s);
    const back={
      shallow_crater:'朝北或东北，能沿干沟回到浅坑。',
      south_of_tower:'迎着塔光往西北走，能回到塔南。',
      tower_south_highway:'往西北、正西或西南，都能回到塔南公路。',
      tower_far_south_highway:'往西南能回到南部公路岔口。',
      nw_ranch:'往东或东北，能回到牧场西北角。',
      sw_ranch:'沿北、东北、东或东南走，都能回到牧场西南角。',
      se_ranch:'往东北，能回到牧场东南角。',
      [hills]:'往东南能回到南部山麓。',
      [dirt]:'往南能回到土路。',
    }[origin];
    const bearing='西北的塔光能帮你辨认方向。';
    const road=origin==='tower_south_highway'?'':'正西是塔南公路。';
    const uncertain=origin==='shallow_crater'?'西北和西南都容易迷路。':
      ['south_of_tower','tower_south_highway',fork].includes(origin)?'北和东北的岔路难辨去向。':'';
    return bearing+(back || '北面的岔路难辨去向。')+road+uncertain+(origin?longWalk:'');
  }
  if(room==='tower_roadside_shed'){
    const {man,drivers}=shedView(s);
    const place=drivers?'车边':'掩体旁的壕沟里';
    const warning=s.hasFlag('shed_voice_heard')?'刚才一出声，他们就朝这边看了过来。':'';
    const north=keyRoadClue(s,budget);
    if(north)return north+place+'有士兵。'+(man?'掩体入口还站着一个人。':'')+warning+'往东能悄悄绕到土路。'+(noTimeBack(budget)?'回程要绕远，已经来不及折返了。':'');
    return '从隐蔽处望去，'+place+'有士兵。'+(man?'掩体入口还站着一个人。':'')+warning+
      '沿空地往正东走，可以悄悄绕到土路。'+
      (noTimeBack(budget)?'回程要绕远，已经来不及折返了。':'')+
      (budget!==null&&budget<10?'往北或往东南赶都来不及了。':'');
  }
  if(room==='ne_ranch'||room==='se_ranch')return '朝东的小路一直伸到池边。贴着院墙绕进前院，或许有更近的路。';
  if(room==='sw_ranch')return '石墙沿着宽路折向东边。再往南就看不见车辙了。';
  if(room==='front_yard')return '顺着坡道往东看，两条窄路绕过池壁，一条通北岸，一条通南岸。';
  if(!banks.has(room) && !['windmill','reservoir','underwater'].includes(room))return;
  const darkPool=!broken && !reservoirBottomLit(s) && s.itemLoc.lantern==='inventory' &&
    (s.counters?.lantern_charge??30)>0;
  if(live && banks.has(room) && s.itemLoc.cage===room){
    const bank='笼子还在岸上，里面传来细小的抓挠声。';
    return room==='under_windmill'&&darkPool?bank+'低头看去，水面下黑得透不进一丝光。':bank;
  }
  if(room==='underwater')return reservoirBottomLit(s)?
    '每动一次，胸口的气就少一点。留意气泡，等换过气再潜下来。':
    '水底一片漆黑。空手摸不出东西，先浮上去换气。有什么光到了水下也不会熄？';
  if(room==='reservoir')return '贴近南面的水泥沿就能攀上去。游到开阔处，试着往水下看。';
  if(room==='edge_reservoir')return carrying?'笼里的旅鼠不停扒着笼门。要是水漫过头顶，它怎么呼吸？':
    '脚下的短阶通回南岸。沿池壁走，比在水里找风车容易。';
  if(room==='windmill'){
    if(carrying)return '木台一晃，笼里的小家伙就抓紧了笼条。木梯下还有一块干燥的沙地。';
    if(darkPool)return '脚下的木板在晃。水底黑沉沉的，腰间那盏防水灯还没亮。';
    return '木板一响，木台就跟着晃。往左看，池水就在木台边缘下方。';
  }
  if(room==='under_windmill'){
    if(broken)return '折下的木台已经承不住人。绕去南岸，那里有一截水泥台阶。';
    if(carrying)return '木梯旁有块干燥的沙地。笼里的小家伙怕水，最好给它找个稳当的地方。';
    return darkPool?'梯子通到池水上方。水下黑得看不清，只有水面映出腰间的灯。':
      '梯子通到池水上方。木头已经朽了，留意脚下的动静。';
  }
  if(broken && s.itemLoc.binoculars==='underwater' && !reservoirBottomLit(s))return room==='south_reservoir'?
    '池壁中间的短阶通往水边。水下很暗，有什么能在水里发光？':'池壁太高。绕回前院，南岸那段台阶离水更近。';
  if(broken && room==='south_reservoir' && s.has('binoculars'))return '拿起望远镜，顺着池壁朝风车望一望。西北边的小路通向前院。';
  return room==='north_reservoir'?'风车在东南边。沿池壁右侧向下弯的路走，别拐进山里。':
    '池壁下有一截短阶。另一条路从风车的影子旁绕向右上方。';
}

// Give the motion the first beat, then show its consequence. Fold only known
// arrival lines so an interruption (a flare, for example) retains its own page.
export function reservoirPages(lines,room,command,effects){
  if(room==='windmill' && command==='u' && lines[0]==='你扶着摇晃的梯子爬了上去。' &&
     lines[1]?.startsWith('风车顶端的方形木台')){
    // Continuous play can interleave the pocket and charge notices before
    // the first creak. Preserve both, and leave unrelated events untouched.
    const creak=lines.findIndex((line,i)=>i>=2&&/^(木台承受|脚下的木板|木板危险)/.test(line));
    const notices=lines.slice(2,creak);
    if(creak>=2&&notices.every(line=>/^(石龙子在你的口袋里|口袋里的石龙子|你感觉到石龙子在口袋里|灯笼的光|灯光闪了闪)/.test(line))){
      const scene=lines.slice(effects?1:0,2).join('')+lines[creak];
      return [scene,...(notices.length?[notices.join('')]:[]),...lines.slice(creak+1)];
    }
  }
  if(room==='reservoir' && command==='take binoculars' && lines[0]?.startsWith('木板发出刺耳') &&
     lines[1]?.includes('伸出手') && lines[2]?.startsWith('咔嚓！') && lines[3]?.startsWith('……水便') &&
     lines[4]?.startsWith('你在一座大型水泥蓄水池')){
    const beat=effects?'':'你伸手去够望远镜。';
    return [beat+'咔嚓！脚下的木台猛然倾翻。水灌进嘴里，双脚怎么也踩不到底。',...lines.slice(5)];
  }
  if(['reservoir','underwater','edge_reservoir'].includes(room) && ['n','s','u','d','jump in water'].includes(command)){
    const together=lines.join('');
    if(together.length<=85 && lines.every(line=>/^(扑通！|你在一座大型水泥|你沿台阶走|你站在一座盛满|你爬出了蓄水池|你浮上水面|\[你先屏住|你沉入水下|四周一片漆黑)/.test(line)))
      return [together];
  }
  return lines;
}
