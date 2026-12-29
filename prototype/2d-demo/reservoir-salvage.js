import {ITEMS} from '../js/data/items.js';
import {pickupTooHeavy} from './item-mass.js';

// The order matters when a later object would put the swimmer over the limit.
// Worn items and pocket contents never enter the list. Some older routes
// still carry the paper from the park. Never create it after the flight.
export const salvageNames={cage:'birdcage',dead_lemming:'dead lemming',binoculars:'pair of binoculars',
  watch:'wristwatch',spade:'spade',splinter:'splinter',shroud:'burial shroud',
  bandage:'bandage',paperback:'book',slip:'slip of cardboard',ruby:'ruby',screwdriver:'screwdriver',credit_card:'credit card',paper_bird:'paper bird'};
export const bandageDescription="It's a broad strip of gray cloth.\n\n这是一条宽宽的灰布。";
const order=Object.keys(salvageNames);
const aliases=new Map([['piece of paper','paper_bird'],['纸片','paper_bird']]);
for(const id of order){
  if(id==='dead_lemming'||id==='paperback'||id==='slip')continue; // Opening the cage / reaching in has its own rules.
  for(const word of [...ITEMS[id].aliases,salvageNames[id]])aliases.set(word,id);
}

function available(s,id){
  if(s.inRoom(id))return true;
  return id==='dead_lemming'&&s.itemAt(id)==='cage'&&s.hasFlag('cottage_cage_open')&&
    (s.inRoom('cage')||s.carrying('cage'));
}

// A direct sweep enumerates the open book before lifting it. A later
// sweep must never reach back into a book already in the swimmer's hands.
export function submergedCargo(s){
  const targets=order.filter(id=>available(s,id));
  const inside=s.inRoom('paperback')&&s.itemAt('slip')==='paperback';
  if(inside&&s.hasFlag('paperback_open'))targets.push('slip');
  const rank=id=>{
    const recent=s.cnt('silt_drop_'+id);
    if(recent)return -recent-2;
    if(inside&&(id==='paperback'||id==='slip'))return -1;
    if(id==='paperback'&&s.hasFlag('silt_book_opened'))return -1;
    return 0;
  };
  return targets.sort((a,b)=>rank(a)-rank(b));
}
export const hasSubmergedCargo=s=>order.some(id=>available(s,id));

export function noteSinking(s,id){
  if(id==='paperback')s.clearFlag('silt_book_opened');
  s.setCnt('silt_drop_'+id,s.turns+1);
}

// A closed cage still carries its contents. Wearing the glasses, leaving
// a tool behind or changing the shroud can change the last successful pickup.
export function cargoTooHeavy(s,id){
  return s.carryCount()>=8||pickupTooHeavy(s,id);
}

export function recoverBinoculars(s){
  s.take('binoculars');
  if(!s.hasFlag('scored_binoculars')){
    s.addScore(1);
    s.setFlag('scored_binoculars');
  }
}

function retrieve(s,id,batch,names=salvageNames){
  const sheet=id==='paper_bird'&&s.hasFlag('bird_unfolded');
  const noun=sheet?'piece of paper':names[id],label=sheet?'纸片':id==='paperback'?'平装书':id==='slip'?'硬纸书签':ITEMS[id]?.cn??'溺死的旅鼠';
  if(s.carrying(id)){
    return ["You're already holding the "+noun+'.','你已经拿着'+label+'了。'];
  }
  const full=s.carryCount()>=8;
  const heavy=cargoTooHeavy(s,id);
  if(!heavy){
    if(id==='binoculars'&&s.room==='underwater')recoverBinoculars(s);
    else s.take(id);
    if(s.cnt('silt_drop_'+id))s.setCnt('silt_drop_'+id,0);
    if(id==='paperback'){
      s.setFlag('paperback_moved');
      s.clearFlag('silt_book_opened');
    }
    if(id==='slip'&&!s.hasFlag('paperback_bookmark_scored')){
      s.setFlag('paperback_bookmark_scored');
      s.addScore(1);
    }
  }
  const brief=batch||sheet||s.room==='edge_reservoir'||['watch','credit_card','shroud','screwdriver'].includes(id);
  const en=full?"You're holding too much already.":heavy?'Your load is too heavy.':brief?'Taken.':'You pick up the '+noun+'.';
  const cn=full?'你拿不下更多东西了。':heavy?'负重太大，拿不动了。':batch?'已拿起。':'你拾起了'+(id==='binoculars'?'那副':'')+label+'。';
  return batch?['The '+noun+': '+en,label+' · '+cn]:[en,cn];
}

export function collectCargo(s,eng,targets,batch,names){
  const lines=targets.map(id=>retrieve(s,id,batch,names));
  eng.print(lines.map(([en])=>en).join(' ')+'\n\n'+lines.map(([,cn])=>cn).join(' '));
}

export function handleSalvage(s,eng,cmd){
  if(s.room!=='underwater'||cmd.noun2)return false;
  if(cmd.verb==='examine'&&aliases.get(cmd.noun)==='bandage'&&(s.inRoom('bandage')||s.has('bandage'))){
    eng.print(bandageDescription);return true;
  }
  if(cmd.verb!=='take')return false;
  if(cmd.noun==='all'||cmd.noun==='全部'){
    const targets=submergedCargo(s);
    if(!targets.length)eng.print('[To what are you referring?]\n\n[你指的是什么？]');
    else collectCargo(s,eng,targets,true);
    return true;
  }
  const id=aliases.get(cmd.noun);
  if(!id||(!s.carrying(id)&&!s.inRoom(id)))return false;
  eng.print(retrieve(s,id,false).join('\n\n'));
  return true;
}
