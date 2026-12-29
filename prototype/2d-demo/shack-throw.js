import {shackDoorOpen} from './shack-door.js';
import {crownRuby,rubyBeyondReach} from './islet-ruby.js';
import {isletDoorView} from './islet-shadow.js';
import {BOOKMARK_ID,PAPERBACK_ID,ITEMS,handlePaperback,unavailablePaperback} from './exploration-items.js';
import {pickupTooHeavy} from './item-mass.js';

export function isletParcelDoor(state){
  return state?.room==='islet'&&!isletDoorView(state).legacy;
}

const names=new Map([
  ['book',PAPERBACK_ID],['paperback',PAPERBACK_ID],['paperback book',PAPERBACK_ID],
  ['书',PAPERBACK_ID],['平装书',PAPERBACK_ID],
  ['bookmark',BOOKMARK_ID],['slip',BOOKMARK_ID],['slip of cardboard',BOOKMARK_ID],
  ['书签',BOOKMARK_ID],['夹页',BOOKMARK_ID],['硬纸片',BOOKMARK_ID],
]);

const parcels=['bandage','spade','splinter'];
const parcelNames=new Map(parcels.flatMap(id=>ITEMS[id].aliases.map(name=>[name,id])));
parcelNames.set('发光木片','splinter');
parcelNames.set('铁锹','spade');
const parcelCounter=id=>'islet_throw_'+id;
const floorCounter=id=>'shack_floor_drop_'+id;
const missing=reply=>({type:'simple',verb:'tower_missing',reply});
const notHolding="You're not holding that.\n\n你手里没有那个东西。";

export function parseShackInspection(s,input){
  if(s?.room!=='shack')return null;
  if(/^(?:(?:examine|x|look at|search) (?:the )?(?:floor|ground)|(?:查看|观察|察看|搜查|搜索|搜寻)(?:地板|地面))$/.test(input))
    return {type:'simple',verb:'shack_floor'};
  if(['look down','低头看','往下看','向下看'].includes(input))
    return {type:'simple',verb:'tower_view',reply:"Little can be seen from where you're standing.\n\n你站的地方看不清什么。"};
  if(/^(?:turn (?:the |a )?pages?|(?:search|look inside) (?:the )?(?:book|paperback(?: book)?)|翻(?:一)?页|翻书页|翻找(?:平装)?书|查看(?:平装)?书内)$/.test(input))
    return {type:'simple',verb:'read',noun:'book'};
  return null;
}

export function shackFloorItems(s){
  if(s.room!=='shack')return [];
  const ids=Object.keys(s.itemLoc).filter(id=>s.itemLoc[id]==='shack'&&ITEMS[id]&&!ITEMS[id].fixed);
  const order=id=>s.counters?.[floorCounter(id)]||0;
  // Older saves record the incoming parcels. The book starts above them
  // and a card already loose on the floor has fallen out more recently.
  const originalOrder=id=>id===BOOKMARK_ID?2:id===PAPERBACK_ID?1:0;
  return ids.sort((a,b)=>order(b)-order(a)||originalOrder(b)-originalOrder(a)||
    (s.counters?.[parcelCounter(b)]||0)-(s.counters?.[parcelCounter(a)]||0));
}

export function noteShackDrops(s,previous){
  if(s.room!=='shack'||!previous)return;
  for(const id of s.roomItems())if(!previous.has(id))s.setCnt(floorCounter(id),s.turns+1);
}

export function shackFloorDescription(s){
  const ids=shackFloorItems(s),en=[],cn=[];
  for(const id of ids){
    const name=id===BOOKMARK_ID?'slip of cardboard':id==='paper_bird'&&s.hasFlag('bird_unfolded')?'piece of paper':ITEMS[id].aliases[0];
    const lit=id==='splinter'||id==='lantern'&&s.hasFlag('lantern_on');
    en.push((/^[aeiou]/i.test(name)?'an ':'a ')+name+(lit?' (providing light)':''));
    cn.push(ITEMS[id].cn+(lit?'（发着光）':''));
  }
  if(!ids.length)return 'You see nothing unusual on the floor.\n\n地板上没有什么特别的。';
  const last=en.pop();
  return 'You see '+(en.length?en.join(', ')+' and ':'')+last+' on the floor.\n\n地板上有'+cn.join('、')+'。';
}

function parcelNotHeld(s,id){
  if(s.has(id))return null;
  return s.inRoom(id)?"You're not holding a "+id+".\n\n你手里没有"+ITEMS[id].cn+"。":notHolding;
}

// A card still tucked in a book in hand can be tossed separately. It
// never goes through a scored pickup on its way out of the cover.
function notHeld(s,id){
  if(s.carrying(id)||s.inPocket(id)||
      (id===BOOKMARK_ID&&s.itemAt(id)===PAPERBACK_ID&&s.carrying(PAPERBACK_ID)))return null;
  if(unavailablePaperback(s,{itemId:id,verb:'examine'}))
    return "You're not holding that.\n\n你手里没有那个东西。";
  return id===PAPERBACK_ID?"You're not holding a book.\n\n你手里没有书。":
    "You're not holding a slip of cardboard.\n\n你手里没有硬纸片。";
}

export function parseDoorThrow(s,text){
  const island=isletParcelDoor(s);
  if(!island&&s?.room!=='shack')return null;
  const words=text.replace(/\bthe /g,'');
  const match=/^throw (.+) (?:through|at) (?:white )?door$/.exec(words)
    ||/^put (.+) in (?:white )?door$/.exec(words)
    ||/^(?:把|将)?(.+?)(?:扔|投|掷|丢|放)(?:过|向|进)(?:白门|门)$/.exec(words)
    ||/^(?:向|往)(?:白门|门)(?:扔|投|掷)(.+)$/.exec(words);
  const itemId=match&&(parcelNames.get(match[1])||(!island&&names.get(match[1])));
  if(!itemId)return null;
  const reply=parcels.includes(itemId)?parcelNotHeld(s,itemId):notHeld(s,itemId);
  return reply?missing(reply):{type:'simple',verb:'door_throw',itemId};
}

export function handleDoorThrow(s,e,cmd){
  const id=cmd.itemId;
  if(cmd.verb!=='door_throw')return false;
  const island=isletParcelDoor(s);
  const paper=id===PAPERBACK_ID||id===BOOKMARK_ID,parcel=parcels.includes(id);
  if(!(island&&parcel)&&!(s.room==='shack'&&(paper||parcel)))return false;
  const refusal=parcel?parcelNotHeld(s,id):notHeld(s,id);
  if(refusal)e.print(refusal);
  else if(s.inPocket(id))e.print("You'll have to take it out of your pocket first.\n\n得先把它从口袋里拿出来。");
  else{
    const open=island?isletDoorView(s).open:shackDoorOpen(s),book=id===PAPERBACK_ID;
    if(parcel&&s.wearing(id))e.print('[taking off the bandage first]\n\n[你先解下了绷带。]');
    s.placeItem(id,open?(island?'shack':'beyond_shack_door'):s.room);
    if(parcel)s.setCnt(parcelCounter(id),s.turns+1);
    if(book)s.setFlag('paperback_moved');
    const en=parcel?'The '+id:book?'The book':'The slip of cardboard',cn=parcel?ITEMS[id].cn:book?'书':'硬纸片';
    e.print(open?en+' disappears through the open door.\n\n'+cn+'穿过敞开的门，消失了。':
      en+' strikes the closed door and lands at your feet.\n\n'+cn+'撞上关着的门，落在你脚边。');
  }
  return true;
}

export function parseParcelPickup(s,input){
  if(s?.room==='shack'&&s.inPocket('bandage')&&/^(?:remove (?:the )?bandage|取下绷带)$/.test(input))
    return {type:'simple',verb:'parcel_pickup',itemId:'bandage'};
  if(s?.inPocket('bandage')&&(isletParcelDoor(s)||s.chapter==='desert'||s.chapter==='ranch')&&
     /^(?:take (?:the )?bandage (?:from|out of) (?:my |your |the )?pocket|从口袋(?:里|中)?(?:拿出|取出)绷带)$/.test(input))
    return {type:'simple',verb:'parcel_pickup',itemId:'bandage'};
  if(!isletParcelDoor(s)&&s?.room!=='shack')return null;
  if(/^(?:take all|get all|全部拿起|全部拾取|拾起全部)$/.test(input))
    return {type:'simple',verb:'parcel_gather'};
  const words=input.replace(/\bthe /g,'');
  const take=/^(?:take |get |pick up |拿起|拾起|拾取|拿)(.+)$/.exec(words);
  const look=/^(?:examine |look at |x |查看|察看|观察)(.+)$/.exec(words);
  const pocket=/^put (.+) in (?:my |your )?pocket$/.exec(words)||/^(?:把|将)?(.+?)(?:放进|收进)口袋$/.exec(words);
  const id=parcelNames.get((take||look||pocket)?.[1]);
  if(!id)return null;
  if(pocket){
    const refusal=parcelNotHeld(s,id);
    return refusal?missing(refusal):{type:'simple',verb:'parcel_pocket',itemId:id};
  }
  if(!s.inRoom(id)&&!s.has(id))return missing("You can't see any "+id+" here.\n\n这里看不见"+ITEMS[id].cn+"。");
  if(take)return {type:'simple',verb:'parcel_pickup',itemId:id};
  return null;
}

function pickupRefusal(s,id){
  if(s.carryCount()>=8)return "You're holding too much already.\n\n你拿不下更多东西了。";
  if(pickupTooHeavy(s,id))return 'Your load is too heavy.\n\n负重太大，拿不动了。';
  return null;
}

export async function handleParcelPickup(s,e,cmd){
  const item=cmd.itemId;
  if(cmd.verb==='parcel_pocket'){
    if(s.inPocket(item))e.print('The '+item+' is already in your pocket.\n\n'+ITEMS[item].cn+'已经在你口袋里了。');
    else if(item!=='bandage')e.print('The '+item+' is too big to fit in your pocket.\n\n'+ITEMS[item].cn+'太大，放不进口袋。');
    else{
      if(s.wearing(item))e.print('[taking off the bandage first]\n\n[你先解下了绷带。]');
      s.toPocket(item);
      e.print('You put the bandage in your pocket.\n\n你把绷带放进口袋。');
    }
    return;
  }
  if(cmd.verb==='parcel_pickup'&&s.has(item)){
    if(s.inPocket(item)){
      const refusal=pickupRefusal(s,item);
      if(refusal){e.print(refusal);return;}
      s.take(item);e.print('You take the '+item+' out of your pocket.\n\n你从口袋里取出了'+ITEMS[item].cn+'。');
    }else e.print(s.wearing(item)?"You're already wearing the "+item+".\n\n你已经戴着"+ITEMS[item].cn+"了。":
      "You're already holding the "+item+".\n\n你手里已经拿着"+ITEMS[item].cn+"了。");
    return;
  }
  const bulk=cmd.verb==='parcel_gather';
  const priority=id=>id===PAPERBACK_ID?Infinity:s.cnt(parcelCounter(id));
  const floor=bulk?(s.room==='shack'?shackFloorItems(s):s.roomItems().filter(id=>ITEMS[id]&&!ITEMS[id].fixed)
    .sort((a,b)=>priority(b)-priority(a))):[cmd.itemId];
  if(!floor.length&&!crownRuby(s)){e.print('[To what are you referring?]\n\n[你指的是什么？]');return;}
  for(const id of floor){
    if(!s.inRoom(id))continue;
    const label=id===PAPERBACK_ID?'book':id===BOOKMARK_ID?'slip of cardboard':ITEMS[id].aliases[0];
    function report(line){
      if(!bulk||line.startsWith('[')){e.print(line);return;}
      const [en,cn]=line.split('\n\n');
      e.print('The '+label+': '+en+'\n\n'+ITEMS[id].cn+'：'+cn);
    }
    const refusal=pickupRefusal(s,id);
    if(refusal)report(refusal);
    else if(id===PAPERBACK_ID||id===BOOKMARK_ID)handlePaperback(s,{print:report},{itemId:id,verb:'take'});
    else if(parcels.includes(id)){
      s.take(id);
      report((!bulk&&s.room==='islet'?'You pick up the '+id+'.':'Taken.')+'\n\n你拾起了'+ITEMS[id].cn+'。');
    }else await e._handleAction({type:'simple',verb:'take',noun:ITEMS[id].aliases[0]});
  }
  if(bulk&&crownRuby(s)){
    const [en,cn]=rubyBeyondReach.split('\n\n');
    e.print('The ruby: '+en+'\n\n红宝石：'+cn);
  }
}
