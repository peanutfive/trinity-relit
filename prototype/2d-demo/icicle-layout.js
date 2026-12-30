import {paintedFeet} from './wabe-reflection.js';
import {nearbyDrop} from './ranch-floor-items.js';

export const HANGING_ICE={x:273,y:78};
export const FALLEN_ICE={x:272,y:150};
const thrownPoint={x:293,y:162};
const caveTools=new Set(['spade','umbrella','gnomon','splinter']);

export function recordIceLanding(before,state,scene,action){
  for(const id of ['icicle',...caveTools]){
    if(!state.inRoom(id) || before.itemLoc[id]===state.room)continue;
    if(id!=='icicle' && state.room!=='ice_cavern')continue;
    let point;
    if(id==='icicle' && !before.flags.includes('ice_cluster_dislodged') && state.hasFlag('ice_cluster_dislodged')){
      point=FALLEN_ICE;
    }else if(action?.verb==='throw' && action.tool===id){
      point=thrownPoint;
    }else if(['inventory','pocket','worn'].includes(before.itemLoc[id])){
      const occupied=before.visual.hotspots.filter(o=>o.itemId && state.inRoom(o.itemId));
      point=paintedFeet(state,nearbyDrop(before.visual.player,scene,occupied)||before.visual.player);
    }
    if(!point)continue;
    state.setCnt('ice_floor_x_'+id+'_'+state.room,Math.round(point.x));
    state.setCnt('ice_floor_y_'+id+'_'+state.room,Math.round(point.y));
  }
}

export function positionIceItem(state,object){
  const id=object.itemId;
  if(!id || (id!=='icicle' && !(state.room==='ice_cavern' && caveTools.has(id))) || !state.inRoom(id))return object;
  const x=state.cnt('ice_floor_x_'+id+'_'+state.room),y=state.cnt('ice_floor_y_'+id+'_'+state.room);
  if(!x||!y)return object;
  const ice=id==='icicle',flatTool=id==='spade' && state.room==='ice_cavern';
  return {...object,x,y,depthY:y,radius:ice?20:22,pointerShape:{kind:'ellipse',x,y:y-(ice||flatTool?2:9),rx:ice?10:flatTool?15:9,ry:ice||flatTool?4:11,priority:3}};
}
