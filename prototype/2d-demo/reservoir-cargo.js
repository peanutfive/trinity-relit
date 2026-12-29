import {ITEMS} from './exploration-items.js';
import {bandageDescription,collectCargo,salvageNames,noteSinking} from './reservoir-salvage.js';

const rim='edge_reservoir',pool='reservoir',bottom='underwater';
const banks=new Set(['north_reservoir','south_reservoir','under_windmill']);
const cargo=['splinter','screwdriver','spade','bandage','ruby','watch','shroud','credit_card'];
const wetCargo=[...cargo,'paperback','slip'];
const aliases=new Map(wetCargo.flatMap(id=>[...ITEMS[id].aliases,salvageNames[id]].map(key=>[key,id])));
const views={
  bandage:bandageDescription,
  spade:'It looks sturdy enough.\n\n这把铲子看上去挺结实。',
  ruby:'Its finely cut edges sparkle with crimson fire.\n\n精细切割的棱角闪烁着深红色的火光。',
  credit_card:'The credit card is embossed with the usual codes. It expires tomorrow.\n\n信用卡上压印着常见的号码，明天就到期了。',
  shroud:'The burial shroud is gray and tattered.\n\n裹尸布灰扑扑的，已经破烂不堪。',
  splinter:'The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.\n\n木片大约一英尺长，边缘闪烁着腐朽的幽微磷光。',
};

// Only a deliberately selected hand item changes the water target. The stair
// and the open lip remain separate, even if the traveller has selected cargo.
export function cargoAtWater(s,id){
  if(!wetCargo.includes(id)||!s.carrying(id)||!(banks.has(s.room)||s.room===rim||s.room===pool))return null;
  return {label:'把'+ITEMS[id].cn+'放入水中',command:'put '+ITEMS[id].aliases[0]+' in water'};
}

export function parseWaterCargo(s,input){
  const edge=s.room===rim,wet=s.room===pool||s.room===bottom;
  if(!edge&&!wet&&!banks.has(s.room))return null;
  const command=(method,noun)=>({type:'simple',verb:'water_cargo',method,noun});
  const t=input.replace(/\bthe /g,'');
  const toss=/^(put|throw|drop) (.+) (?:in|into) (?:water|reservoir)$/.exec(t);
  const cn=/^(?:把|将)?(.+?)(放|扔|丢|投|抛)(?:入|进)(?:池水|水中|水里|水|水库|蓄水池)$/.exec(t);
  if(toss||cn){
    const id=aliases.get(toss?.[2]||cn[1]);
    if(!id||!s.has(id))return null;
    return command(toss?toss[1]==='throw'?'throw':'put':cn[2]==='放'?'put':'throw',id);
  }
  if(!edge&&!wet)return null;
  if(edge&&['take all','拿全部','全部拿起'].includes(t)){
    const ids=s.roomItems();
    if(ids.length&&ids.every(id=>cargo.includes(id)))return command('all','all');
  }
  const match=/^(drop|take|get|examine|look at|x) (.+)$/.exec(t)||/^(放下|拿起|拿|查看|观察)(.+)$/.exec(t);
  if(!match)return null;
  const id=aliases.get(match[2]);
  if(!id)return null;
  if(['drop','放下'].includes(match[1]))return s.has(id)?command('drop',id):null;
  if(!edge||!cargo.includes(id)||!s.inRoom(id))return null;
  if(['take','get','拿起','拿'].includes(match[1]))return command('take',id);
  return views[id]?command('view',id):null;
}

export function handleWaterCargo(s,eng,{verb,method,noun:id}){
  if(verb!=='water_cargo')return false;
  if(method==='view'){eng.print(views[id]);return true;}
  if(method==='all'||method==='take'){
    collectCargo(s,eng,method==='all'?s.roomItems():[id],method==='all');
    return true;
  }
  if(s.inPocket(id)){
    eng.print("You'll have to take it out of your pocket first.\n\n得先从口袋里拿出来。");return true;
  }
  const name=salvageNames[id],label=ITEMS[id].cn;
  const say=(en,cn)=>eng.print(en+'\n\n'+cn);
  if(s.wearing(id))say('[taking off the '+name+' first]','[你先'+(id==='watch'?'摘下':'脱下')+label+']');
  if(s.room===rim&&method==='drop'){
    s.drop(id);
    say('Dropped.','你把'+label+'放在脚边。');
    return true;
  }
  s.moveItem(id,bottom);
  noteSinking(s,id);
  if(banks.has(s.room)){
    say('You '+method+' the '+name+' over the side of the reservoir. Splash!',
      '你把'+label+'越过池壁'+(method==='throw'?'扔':'放')+'进水中。扑通！');
  }else if(s.room===bottom){
    const slow=method!=='drop';
    say('The '+name+(slow?' slowly':'')+' sinks to the bottom.',label+(slow?'缓缓':'')+'沉到池底。');
  }else if(method==='drop'){
    say('The '+name+' disappears beneath the dark water.',label+'没入幽暗的池水。');
  }else say('Splash! The '+name+' sinks into the murky water.','扑通！'+label+'沉入浑浊的池水。');
  return true;
}
