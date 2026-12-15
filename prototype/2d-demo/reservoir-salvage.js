import {ITEMS} from '../js/data/items.js';

// The order matters when a later object would put the swimmer over the limit.
// Only these loose objects and the accessible contents of the cage have been
// verified together. Other items keep their own individual interactions.
const names={cage:'birdcage',dead_lemming:'dead lemming',binoculars:'pair of binoculars',
  spade:'spade',splinter:'splinter',bandage:'bandage',ruby:'ruby'};
export const bandageDescription="It's a broad strip of gray cloth.\n\n这是一条宽宽的灰布。";
const order=Object.keys(names);
const aliases=new Map();
for(const id of order){
  if(id==='dead_lemming')continue; // Opening the cage / reaching in has its own rules.
  for(const word of [...ITEMS[id].aliases,names[id]])aliases.set(word,id);
}

function available(s,id){
  if(s.inRoom(id))return true;
  return id==='dead_lemming'&&s.itemAt(id)==='cage'&&s.hasFlag('cottage_cage_open')&&
    (s.inRoom('cage')||s.carrying('cage'));
}

export const hasSubmergedCargo=s=>order.some(id=>available(s,id));

// Tested with every subset of the six recoverable objects, including the
// last item changing order. Worn binoculars and an empty cage free capacity.
export function cargoTooHeavy(s,id){
  const held=key=>id===key||s.carrying(key);
  return s.carryCount()>=8||(
    held('cage')&&(s.itemAt('dead_lemming')==='cage'||held('dead_lemming'))&&
    held('binoculars')&&held('spade')&&held('splinter')&&(held('bandage')||held('ruby'))
  );
}

export function recoverBinoculars(s){
  s.take('binoculars');
  if(!s.hasFlag('scored_binoculars')){
    s.addScore(1);
    s.setFlag('scored_binoculars');
  }
}

function retrieve(s,id,batch){
  const noun=names[id],label=ITEMS[id]?.cn??'溺死的旅鼠';
  if(s.carrying(id)){
    return ["You're already holding the "+noun+'.','你已经拿着'+label+'了。'];
  }
  const heavy=cargoTooHeavy(s,id);
  if(!heavy){
    if(id==='binoculars')recoverBinoculars(s);
    else s.take(id);
  }
  const en=heavy?'Your load is too heavy.':batch?'Taken.':'You pick up the '+noun+'.';
  const cn=heavy?'负重太大，拿不动了。':batch?'已拿起。':'你拾起了'+(id==='binoculars'?'那副':'')+label+'。';
  return batch?['The '+noun+': '+en,label+' · '+cn]:[en,cn];
}

export function handleSalvage(s,eng,cmd){
  if(s.room!=='underwater'||cmd.noun2)return false;
  if(cmd.verb==='examine'&&aliases.get(cmd.noun)==='bandage'&&(s.inRoom('bandage')||s.has('bandage'))){
    eng.print(bandageDescription);return true;
  }
  if(cmd.verb!=='take')return false;
  if(cmd.noun==='all'||cmd.noun==='全部'){
    const targets=order.filter(id=>available(s,id));
    if(!targets.length)eng.print('[To what are you referring?]\n\n[你指的是什么？]');
    else{
      const lines=targets.map(id=>retrieve(s,id,true));
      eng.print(lines.map(([en])=>en).join(' ')+'\n\n'+lines.map(([,cn])=>cn).join(' '));
    }
    return true;
  }
  const id=aliases.get(cmd.noun);
  if(!id||(!s.carrying(id)&&!s.inRoom(id)))return false;
  eng.print(retrieve(s,id,false).join('\n\n'));
  return true;
}
