import {TOWER_RUBY_BOX} from './roadrunner-story.js';
import {pickupTooHeavy} from './item-mass.js';

const base='base_of_tower',tool='screwdriver',newest='tower_lid_tool_first';
const missing="You're not holding a screwdriver.\n\n你手里没有螺丝刀。";
export const toolOnLid=s=>s.itemLoc?.screwdriver===TOWER_RUBY_BOX;
const action=verb=>({type:'simple',verb:'tower_lid',action:verb});

// A tool sitting on the lid is neither on the ground nor in the pack.
// Use an existing item location, including when importing an older save.
export function parseLidTool(s,input){
  if(s.room!==base||!s.itemAt(tool))return null;
  const up=toolOnLid(s);
  if(input==='put screwdriver on box'||input==='把螺丝刀放在箱盖上'){
    if(s.carrying(tool)||s.inPocket(tool))return action('place');
    if(up||s.inRoom(tool))return {type:'simple',verb:'tower_missing',reply:missing};
  }
  if(input==='take screwdriver from box'||input==='从箱盖拿起螺丝刀'){
    if(up)return action('take');
    if(s.carrying(tool))return action('held');
    if(s.inRoom(tool))return action('outside');
  }
  if(!up)return null;
  if(['take screwdriver','get screwdriver','拿起螺丝刀'].includes(input))return action('take');
  if(input==='examine screwdriver'||input==='查看螺丝刀')return action('inspect');
  if(['put screwdriver in padlock','把螺丝刀插进挂锁','drop screwdriver','put screwdriver in pocket'].includes(input))
    return {type:'simple',verb:'tower_missing',reply:missing};
  return null;
}

export function handleLidTool(s,e,cmd){
  if(cmd.action==='held')return e.print("You're already holding the screwdriver.\n\n螺丝刀已经在你手里了。");
  if(cmd.action==='outside')return e.print("The screwdriver isn't on the box.\n\n螺丝刀不在箱盖上。");
  if(cmd.action==='place'){
    if(s.inPocket(tool))return e.print("You'll have to take it out of your pocket first.\n\n得先把螺丝刀从口袋里拿出来。");
    if(!s.carrying(tool))return e.print(missing);
    s.placeItem(tool,TOWER_RUBY_BOX);
    s.setFlag(newest);
    return e.print('You put the screwdriver on the box.\n\n你把螺丝刀放在箱盖上。');
  }
  if(!toolOnLid(s))return;
  if(cmd.action==='inspect')return e.print("It's just an ordinary screwdriver. Really.\n\n只是一把普普通通的螺丝刀。真的。");
  if(cmd.action!=='take')return;
  if(pickupTooHeavy(s,tool))return e.print('Your load is too heavy.\n\n负重太大，拿不动了。');
  if(s.carryCount()>=8)return e.print("You're holding too much already.\n\n你拿不下更多东西了。");
  s.take(tool);s.clearFlag(newest);
  e.print('You take the screwdriver off the box.\n\n你从箱盖上拿起了螺丝刀。');
}
export function rubyReplaced(s){
  if(s.room===base&&toolOnLid(s)&&s.itemAt('ruby')===TOWER_RUBY_BOX)s.clearFlag(newest);
}
export function lidListing(s){
  const gem=s.itemAt('ruby')===TOWER_RUBY_BOX;
  if(!toolOnLid(s))return gem?[' On it you see a ruby.','箱盖上有一颗红宝石。']:['',''];
  if(!gem)return [' On it you see a screwdriver.','箱盖上有一把螺丝刀。'];
  return s.hasFlag(newest)
    ?[' On it you see a screwdriver and a ruby.','箱盖上有一把螺丝刀和一颗红宝石。']
    :[' On it you see a ruby and a screwdriver.','箱盖上有一颗红宝石和一把螺丝刀。'];
}
