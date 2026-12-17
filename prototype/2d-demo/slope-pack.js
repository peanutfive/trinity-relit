import {usesTrailGround} from './mountain-optics.js';
import {surfaceFloor} from './bathroom-objects.js';
import {floorDescription} from './ranch-bedroom-observation.js';
import {CUPBOARD_ITEM_NAMES} from './ranch-story.js';
import {collectCargo,salvageNames,bandageDescription} from './reservoir-salvage.js';
import {ITEMS} from '../js/data/items.js';

const pack=['binoculars','spade','splinter','bandage','ruby','paper_bird'];
const groundNames={...CUPBOARD_ITEM_NAMES,...salvageNames,paperback:'book'};
const aliases=new Map(pack.flatMap(id=>[...ITEMS[id].aliases,salvageNames[id]].map(name=>[name,id])));
const describe={
  splinter:'The splinter is about a foot long. Its edges flicker with the eerie phosphorescence of decay.\n\n木片大约一英尺长，边缘闪烁着腐朽的幽微磷光。',
  bandage:bandageDescription,
  spade:'It looks sturdy enough.\n\n这把铲子看上去挺结实。',
  ruby:'Its finely cut edges sparkle with crimson fire.\n\n精细切割的棱角闪烁着深红色的火光。',
};
export function parseSlopePack(s,text){
  if(!usesTrailGround(s.room))return null;
  const t=text.replace(/\bthe /g,'');
  const action=(method,noun)=>({type:'simple',verb:'ridge_pack',method,noun});
  if(/^(?:look down|(?:look at|search|examine|x) ground|低头看|往下看|(?:搜索|查看|观察)地面)$/.test(t))
    return action('look','ground');
  if(['take all','get all','拿全部','拾起散物','全部拿起'].includes(t))return action('gather','all');
  const match=/^(drop|take|get|look at|examine|x) (.+)$/.exec(t)||/^(放下|拿起|拿|查看|观察)(.+)$/.exec(t);
  if(!match)return null;
  const id=aliases.get(match[2]);
  if(!id)return null;
  if(['drop','放下'].includes(match[1]))return s.carrying(id)||s.wearing(id)?action('drop',id):null;
  if(!s.inRoom(id))return null;
  if(['take','get','拿起','拿'].includes(match[1]))return action('take',id);
  return describe[id]?action('view',id):null;
}

export function handleSlopePack(s,eng,{verb,method,noun:id}){
  if(verb!=='ridge_pack')return false;
  if(method==='look')eng.print(floorDescription(s,true));
  else if(method==='view')eng.print(describe[id]);
  else if(method==='drop'){
    if(id==='binoculars'&&s.wearing(id))eng.print('[taking off the pair of binoculars first]\n\n[你先摘下了望远镜]');
    s.drop(id);
    eng.print('Dropped.\n\n你放下了'+(id==='paper_bird'&&s.hasFlag('bird_unfolded')?'纸片':ITEMS[id].cn)+'。');
  }else if(method==='take'){
    collectCargo(s,eng,[id],false);
  }else{
    const ids=surfaceFloor(s,s.roomItems().filter(key=>Object.hasOwn(groundNames,key)&&!ITEMS[key]?.fixed));
    if(ids.length)collectCargo(s,eng,ids,true,groundNames);
    else eng.print('[To what are you referring?]\n\n[你指的是什么？]');
  }
  return true;
}
