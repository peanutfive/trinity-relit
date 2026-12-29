import {surfaceFloor,beforeSurfaceAction,noteSurfaceAction} from './bathroom-objects.js';
import {keyRoad,roadrunnerView,carriedByRoadrunner} from './roadrunner-story.js';
import {pickupTooHeavy} from './item-mass.js';
import {sawCase,shelterView} from './shed-optics.js';

export const steelKey='key_padlock';
const shed='tower_roadside_shed',delivered='shelter_key_delivered',collected='shelter_key_collected';
const roads=[shed,'tower_far_south_highway','tower_south_highway','south_of_tower','base_of_tower'];
export const onKeyRoute=s=>roads.includes(s.room);
const bil=(en,cn)=>en+'\n\n'+cn;
export const steelDescription=bil("You don't see anything unusual about the steel key.",'这把钢钥匙看起来没什么特别的。');
const close=bil("You couldn't do that from where you're standing.",'你离得太远，没法这么做。');
const missing=bil("You can't see any key here.",'这里看不到钥匙。');
const puzzled=bil('The roadrunner looks perplexed.','走鹃一脸困惑。');
const lens=bil('[looking through the pair of binoculars]','[透过双筒望远镜看去]');
const canFetch=s=>s.hasFlag(sawCase)&&!s.itemAt(steelKey)&&!s.hasFlag(delivered)&&
  roadrunnerView(s).visible;

const cargoNames={paperback:['book','平装书'],slip:['slip of cardboard','硬纸书签'],
  bandage:['bandage','绷带'],ruby:['ruby','红宝石'],
  credit_card:['credit card','信用卡'],dead_lemming:['dead lemming','溺死的旅鼠']};
export function shedParcel(s,id){
  return s.room===shed && Object.hasOwn(cargoNames,id) && s.hasFlag(delivered) && s.inRoom(id);
}
// Don't silently collect unrelated items that the player stashed here.
function shedCollection(s){
  if(s.room!==shed||!s.inRoom(steelKey)||!s.hasFlag(delivered))return [];
  const loose=s.roomItems();
  const others=loose.filter(id=>id!==steelKey);
  if(others.length>1&&!others.every(id=>id==='paperback'||id==='slip'))return [];
  if(!others.every(id=>shedParcel(s,id)))return [];
  // Older saves have no placement ranks. The first exchange always left
  // the previous cargo first. An open book exposes the bookmark after it.
  const items=surfaceFloor(s,[...others,steelKey]);
  if(s.itemAt('slip')==='paperback'&&s.hasFlag('paperback_open')){
    if(s.inRoom('paperback'))items.splice(items.indexOf('paperback')+1,0,'slip');
    else if(carriedByRoadrunner(s)==='paperback')items.push('slip');
  }
  return items.length>1?items:[];
}
export function shedPair(s){
  return shedCollection(s).find(id=>id!==steelKey);
}

export function keyChoices(s,input){
  if(s.room!==shed||s.dead||!canFetch(s)||![shelterView,'examine steel key'].includes(input))return [];
  const choices=[
    {id:'shed-key-point',label:'指给它看',command:'point at key'},
    {id:'shed-key-ask',label:'轻声请它帮忙',command:'ask roadrunner for key'},
  ];
  if(input===shelterView)choices.unshift({id:'shed-key-look',label:'细看钥匙',command:'examine steel key'});
  return choices;
}
// After the one-time trip to the shelter the same key is an ordinary
// possession. All further hand-offs use the companion's existing rules.
function localKeyAction(s,key){
  const noun=steelKey,carried=carriedByRoadrunner(s)===noun;
  if(!keyRoad(s)||(!carried&&!s.inRoom(noun)&&!s.has(noun)))return null;
  if(['take all','get all','全部拿起','拿全部'].includes(key)){
    if(s.inRoom(noun)&&!shedPair(s)&&s.roomItems().length===1)return {type:'simple',verb:'shed_key',noun,action:'single'};
    if(carried&&!s.roomItems().length)return {type:'simple',verb:'shed_key',noun,action:'empty'};
  }
  if(carried&&/^(?:(?:roadrunner|bird), *drop key|走鹃[，,] *放下钥匙)$/.test(key))
    return {type:'simple',verb:'ranch_request',noun,action:'ask'};
  if(/^(?:(?:give|offer) key to (?:roadrunner|bird)|(?:把)?钥匙(?:递给|给)走鹃)$/.test(key))
    return {type:'compound',verb:'ranch_offer',noun,noun2:'roadrunner'};
  if(carried&&/^(?:(?:take|get) key(?: from (?:roadrunner|bird))?|(?:从走鹃(?:喙中|嘴里))?(?:取回|拿回|拿起|拿)钥匙)$/.test(key))
    return {type:'simple',verb:'ranch_reclaim',noun,explicit:true};
  const order=/^(?:(?:roadrunner|bird), *(?:take|get) key|走鹃[，,] *(?:拿|叼取)钥匙)$/.test(key);
  if(order||/^(?:ask (?:roadrunner|bird) for key|向走鹃(?:要|索要|索回|要回)钥匙)$/.test(key))
    return {type:'simple',verb:'ranch_request',noun,action:order?'order':'ask'};
  if(['point at key','point to key','指向钥匙'].includes(key))
    return {type:'simple',verb:'ranch_gesture',noun,action:'point'};
  return null;
}
export function parseShedKey(s,text){
  if(!onKeyRoute(s))return null;
  if(s.room!==shed&&!s.has(steelKey)&&!s.inRoom(steelKey)&&carriedByRoadrunner(s)!==steelKey)return null;
  const key=text.replace(/\b(?:the|your) /g,'').replace(/\bsteel key\b/,'key').replace('钢钥匙','钥匙');
  const local=localKeyAction(s,key);
  if(local)return local;
  if(s.room===shed){
    if(['take all','get all','全部拿起','拿全部'].includes(key)&&shedPair(s))
      return {type:'simple',verb:'shed_key',action:'pair',noun:steelKey};
    for(const [id,[name,cn]] of Object.entries(cargoNames)){
      if(shedParcel(s,id)&&['take '+name,'get '+name,'拿起'+cn].includes(key))
        return {type:'simple',verb:'shed_key',action:'parcel',noun:id};
    }
  }
  const actions={
    'ask roadrunner for key':'ask','roadrunner, take key':'ask','向走鹃要钥匙':'ask',
    'point at key':'point','指向钥匙':'point',
    'examine key':'inspect','look at key':'inspect','查看钥匙':'inspect',
    'take key':'take','get key':'take','拿起钥匙':'take',
    'drop key':'drop','放下钥匙':'drop',
    'put key in pocket':'pocket','把钥匙放进口袋':'pocket',
    'take key from pocket':'take','从口袋取出钥匙':'take',
  };
  if(!Object.hasOwn(actions,key))return null;
  if(s.room!==shed&&['ask','point'].includes(actions[key]))return null;
  return {type:'simple',verb:'shed_key',action:actions[key],noun:steelKey};
}
function award(s,e,n){
  s.addScore(n);
  const amount=n===1?'1 point':'3 points';
  e.print(bil('[Your score just went up by '+amount+'. The total is now '+s.score+' out of 100.]',
    '[你得了'+n+'分，现在共'+s.score+'分，满分100分。]'));
}
function deliver(s,e){
  const old=carriedByRoadrunner(s);
  if(old)s.drop(old);
  s.setFlag(delivered);s.moveItem(steelKey,shed);
  const [name,cn]=old?cargoNames[old]:[];
  e.print(bil('The roadrunner '+(old?'drops the '+name+' and ':'')+'nods brightly. You hold your breath as a gray torpedo scoots under the jeeps and disappears into the shelter. The busy technicians fail to notice the fearless creature plucking the key from its padlock. Triumphantly, the roadrunner prances back to your side and deposits the key at your feet.',
    '走鹃'+(old?'放下'+cn+'，':'')+'欢快地点点头。你屏住呼吸。只见一道灰影钻过吉普车底，消失在掩体里。忙碌的技术员们丝毫没察觉，这大胆的小家伙已经从挂锁上拔下了钥匙。走鹃得意地蹦回你身旁，把钥匙放在你脚边。'));
  award(s,e,3);
}
// Speaking never advances the clock. Pointing at the same object does.
export function freeShedKey(s,e,cmd){
  if(cmd.verb!=='shed_key')return false;
  if(cmd.action==='ask'){
    if(canFetch(s)){
      const before=beforeSurfaceAction(s);
      deliver(s,e);
      noteSurfaceAction(before,s,cmd);
    }
    else e.print(puzzled);
    return true;
  }
  if(!s.hasFlag(sawCase)&&!s.has(steelKey)&&!s.inRoom(steelKey)){
    e.print(missing);return true;
  }
  if(cmd.action==='pocket'&&!s.has(steelKey)){
    e.print(bil("You're not holding a steel key.",'你手里没有钢钥匙。'));return true;
  }
  return false;
}
function pickUp(s,e,id,together=false){
  const key=id===steelKey;
  const [name,cn]=key?['steel key','钢钥匙']:cargoNames[id];
  if(pickupTooHeavy(s,id)){
    e.print(bil((together?'The '+name+': ':'')+'Your load is too heavy.','负重太大，拿不动'+cn+'了。'));
    return false;
  }
  if(s.carryCount()>=8){
    e.print(bil((together?'The '+name+': ':'')+"You're holding too much already.",'你手里已经拿了太多东西。'));
    return false;
  }
  if(s.inPocket(id)){
    s.take(id);
    e.print(bil('You take the steel key out of your pocket.','你从口袋里取出了钢钥匙。'));
    return true;
  }
  s.take(id);
  const line=together?'The '+name+': Taken.':key&&s.room===shed?'You pick up the steel key.':'Taken.';
  e.print(bil(line,'你拾起了'+cn+'。'));
  if(id==='slip'&&!s.hasFlag('paperback_bookmark_scored')){
    s.setFlag('paperback_bookmark_scored');award(s,e,1);
  }
  if(key&&!s.hasFlag(collected)){s.setFlag(collected);award(s,e,1);}
  return true;
}

export function handleShedKey(s,e,cmd){
  if(cmd.verb!=='shed_key')return false;
  if(cmd.action==='empty')e.print(bil('[To what are you referring?]','[你指的是什么？]'));
  else if(cmd.action==='single')pickUp(s,e,steelKey,true);
  else if(cmd.action==='parcel'){
    if(shedParcel(s,cmd.noun))pickUp(s,e,cmd.noun);
  }else if(cmd.action==='pair'){
    for(const id of shedCollection(s))if(!pickUp(s,e,id,true))break;
  }else if(cmd.action==='pocket'){
    if(s.inPocket(steelKey))e.print(bil('The steel key is already in your pocket.','钢钥匙已经在你口袋里了。'));
    else{s.toPocket(steelKey);e.print(bil('You put the steel key in your pocket.','你把钢钥匙放进口袋。'));}
  }else if(s.inPocket(steelKey)){
    if(cmd.action==='take'){
      pickUp(s,e,steelKey);
    }else e.print(bil("You'll have to take it out of your pocket first.",'得先把它从口袋里拿出来。'));
  }else if(cmd.action==='take'&&s.carrying(steelKey)){
    e.print(bil("You're already holding the steel key.",'你已经拿着钢钥匙了。'));
  }else if(cmd.action==='point'&&canFetch(s)){
    e.print(lens);deliver(s,e);
  }else if(cmd.action==='inspect'&&canFetch(s)){
    e.print(lens);
    e.print(bil("The steel key is in the padlock dangling from the open box's lid.",'敞开的箱盖上垂着一把挂锁，钢钥匙就插在锁上。'));
  }else if(cmd.action==='take'&&s.inRoom(steelKey)){
    pickUp(s,e,steelKey);
  }else if(cmd.action==='drop'&&s.carrying(steelKey)){
    s.drop(steelKey);
    const line=s.room===shed?'You put down the steel key.':s.room==='tower_far_south_highway'?'You drop the steel key.':'Dropped.';
    e.print(bil(line,'你放下了钢钥匙。'));
  }else if(cmd.action==='inspect'&&(s.has(steelKey)||s.inRoom(steelKey)||carriedByRoadrunner(s)===steelKey))e.print(steelDescription);
  else e.print(close);
  return true;
}
