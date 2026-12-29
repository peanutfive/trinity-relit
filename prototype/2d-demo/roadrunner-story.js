import {isletDoorView} from './islet-shadow.js';
import {shepherdPresent} from './desert-clock.js';
import {pickupTooHeavy} from './item-mass.js';

export const TOWER_RUBY_BOX = 'tower_ruby_box';
const beak = 'roadrunner_beak';
// Stable order: runner_fetch_item in older saves is a one-based index.
export const birdGifts=['ruby','bandage','credit_card','key_padlock','paperback','slip'];
export const isBirdPage=id=>id==='paperback'||id==='slip';
export const birdPageHere=(s,id)=>isBirdPage(id)&&s.itemLoc?.[id]===beak&&roadrunnerView(s).visible;
export const keyRoad=s=>['tower_roadside_shed','tower_far_south_highway','tower_south_highway'].includes(s.room)&&
  flag(s,'shelter_key_delivered');
export const roadGift=(s,id)=>keyRoad(s)&&['key_padlock','ruby','bandage'].includes(id);
export const towerGift=(s,id)=>s.room==='base_of_tower'&&(id==='ruby'||id==='bandage');
// The bird stands on the ground after the keeper has called the dog
// away. The one-step turn round the wall keeps the same exchange open.
export const wallBirdArea=s=>(s.room==='desert_blockhouse'||s.room==='tower_southern_desert')&&!shepherdPresent(s);
export const wallGift=(s,id)=>wallBirdArea(s)&&(id==='ruby'||id==='bandage');
export const carriedByRoadrunner=s=>[...birdGifts,'dead_lemming'].find(id=>s.itemLoc?.[id]===beak);
const version = 'roadrunner_story';
const crossed = 'roadrunner_entered_white_door';
const joined = 'roadrunner_at_your_side';
const scoreFlag = 'tower_ruby_scored';
const birdFocus = 'binoculars_focused_on_roadrunner';
const location = 'roadrunner_room';

// The indices are saved, so append new locations without renumbering these.
const grounds = [null, 'base_of_tower', 'shallow_crater', 'nw_ranch', 'ne_ranch',
  'front_yard', 'se_ranch', 'sw_ranch', 'south_reservoir', 'north_reservoir',
  'under_windmill', 'front_deck', 'ne_yard', 'se_yard', 'sw_yard', 'back_yard',
  'hallway', 'kitchen', 'bedroom', 'spare_room', 'bathroom', 'nw_room',
  'west_of_tower', 'nw_of_tower', 'tower_nw_road', 'tower_outer_road', 'tower_southwest_desert', 'sw_of_tower', 'tower_southern_desert', 'tower_desert_crossroads', 'tower_southwest_road', 'tower_northern_desert',
  'tower_eastern_desert', 'tower_eastern_foothills', 'north_of_tower', 'ne_of_tower', 'east_of_tower', 'south_of_tower',
  'tower_south_highway','tower_far_south_highway','tower_crossroads_highway','tower_roadside_shed','highway_western_desert','highway_eastern_desert','southern_dirt_road','southern_foothills','ranch_foothills','junction_western_desert','crossroads_southern_desert',
  'se_room','icehouse','assembly_room','desert_blockhouse'];
const indoors = new Set(['hallway','kitchen','bedroom','spare_room','bathroom','nw_room','se_room','icehouse','assembly_room']);
const outerDoors = ['ne_yard_outside_door_open','front_deck_left_door_open','front_deck_right_door_open',
  'back_yard_screen_door_open','hallway_outer_door_open'];
const birdNouns = ['roadrunner','bird','走鹃','鸟'];
const opticsNouns = ['binoculars','pair of binoculars','望远镜','双筒望远镜'];
const gems = ['ruby','gem','红宝石','宝石'];
const boxNouns = ['box','the box','箱子','箱盖'];
const pocketNouns = ['pocket','your pocket','口袋','衣袋'];
const birdText = 'The roadrunner resembles a gray pheasant, lean and streamlined, with bright eyes and a long tail splashed with color.';
const birdCn = '走鹃看起来像一只灰雉，体形瘦长，双眼明亮，长长的尾巴上点缀着彩色羽毛。';
const pocketFirst = "You'll have to take it out of your pocket first.\n\n得先把它从口袋里拿出来。";
const missingRuby = "You can't see any ruby here.\n\n这里看不到红宝石。";
const missingBird = "You can't see any roadrunner here.\n\n这里看不到走鹃。";
const notHeld = "You're not holding a ruby.\n\n你手里没有红宝石。";
const flag = (s,k) => s.hasFlag?.(k) ?? s.flags?.has?.(k) ?? s.flags?.includes?.(k) ?? false;

function followsHere(s,previousBirdRoom) {
  if(s.room==='assembly_room'&&!flag(s,'ranch_snake_gone'))return false;
  return grounds.includes(s.room) && (!indoors.has(s.room) || indoors.has(previousBirdRoom)
    || outerDoors.some(door=>flag(s,door)));
}
function onNormalIsland(s) {
  return s.room==='islet' && flag(s,'river_ferry_crossed') && !isletDoorView(s).legacy;
}
export function roadrunnerView(s) {
  const alreadyCrossed=flag(s,crossed), together=flag(s,joined);
  let birdRoom=null;
  if(together) birdRoom=grounds[s.counters?.[location]] ?? null;
  else if(alreadyCrossed) birdRoom='base_of_tower';
  else if(flag(s,'river_ferry_crossed') && !isletDoorView(s).legacy) birdRoom='islet';
  const perched=birdRoom==='islet' && s.room==='islet';
  return {alreadyCrossed,joined:together,birdRoom,perched,visible:perched || (together && birdRoom===s.room),
    rubyOnBox:s.itemLoc?.ruby===TOWER_RUBY_BOX,rubyInBeak:s.itemLoc?.ruby===beak};
}

export function initializeRoadrunner(s) {
  s.setFlag(version);
}
function offerGem(s) {
  if(s.itemAt('ruby')==null || s.itemAt('ruby')===beak) s.placeItem('ruby',TOWER_RUBY_BOX);
}
function meetAtTower(s) {
  s.setFlag(joined);
  s.setCnt(location,grounds.indexOf('base_of_tower'));
  offerGem(s);
}
function cancelWallChase(s){
  if(s.room!=='desert_blockhouse'||!s.cnt('runner_leaves_dog'))return;
  // The traveller walked back to the waiting bird before it caught up.
  // A new departure must not inherit a deadline from the previous road.
  s.setCnt('runner_leaves_dog',0);
  s.clearFlag('runner_long_road_from_dog');
}
export function restoreRoadrunner(s) {
  cancelWallChase(s);
  if((s.room==='kitchen'||s.room==='icehouse')&&s.inRoom('binoculars')&&roadrunnerView(s).visible)
    s.setFlag('runner_followed_to_glasses');
  if(s.hasFlag(version)) return;
  initializeRoadrunner(s);
  if(s.itemAt('ruby') && ![beak,TOWER_RUBY_BOX].includes(s.itemAt('ruby'))) s.setFlag(scoreFlag);
  if(!s.hasFlag('river_ferry_crossed') || isletDoorView(s).legacy) return;
  if(onNormalIsland(s)) {
    if(s.itemAt('ruby')==null) s.placeItem('ruby',beak);
    if(isletDoorView(s).open) s.setFlag(crossed);
    return;
  }
  if(!s.hasFlag('islet_done') || !s.visited.has('islet') || !s.visited.has('shack')) return;
  s.setFlag(crossed);
  if(s.itemAt('ruby')==null) s.placeItem('ruby',beak);
  if(!s.visited.has('base_of_tower') || !s.visited.has('tower_landing')) return;
  meetAtTower(s);
  // These three stops have only one ground approach. Preserve the last
  // knowable ground in an old save, without putting the bird in the water.
  const waitingGround={edge_reservoir:'south_reservoir',reservoir:'south_reservoir',underwater:'south_reservoir',
    windmill:'under_windmill'}[s.room];
  if(waitingGround) s.setCnt(location,grounds.indexOf(waitingGround));
  else if(followsHere(s,null)) s.setCnt(location,grounds.indexOf(s.room));
}

export function birdAtOpenDoor(s) {
  return !s.hasFlag(crossed) && onNormalIsland(s) && isletDoorView(s).open;
}
export function advanceRoadrunner(s,e,openOnIsland) {
  if(!s.hasFlag(crossed)) {
    if(onNormalIsland(s) && s.itemAt('ruby')==null) s.placeItem('ruby',beak);
    if(openOnIsland || birdAtOpenDoor(s)) {
      s.setFlag(crossed);
      e.print("The roadrunner gives you a curt nod of acknowledgement. Then it flutters off the toadstool, prances through the open door and disappears.\n\n走鹃朝你轻轻点了点头，扑着翅膀飞下菌盖，轻快地穿过敞开的门，消失了。");
    }
    return;
  }
  if(!s.hasFlag(joined)) {
    if(s.room!=='base_of_tower') return;
    meetAtTower(s);
    if(s.itemAt('ruby')===TOWER_RUBY_BOX) {
      e.print("A familiar roadrunner is eyeing you from its perch on the box's lid. The ruby in its beak gleams in the early dawn.\n\n那只眼熟的走鹃蹲在箱盖上打量着你，喙里的红宝石在晨光中闪闪发亮。");
      e.print("With a skillful toss, the roadrunner deposits the ruby on the box. Then it leaps off and scampers eagerly around your feet. If you didn't know better, you'd swear it was glad to see you.\n\n走鹃灵巧地一甩，把红宝石放在箱盖上，随即跳下来，兴冲冲地绕着你的脚打转。要不是觉得这想法离奇，你几乎要相信它见到你很高兴。");
    }
    return;
  }
  const previous=grounds[s.cnt(location)];
  cancelWallChase(s);
  if(previous==='desert_blockhouse'&&s.room!==previous&&!shepherdPresent(s)&&!s.cnt('runner_leaves_dog')){
    e.print('The roadrunner struts to your side.\n\n走鹃昂首阔步地来到你身旁。');
  }else if(previous==='desert_blockhouse'&&s.room!==previous){
    const key='runner_leaves_dog';
    if(!s.cnt(key)){
      const crossing=s.room==='tower_desert_crossroads';
      s.setCnt(key,s.turns+(crossing?2:3));
      if(crossing)e.print('A searchlight beam sweeps southwest across the desert.\n\n一道探照灯光向西南扫过荒漠。');
    }
    if(s.turns<s.cnt(key))return;
    s.setCnt(key,0);
    // The short turn round the wall joins the sand from the southeast.
    // A long next move can carry the reunion through to the steel frame.
    const hop=!s.hasFlag('runner_long_road_from_dog')&&
      (s.room==='tower_southern_desert'||s.room==='west_of_tower');
    s.clearFlag('runner_long_road_from_dog');
    e.print(hop?'The roadrunner hops to your side.\n\n走鹃一蹦一跳地来到你身旁。':
      'The roadrunner reappears.\n\n走鹃又出现了。');
    if(s.room==='tower_desert_crossroads')e.print('A searchlight beam sweeps northeast across the desert.\n\n一道探照灯光向东北扫过荒漠。');
  }
  if(followsHere(s,previous)){
    // The most recent arrival is listed first. A bird following the player
    // back into the room comes after glasses that were already on the floor.
    if(!s.inRoom('binoculars'))s.clearFlag('runner_followed_to_glasses');
    else if(previous!==s.room)s.setFlag('runner_followed_to_glasses');
    if(!s.inRoom('ruby'))s.clearFlag('runner_returned_to_ruby');
    else if(previous!==s.room)s.setFlag('runner_returned_to_ruby');
    s.setCnt(location,grounds.indexOf(s.room));
  }
}

export function roadrunnerWait(s) {
  return (s.chapter==='desert' || s.chapter==='ranch') && roadrunnerView(s).visible;
}
function throughBinoculars(cmd) {
  return cmd?.verb==='examine' && ['with','through'].includes(cmd.prep) && opticsNouns.includes(cmd.noun2);
}
export function roadrunnerAction(s,cmd) {
  if(!cmd || !['desert','ranch','islet'].includes(s.chapter)) return null;
  if(throughBinoculars(cmd) && birdNouns.includes(cmd.noun)) return 'focusBird';
  if(cmd.verb==='examine' && birdNouns.includes(cmd.noun)) return 'bird';
  if(cmd.verb==='look' && ['in ruby','in the ruby'].includes(cmd.noun)) return 'gem';
  if(!gems.includes(cmd.noun)) return null;
  if(cmd.verb==='examine') return 'gem';
  if(cmd.verb==='drop') return 'drop';
  if(cmd.verb==='put') {
    if(cmd.prep==='on' && boxNouns.includes(cmd.noun2) && s.room==='base_of_tower') return 'replace';
    if(cmd.prep==='in' && pocketNouns.includes(cmd.noun2)) return 'pocket';
  }
  if(cmd.verb!=='take') return null;
  if(s.room==='kitchen' && s.itemAt('ruby')==='cupboard') return null;
  if(cmd.type==='compound' && !(cmd.prep==='from' && (boxNouns.includes(cmd.noun2)||pocketNouns.includes(cmd.noun2)))) return null;
  return 'take';
}
export function missingRoadrunnerTarget(s,action,cmd) {
  if(!action) return null;
  const v=roadrunnerView(s);
  if(action==='focusBird' && !s.has('binoculars') && !s.inRoom('binoculars'))
    return v.visible ? "You can't see any binoculars here.\n\n这里看不到望远镜。" : "Those things aren't here.\n\n那两样东西都不在这里。";
  if(action==='bird' || action==='focusBird') return v.visible ? null : ['bird','鸟'].includes(cmd.noun)
    ? "You can't see any bird here.\n\n这里看不到鸟。" : missingBird;
  const loc=s.itemAt('ruby');
  if(cmd.prep==='from' && boxNouns.includes(cmd.noun2) && s.room!=='base_of_tower')
    return "You can't see any box here.\n\n这里看不到箱子。";
  const canSee=s.has('ruby') || s.inRoom('ruby') || (s.room==='base_of_tower' && v.rubyOnBox)
    || (v.visible && v.rubyInBeak) || (s.room==='kitchen' && loc==='cupboard');
  if(action==='replace'&&!s.has('ruby'))return canSee?notHeld:"You're not holding that.\n\n你手里没有那样东西。";
  if(action==='drop' && !s.has('ruby')) return canSee ? notHeld : "You're not holding that.\n\n你手里没有那样东西。";
  return canSee ? null : missingRuby;
}
export function awardTowerRuby(s,e){
  if(s.room!=='base_of_tower'||s.hasFlag(scoreFlag)||!s.carrying('ruby'))return;
  s.setFlag(scoreFlag);s.addScore(1);
  e.print('[Your score just went up by 1 point. The total is now '+s.score+' out of 100.]\n\n[你得了1分，现在共'+s.score+'分，满分100分。]');
}
export function performRoadrunnerAction(s,e,action,cmd) {
  if(action==='focusBird') {
    if(!s.carrying('binoculars') && !s.wearing('binoculars'))
      return e.print("You'd have to be holding the pair of binoculars to do that.\n\n得先把那副望远镜拿在手里，才能这么做。");
    if(!s.hasFlag(birdFocus)) {
      e.print('You focus the binoculars on the roadrunner.\n\n你把望远镜对准走鹃，调好焦距。');
      s.setFlag(birdFocus);
    }
    return e.print('It appears much closer now.\n\n走鹃看起来近了许多。');
  }
  if(action==='bird') {
    const held={paperback:['a book','一本书'],slip:['a slip of cardboard','一张硬纸片'],
      key_padlock:['a steel key','一把钢钥匙'],ruby:['a ruby','一颗红宝石'],dead_lemming:['a dead lemming','一只溺死的旅鼠'],
      bandage:['a bandage','一卷绷带'],credit_card:['a credit card','一张信用卡']}[carriedByRoadrunner(s)];
    return e.print(held?birdText+" It's holding "+held[0]+" in its beak.\n\n"+birdCn+'它的喙里衔着'+held[1]+'。':birdText+'\n\n'+birdCn);
  }
  if(s.inPocket('ruby') && action!=='take' && action!=='pocket') return e.print(pocketFirst);
  if(action==='gem') return e.print('Its finely cut edges sparkle with crimson fire.\n\n精细切割的棱边闪烁着绯红的火光。');
  if(action==='take') {
    const source=s.itemAt('ruby');
    if(cmd.prep==='from' && pocketNouns.includes(cmd.noun2) && source!=='pocket')
      return e.print("The ruby isn't in your pocket.\n\n红宝石不在你的口袋里。");
    if(cmd.prep==='from' && boxNouns.includes(cmd.noun2) && source!==TOWER_RUBY_BOX)
      return e.print("The ruby isn't on the box.\n\n红宝石不在箱盖上。");
    if(source===beak) return e.print("You can't reach the ruby. The toadstool is too high.\n\n毒菌太高了，你够不着那颗红宝石。");
    if(s.carrying('ruby')) return e.print("You're already holding the ruby.\n\n你手里已经拿着红宝石了。");
    if(s.carryCount()>=8) return e.print("You're holding too much already.\n\n你拿不下更多东西了。");
    if((source===TOWER_RUBY_BOX||source==='base_of_tower')&&pickupTooHeavy(s,'ruby'))return e.print('Your load is too heavy.\n\n负重太大，拿不动了。');
    s.take('ruby');
    if(source===TOWER_RUBY_BOX) {
      e.print('You take the ruby off the box.\n\n你从箱盖上拿起了红宝石。');
      awardTowerRuby(s,e);
    } else if(source==='pocket') e.print('You take the ruby out of your pocket.\n\n你从口袋里取出红宝石。');
    else if(wallBirdArea(s)||s.chapter==='ranch'&&s.room!=='bedroom')e.print('You pick up the ruby.\n\n你拾起了红宝石。');
    else {
      e.print('Taken.\n\n你拿起了红宝石。');
      if(source==='base_of_tower')awardTowerRuby(s,e);
    }
    return;
  }
  if(action==='pocket' && s.inPocket('ruby')) return e.print('The ruby is already in your pocket.\n\n红宝石已经在你口袋里了。');
  if(!s.carrying('ruby')) return e.print(notHeld);
  if(action==='replace') {
    s.placeItem('ruby',TOWER_RUBY_BOX);
    return e.print('You put the ruby on the box.\n\n你把红宝石放到箱盖上。');
  }
  if(action==='pocket') {
    s.toPocket('ruby');
    return e.print('You put the ruby in your pocket.\n\n你把红宝石放进口袋。');
  }
  s.drop('ruby');
  e.print(s.room==='bedroom'?'You drop the ruby.\n\n你放下了红宝石。':'Dropped.\n\n你放下了红宝石。');
}
