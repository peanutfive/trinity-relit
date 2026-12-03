import {nearbyDrop} from './ranch-floor-items.js';
import { ITEMS } from './exploration-items.js';

const action = (label, command) => ({ label, command });

export function groundItems(state, [baseX, baseY], exclude = []) {
  return state.roomItems().filter(id => ITEMS[id] && !exclude.includes(id)).map((id, index) => {
    const item = ITEMS[id], noun = item.aliases?.[0] || id;
    const x = baseX + (index % 3 - 1) * 9, y = baseY + Math.floor(index / 3) * 7;
    return {
      id: `${state.chapter}:item:${id}`, kind: id, label: item.cn, itemId: id, x, y, radius: 35,
      pointerShape: {kind:'ellipse', x, y:y-3, rx:6, ry:5, priority:3},
      actions: [action('查看', `examine ${noun}`), ...(!item.fixed ? [action('拿取', `take ${noun}`)] : [])],
    };
  });
}

export function carriedItemActions(id, state) {
  const item = ITEMS[id];
  if (!item || !state.has(id)) return [];
  const noun = item.aliases?.[0] || id;
  return [action('查看', `examine ${noun}`), ...(!item.fixed ? [action('放下', `drop ${noun}`)] : [])];
}

export function rememberPossessionDrop(before,state,scene,id,key,otherOrigins=[]){
  if(!['inventory','pocket','worn',...otherOrigins].includes(before.itemLoc[id]) || !state.inRoom(id))return;
  const {player,hotspots}=before.visual;
  const occupied=hotspots.filter(object=>object.itemId && state.inRoom(object.itemId));
  const point=nearbyDrop(player,scene,occupied) || player;
  state.setCnt(key+'_x_'+state.room,Math.round(point.x));
  state.setCnt(key+'_y_'+state.room,Math.round(point.y));
}

export function positionPossessionDrop(state,object,key){
  const x=state.cnt(key+'_x_'+state.room),y=state.cnt(key+'_y_'+state.room);
  if(!x || !y)return object;
  return {...object,x,y,depthY:y,drawAt:[x,y],visualOptions:{...object.visualOptions,drawAt:{x,y}},
    radius:18,pointerShape:{kind:'ellipse',x,y:y-4,rx:9,ry:7,priority:3}};
}
