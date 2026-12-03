import {isSegmentWalkable} from './world.js';
import {coconutView} from './coconut-story.js';

export function coconutToolCommand(state,heldItem){
  if(!['spade','axe','lump'].includes(heldItem) || !state.has?.(heldItem))return null;
  const view=coconutView(state);
  return view.retrieved && view.local?'open coconut with '+heldItem:null;
}

// Choices belong to the response that reveals the shell or the liquid. Read
// the current state after the turn: the final drop may have already fallen.
export function coconutChoices(state,input){
  const view=coconutView(state);
  if(!view.local||!view.retrieved)return [];
  if(view.milk && /^(open coconut|drink milk$|examine coconut$|look in coconut$|take coconut$)/.test(input))
    return [{id:'coconut-drink',label:'尝一口椰汁',command:'drink milk'}];
  if(!view.cracked && input==='examine coconut')
    return [{id:'coconut-open',label:'试着掰开',command:'open coconut'}];
  return [];
}

export function coconutMilkHotspot(state,ground,view,scene){
  if(!ground || ground.itemId!=='coconut' || state.itemLoc?.coconut!==state.room ||
    !view.milk || view.shattered)return null;
  const offsets=[[10,3],[-10,3],[8,-5],[-8,-5],[2,8],[-2,-8]];
  const pools=offsets.map(([dx,dy])=>({x:ground.x+dx,y:ground.y+dy}));
  const pool=pools.find(p=>!scene||isSegmentWalkable(scene,ground,p));
  if(!pool)return null;
  return {id:state.room+':coconut-milk',kind:'coconut_milk',label:'椰汁',...pool,
    radius:12,depthY:ground.y-.1,visualOptions:{source:{x:ground.x,y:ground.y}},
    pointerShape:{kind:'ellipse',...pool,rx:4.8,ry:3.1,priority:6},
    actions:[{label:'尝一口',command:'drink milk'}]};
}
