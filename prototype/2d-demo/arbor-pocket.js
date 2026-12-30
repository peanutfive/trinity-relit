import {ITEMS} from '../js/data/items.js';
import {pickupTooHeavy} from './item-mass.js';
import {hedgeLane} from './wabe-reflection.js';
import {marks} from './arbor-ground.js';

const small=['silver_coin','bandage'];
const name=id=>ITEMS[id].aliases[0];
export function pocketTrail(s){
  return s.chapter==='wabe'&&(hedgeLane(s.room)||
    ['trellises','arboretum','bottom_of_stairs','the_river'].includes(s.room));
}
export function trailPocketControl(s,id){
  if(!small.includes(id)||s.chapter!=='wabe')return false;
  return s.inPocket(id)||pocketTrail(s)&&s.has(id);
}

// Do not turn an object on the ground into an implicit pickup. Drawing
// something from a pocket, wearing it and giving it are distinct actions.
export function readTrailPocket(s,text){
  if(s.chapter!=='wabe')return;
  const put=/^put (.+) in (?:my |your )?pocket$/.exec(text)||/^(?:把|将)?(.+?)(?:放进|收进)口袋$/.exec(text);
  const draw=/^(?:take|get) (.+?)(?: (?:from|out of) (?:my |your |the )?pocket)?$/.exec(text)||
    /^(?:从口袋[里中]?)?(?:取出|拿出|拿起|拿)(.+)$/.exec(text);
  const drop=/^(?:drop |放下)(.+)$/.exec(text);
  const wear=/^(?:wear |戴上|缠上)(.+)$/.exec(text);
  const match=put||draw||drop||wear;
  if(!match)return;
  const noun=match[1].replace(/^the /,'');
  const id=marks.find(k=>ITEMS[k].aliases.includes(noun));
  if(!id)return;
  const cmd={type:'simple',verb:'trail_pocket',id};
  if(put&&pocketTrail(s)){
    if(s.has(id))return {...cmd,mode:'pack'};
    if(s.inRoom(id))return {...cmd,mode:'missing'};
  }
  if(!small.includes(id)||!s.inPocket(id))return;
  if(draw||drop)return {...cmd,mode:draw?'take':'drop'};
  if(wear&&id==='bandage')return {...cmd,mode:'wear'};
}

export function handleTrailPocket(s,e,{id,mode}){
  const en=name(id),cn=ITEMS[id].cn;
  if(mode==='missing')return e.print("You're not holding a "+en+'.\n\n你手里没有'+cn+'。');
  if(mode==='drop')return e.print("You'll have to take it out of your pocket first.\n\n得先把它从口袋里拿出来。");
  if(mode==='pack'){
    if(s.inPocket(id))return e.print('The '+en+' is already in your pocket.\n\n'+cn+'已经在你口袋里了。');
    if(!small.includes(id))return e.print('The '+en+' is too big to fit in your pocket.\n\n'+cn+'太大，放不进口袋。');
    if(s.wearing(id))e.print('[taking off the bandage first]\n\n[先解下绷带]');
    s.toPocket(id);
    return e.print('You put the '+en+' in your pocket.\n\n你把'+cn+'放进口袋。');
  }
  // The traveller already carries the contents of the pocket. Retrieving
  // the cloth needs a free hand, but only lifting it off the path tests mass.
  if(mode==='wear'&&s.carryCount()>=8)
    return e.print("You'd have to take the bandage out of your pocket first.\n\n你得先把绷带从口袋里拿出来。");
  if(s.carryCount()>=8)return e.print("You're holding too much already.\n\n你拿不下更多东西了。");
  if(mode==='wear'){
    e.print('[taking the bandage out of your pocket first]\n\n[先从口袋里取出绷带]');
    s.wear(id);
    return e.print('You put on the bandage.\n\n你把绷带缠在头上。');
  }
  s.take(id);
  return e.print('You take the '+en+' out of your pocket.\n\n你从口袋里取出了'+cn+'。');
}

export function trailPacking(s){
  // The coin frees a hand but carries no weight. Only suggest it when
  // the hand limit, rather than the weight of the parcel, is the problem.
  return small.filter(id=>s.carrying(id)&&(id!=='silver_coin'||s.carryCount()>=8)).map(id=>({
    id,label:ITEMS[id].cn+'放进口袋',command:'put '+name(id)+' in pocket'
  }));
}

export function trailBlocked(s,input){
  if(input==='give silver coin to oarsman'&&s.inPocket('silver_coin'))return s.carryCount()>=8;
  const pick=readTrailPocket(s,input);
  if(pick&&['take','wear'].includes(pick.mode))return s.carryCount()>=8;
  return hedgeLane(s.room)&&marks.some(id=>s.inRoom(id)&&
    (input==='take all'||input==='take '+name(id))&&(s.carryCount()>=8||pickupTooHeavy(s,id)));
}
