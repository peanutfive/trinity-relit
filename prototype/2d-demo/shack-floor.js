import {ITEMS} from './exploration-items.js';
import {shackFloorItems} from './shack-throw.js';

// Only the short joint between two oak boards is a target. The rest of
// the floor stays walkable, including the approach to each loose object.
export function floorJoint(){
  return {id:'shack:floor',kind:'shack_floor',baked:true,label:'橡木地板',
    x:386,y:193,faceAt:[385,216],focusPoint:[385,214],radius:17,closeReach:6,
    pointerShape:{kind:'polygon',priority:-2,touchPadding:3,
      points:[[366,213],[397,208],[407,218],[372,223]]},
    inspectionHint:'俯身看地板',actions:[{label:'俯身看地板',command:'examine floor'}]};
}

export function floorChoices(s,input,before){
  if(s.room!=='shack'||s.dead)return [];
  const fallen=input==='turn page'&&before.itemLoc.slip==='paperback'&&s.inRoom('slip');
  if(input==='examine floor'||fallen){
    const items=shackFloorItems(s);
    if(!items.length)return [];
    return [{id:'leaf-gather',label:items.length>1?'一起拾起':'拾起',command:'take all'}];
  }
  if(input!=='take all')return [];
  if(before.itemLoc.slip==='shack'&&s.carrying('slip'))
    return [{id:'leaf-poem',label:'读诗句',command:'read poem'},
      {id:'leaf-diagram',label:'看图样',command:'examine diagram'}];
  return before.itemLoc.paperback==='shack'&&s.carrying('paperback')?
    [{id:'leaf-turn',label:'翻一页',command:'turn page'}]:[];
}

const named={bandage:'bandage',splinter:'splinter',spade:'spade',paperback:'book',slip:'slip'};
// Group contiguous pickups only. Keep rejections, score and guard voices
// in their original order and never absorb a failure into a success.
export function floorReceipt(pages){
  const result=[],names=[];
  for(const line of pages){
    const item=/^(平装书|硬纸书签|木片|绷带|铲子|银币)：你(?:拿|拾)起了[^。]+。$/.exec(line);
    if(item)names.push(item[1]);
    else{
      if(names.length)result.push('你拾起了'+names.splice(0).join('、')+'。');
      result.push(line);
    }
  }
  if(names.length)result.push('你拾起了'+names.join('、')+'。');
  return result;
}
export function boardView(s,cmd,rows,cover){
  if(s.room!=='shack'||!(cmd==='examine floor'||cover||cmd==='turn page'&&s.carrying('paperback')))return;
  const [top,bottom]=rows;
  if(bottom-top<64)return;
  // Leave the dropped card in the main scene below the book.
  const h=Math.min(126,bottom-top-14),scale=h/126;
  const centre=top===0?top+Math.min(82,(bottom-top)/2):bottom-(h/2+7);
  const view={x:225,y:centre,scale,items:[],open:s.hasFlag('paperback_open')};
  if(cmd!=='examine floor')return {...view,kind:cover?'cover':'reading'};
  const ids=shackFloorItems(s);
  // If extra gear is scattered around the room, retain the original
  // full-room view instead of drawing a misleading partial inventory.
  if(!ids.every(id=>Object.hasOwn(named,id)))return;
  const places={splinter:[-100,-30,35,19],spade:[-72,17,56,27],paperback:[2,-23,40,30],
    bandage:[91,10,34,31],slip:[15,29,30,16]};
  for(const id of ids){
    const [x,y,w,d]=places[id];
    view.items.push({id,x:ids.length>1?x:0,y:ids.length>1?y:0,w,d,command:'take '+named[id]});
  }
  view.items.sort((a,b)=>a.x-b.x);
  return {...view,kind:'boards'};
}

// First stop is the whole group. Subsequent left/right presses move
// across the pictured items; tabbing away restores the default.
export function boardStep(view,selected,delta){
  if(!view||view.items.length<2)return;
  const choices=[null,...view.items];
  const current=Math.max(0,choices.findIndex(o=>o?.id===selected));
  const item=choices[(current+delta+choices.length)%choices.length];
  return item?{...item,label:'拾起'+ITEMS[item.id].cn}:{id:'',label:'一起拾起',command:'take all'};
}

export function boardHit(view,p){
  if(!view)return;
  const x=(p.x-view.x)/view.scale,y=(p.y-view.y)/view.scale;
  if(view.kind==='cover'&&Math.abs(x)<52&&Math.abs(y)<60)return 'turn page';
  return view.items.find(o=>Math.abs(x-o.x)<=o.w&&Math.abs(y-o.y)<=o.d)?.command;
}
