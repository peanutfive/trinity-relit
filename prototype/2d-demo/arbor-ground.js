import {ITEMS} from '../js/data/items.js';
import {pickupTooHeavy} from './item-mass.js';
import {hedgeLane} from './wabe-reflection.js';

export const marks=['bandage','spade','splinter','silver_coin'];
const order=id=>'arbor_placed_'+id;
const en=id=>ITEMS[id].aliases[0],cn=id=>ITEMS[id].cn;
function ground(s){
  return marks.filter(id=>s.inRoom(id)).sort((a,b)=>s.cnt(order(b))-s.cnt(order(a)));
}

export function readAlley(s,input){
  if(!hedgeLane(s.room))return;
  const cmd={type:'simple',verb:'alley_floor'};
  if(/^(?:look down|look on (?:the )?ground|examine (?:the )?ground|search (?:the )?ground|低头|低头看|查看地面|搜索地面)$/.test(input))
    return {...cmd,mode:'study'};
  if(/^(?:take all|get all|全部拾取|全部拿起|拾起全部)$/.test(input))return {...cmd,mode:'all'};
  const take=/^(?:take |pick up |get |拿起|拾取|拾起|拿)(.+)$/.exec(input);
  const drop=/^(?:drop |放下)(.+)$/.exec(input);
  if(!take&&!drop)return;
  const noun=(take||drop)[1].replace(/^the /,'');
  const id=marks.find(k=>ITEMS[k].aliases.includes(noun));
  if(id && (take?s.inRoom(id):s.has(id)))return {...cmd,id,mode:take?'single':'drop'};
}

function description(ids){
  if(!ids.length)return 'You see nothing unusual on the ground.\n\n地上没什么异样。';
  const english=ids.map(id=>'a '+en(id)+(id==='splinter'?' (providing light)':''));
  const names=ids.map(id=>id==='splinter'?'发着光的木片':cn(id));
  const list=parts=>parts.length===1?parts[0]:parts.slice(0,-1).join(', ')+' and '+parts.at(-1);
  return 'You see '+list(english)+' on the ground.\n\n地上有'+names.join('、')+'。';
}

export function handleAlley(s,engine,cmd){
  if(cmd.mode==='drop'){
    if(s.inPocket(cmd.id)){
      engine.print("You'll have to take it out of your pocket first.\n\n得先把它从口袋里拿出来。");
      return;
    }
    if(s.wearing(cmd.id)&&cmd.id==='bandage')engine.print('[taking off the bandage first]\n\n[先解下绷带]');
    s.drop(cmd.id);
    s.setCnt(order(cmd.id),s.turns+1);
    engine.print('Dropped.\n\n你放下了'+cn(cmd.id)+'。');
    return;
  }
  const ids=cmd.mode==='single'?[cmd.id]:ground(s);
  if(cmd.mode==='study'){engine.print(description(ids));return;}
  if(!ids.length){engine.print('[To what are you referring?]\n\n[你指的是什么？]');return;}
  for(const id of ids){
    if(!s.inRoom(id))continue;
    const report=(english,chinese)=>engine.print(cmd.mode==='all'?
      'The '+en(id)+': '+english+'\n\n'+cn(id)+'：'+chinese:english+'\n\n'+chinese);
    if(pickupTooHeavy(s,id))report('Your load is too heavy.','负重太大，拿不动了。');
    else if(s.carryCount()>=8)report("You're holding too much already.",'你拿不下更多东西了。');
    else{
      s.take(id);
      report('Taken.','你拾起了'+cn(id)+'。');
    }
  }
}

export function gatherChoices(s,cmd){
  if(!hedgeLane(s.room)||cmd!=='look down'||s.dead)return [];
  const ids=ground(s);
  return ids.length?[{id:'leaf-gather',label:ids.length===1?'拾起':'一起拾起',command:'take all'}]:[];
}

// Keep the relative positions and perspective of the actual path. Fit both
// the nearest and the farthest item above or below the dialogue sheet.
export function alleyView(objects,[top,bottom]){
  const props=objects.filter(o=>o.trace);
  if(!props.length||bottom-top<55)return;
  const xs=props.map(o=>o.x),ys=props.map(o=>o.y-5);
  const left=Math.min(...xs),right=Math.max(...xs),lo=Math.min(...ys),hi=Math.max(...ys);
  const zoom=Math.max(1,Math.min(5.6,420/(right-left+36),(bottom-top-16)/(hi-lo+38)));
  const x=Math.max(480-480*zoom,Math.min(0,240-zoom*(right+left)/2));
  const y=Math.max(288-288*zoom,Math.min(0,(top+bottom)/2-zoom*(lo+hi)/2));
  const items=props.map(o=>({
    id:o.itemId,command:'take '+en(o.itemId),x:x+o.x*zoom,y:y+(o.y-5)*zoom,
    w:o.pointerShape.rx*zoom+4,d:o.pointerShape.ry*zoom+4,
  })).sort((a,b)=>a.x-b.x||a.y-b.y);
  return {kind:'alley',x:0,y:0,scale:1,items,camera:{x,y,zoom},props};
}
