import {nearbyDrop} from './ranch-floor-items.js';
import {positionPossessionDrop} from './loose-items.js';
const room='shallow_crater';
const bil=(en,cn)=>en+'\n\n'+cn;
export const shallowCraterDescription=()=>bil(
  "You're standing at the edge of a shallow depression in the desert floor, a few hundred feet across. The ground within is gray and pulverized, as if by a powerful explosion.\n\nA paved road leads southeast into the desert, and northwest towards the tower.",
  '你站在沙漠里一处浅坑的边缘。坑有几百英尺宽，坑底灰白，泥土碎成了粉末，仿佛这里曾发生过猛烈的爆炸。\n\n一条铺面公路向东南伸入沙漠，向西北通往高塔。');

const views={
  rim:bil('The explosion that created this depression seems to have obliterated all evidence of its cause.',
    '炸出这处浅坑的爆炸，似乎也抹去了所有能说明起因的痕迹。'),
  search:bil('A cursory exploration of the depression turns up nothing but scorched rubble. You soon abandon your search and return to the paved road.',
    '你下到坑里，匆匆搜了一圈，只找到些烧焦的碎石。没过多久，你就放弃搜寻，回到铺面公路上。'),
  under:bil("You don't see anything unusual under the depression.",'浅坑下面没什么异样。'),
  touch:bil("Fiddling with the depression wouldn't do anything useful.",'摆弄这处浅坑也没什么用。'),
  dig:bil("There's no point in doing that.",'这么做没有用处。'),
  spade:bil('It looks sturdy enough.','铲子看起来挺结实。'),
  underGround:bil("You don't see anything unusual under the ground.",'地面下面没什么异样。'),
  tower:bil('The tower is a gray finger on the horizon.','地平线上，高塔像一根灰色的手指。'),
  nw:bil('You see the tower that way.','朝那边望去，能看见高塔。'),
  se:bil('You see the paved road that way.','朝那边望去，能看见铺面公路。'),
  desert:bil('You see the desert that way.','朝那边望去，只有一片沙漠。'),
  mountains:bil('The mountains loom on the eastern horizon.','群山隐现在东方的地平线上。'),
  // The original object response says northeast. Room description,
  // directional views and the actual exit all agree on northwest.
  road:bil('The paved road leads northeast towards the tower, and southeast into the desert.',
    '铺面公路向西北通往高塔，向东南伸入沙漠。'),
};
const aliases=new Map([
  ['examine crater','rim'],['查看浅坑','rim'],['观察浅坑','rim'],['look under crater','under'],['查看坑底','under'],
  ['touch crater','touch'],['examine tower','tower'],['查看高塔','tower'],['查看远塔','tower'],
  ['examine mountains','mountains'],['examine mountain','mountains'],['查看群山','mountains'],
  ['examine road','road'],['examine paved road','road'],['examine pavement','road'],['查看公路','road'],
  ['look nw','nw'],['look northwest','nw'],['向西北看','nw'],
  ['look se','se'],['look southeast','se'],['向东南看','se']
]);
export function parseCrater(s,input){
  if(s.room!==room)return null;
  const text=input.replace(/\bthe /g,'').replace(/^(?:look at|x) /,'examine ').replace(/\b(?:depression|hole)$/,'crater');
  if(text==='examine desert')return {type:'meta',cmd:'look'};
  if(['look down','examine ground','search ground','低头看','往下看','查看地面'].includes(text))
    return {type:'simple',verb:'crater_ground'};
  if(text==='look under ground')return {type:'simple',verb:'crater_view',reply:views.underGround};
  if(/^(?:examine spade|查看铲子)$/.test(text)&&(s.has('spade')||s.inRoom('spade')))
    return {type:'simple',verb:'crater_view',reply:views.spade};
  if(/^(?:dig (?:in )?(?:crater|ground)(?: with spade)?|用铲子挖浅坑)$/.test(text)){
    if((text.includes('spade')||text.startsWith('用铲'))&&!s.has('spade'))
      return {type:'simple',verb:'crater_missing',reply:bil("You're not holding a spade.",'你手里没有铲子。')};
    return {type:'simple',verb:'crater_view',reply:views.dig};
  }
  const missing=text.match(/^(?:examine|take|search) (rubble|rocks|sand|lines|northwest road|southeast road)$/);
  if(missing)return {type:'simple',verb:'crater_missing',reply:bil("You can't see any "+missing[1]+" here.",'在这儿看不见。')};
  let action=aliases.get(text);
  if(/^(?:(?:look in|search|enter|go into) crater|进入浅坑|搜寻浅坑|搜索浅坑)$/.test(text))action='search';
  if(/^(?:look (?:north|northeast|east|south|southwest|west|n|ne|e|s|sw|w)|向(?:北|东北|东|南|西南|西)看)$/.test(text))action='desert';
  return action?{type:'simple',verb:'crater_view',reply:views[action]}:null;
}

export function craterChoices(s,input){
  if(s.room!==room||s.dead)return [];
  if(input==='examine crater')return [
    {id:'search-crater',label:'下去搜寻',command:'search crater'},
    {id:'crater-under',label:'细看坑底',command:'look under crater'}
  ];
  if(input==='look')return [
    {id:'crater-nw',label:'望向西北',command:'look northwest'},
    {id:'crater-se',label:'望向东南',command:'look southeast'},
    {id:'crater-ground',label:'低头看',command:'look down'}
  ];
  return [];
}

export function rememberCraterSpade(before,state,scene){
  if(state.room!==room||before.room!==room||before.itemLoc.spade===room||!state.inRoom('spade'))return;
  const {player,hotspots}=before.visual;
  const pos=nearbyDrop(player,scene,hotspots,true)||player;
  state.setCnt('spade_floor_x_'+room,Math.round(pos.x));
  state.setCnt('spade_floor_y_'+room,Math.round(pos.y));
}

export function craterSpade(state,object){
  const item=positionPossessionDrop(state,object,'spade_floor');
  return {...item,radius:16,physicalHint:'拾起铲子',
    pointerShape:{kind:'ellipse',x:item.x,y:item.y-3,rx:13,ry:6,priority:3}};
}

// The wash narrows to the right of the northern arrival. Ease a straight
// uphill input into its centre before the left rock face cuts across it.
export function craterNorthBend(x,y){
  if(x<276 || x>310 || y<96 || y>130)return 0;
  return Math.max(-.9,Math.min(.9,(296-x)/Math.max(1,y-102)));
}

// Entering from the tower, the first bend runs down to the southeast.
// Only guide an inward horizontal step. Leave up, left and all diagonals
// available for the two independent exits on the left.
export function craterSlope(x,y,dx){
  // At the other end of the rim, the eastern gully curves up past a ledge.
  if(dx>0 && x>=420 && x<452 && y>=120 && y<=148)
    return Math.max(-1,Math.min(.4,(129-y)/Math.max(1,446-x)));
  if(dx<=0||x<37||x>=82||y>=160)return 0;
  if(y<132)return 0;
  return x<57 ? .98 : .45;
}

// Both western arrivals are closer to the west sensor than the NW one.
// Show the road at the player's feet until the junction, without changing
// the collision area or introducing a travel lock on reload.
export function craterReturnMarker(scene,player){
  // A leftward step on the lower arm commits west. Only preserve the
  // arrival sign at the fork while facing into the scene.
  if(player.face==='left' && player.x<68 && player.y>=136 && player.y<=165)return 'w';
  if(player.face==='up' && player.x>=31 && player.x<68 && player.y>=110 && player.y<150)return 'nw';
  for(const from of ['base_of_tower','south_of_tower']){
    const {x,y,entrance}=scene.sourceArrivals[from];
    if(Math.hypot(player.x-x,player.y-y)<10)return entrance;
  }
  return null;
}
