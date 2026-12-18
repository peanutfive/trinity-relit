import { passageHotspots } from './scene-passages.js';
import { SHACK_ROUTE_LAYOUT } from './shack-route-layout.js';
import { DESERT_ROOMS, shackDoorOpen } from './shack-story.js';
import { nearbyDrop } from './ranch-floor-items.js';
import { isBlocked } from './world.js';
import {bulbHotspots} from './shack-bulb.js';
import {ropeHotspots} from './shack-rope.js';
import {railHotspots} from './tower-watch.js';
import {landingHotspots} from './tower-landing.js';
import {mountainOpticsCommand} from './mountain-optics.js';

const opticalTargets={
  'tower:case':'box',
  'tower:frame':'tower','tower:ropes':'ropes','tower:lines':'lines','tower:ground':'ground',
  'landing:cables':'ropes','landing:below':'ground','landing:light':'searchlight',
};

export function shackRouteHotspots(state,{heldItem}={}) {
  const layout=SHACK_ROUTE_LAYOUT[state.room];
  if (!layout) return [];
  const objects=passageHotspots(state,layout,DESERT_ROOMS[state.room]);
  if(state.room==='tower_platform')objects.push(...railHotspots(state));
  if(state.room==='tower_landing')objects.push(...landingHotspots(state));
  if(state.room==='base_of_tower')objects.push({
    id:'tower:frame',kind:'tower_view',label:'钢塔',inspectionHint:'仰望钢塔',
    baked:true,x:146,y:155,radius:12,faceAt:[88,78],
    pointerShape:{kind:'polygons',priority:1,touchPadding:4,polygons:[
      [[77,0],[104,0],[103,132],[69,140]],[[134,0],[148,0],[157,141],[135,139]]
    ]},
    actions:[{label:'仰望钢塔',command:'examine tower'}]
  },{
    id:'tower:ropes',kind:'tower_view',label:'悬绳',inspectionHint:'看悬绳',
    baked:true,x:80,y:156,radius:11,faceAt:[55,92],
    pointerShape:{kind:'polygon',priority:1,touchPadding:5,points:[[51,10],[70,10],[67,113],[42,113]]},
    actions:[{label:'观察',command:'examine ropes'}]
  },{
    id:'tower:lines',kind:'tower_view',label:'线缆',inspectionHint:'看线缆',
    baked:true,x:136,y:184,radius:13,faceAt:[109,201],
    pointerShape:{kind:'polygon',priority:1,touchPadding:5,
      points:[[82,197],[111,190],[132,194],[132,204],[107,211],[82,215]]},
    actions:[{label:'观察',command:'examine lines'}]
  },{
    id:'tower:ground',kind:'tower_view',label:'箱前地面',inspectionHint:'低头看',
    baked:true,x:222,y:199,radius:7,faceAt:[198,181],
    pointerShape:{kind:'ellipse',x:198,y:181,rx:11,ry:6,priority:-1},
    actions:[{label:'低头看',command:'look down'}]
  },{
    // Leave the right end of the lid visible even when approaching from
    // the gem's side. Keep the former keyboard stance within reach.
    id:'tower:case',kind:'tower_case',label:'木箱',baked:true,x:158,y:183,faceAt:[183,171],radius:16,closeReach:16,
    pointerShape:{kind:'polygon',points:[[168,162],[174,157],[202,157],[202,167],[197,171],[168,171]],priority:1,touchPadding:4},
    actions:[{label:'查看',command:'examine box'}],
  });
  if(heldItem==='binoculars'){
    for(const spot of objects){
      const target=opticalTargets[spot.id];
      if(!target)continue;
      const command=mountainOpticsCommand(state,target,heldItem);
      if(command){
        spot.inspectionHint='举镜观察';
        spot.actions=[{label:spot.inspectionHint,command}];
      }
    }
  }
  if (state.room!=='shack') return objects;
  objects.push(...bulbHotspots(),...ropeHotspots());
  const door=layout.eastDoor;
  objects.push({
    id:'shack:white-door',kind:'shack_door',label:'白门',x:door.at[0],y:door.at[1],
    radius:21,baked:true,pointerShape:{kind:'polygon',points:door.points,priority:3},
    physicalHint:shackDoorOpen(state)?'走向门口':'推门',
    actions:[{label:'互动',command:shackDoorOpen(state)?'e':'open door'}],
  });
  return objects;
}

export function positionDesertBook(state,object) {
  if (object?.itemId!=='paperback' || state.chapter!=='desert') return object;
  const corner=SHACK_ROUTE_LAYOUT.shack.book;
  const untouched=state.room==='shack' && !state.hasFlag('paperback_moved');
  const x=untouched?corner.x:state.cnt('desert_book_x') || object.x;
  const y=untouched?corner.y:state.cnt('desert_book_y') || object.y;
  return {...object,id:state.room==='shack'?'shack:paperback':object.id,
    x:untouched?corner.at[0]:x,y:untouched?corner.at[1]:y,drawAt:[x,y],depthY:y,
    ...(untouched?{sideApproaches:corner.sides,radius:12}:{radius:17}),inspectionHint:'看书封',
    pointerShape:{kind:'ellipse',x,y:y-3,rx:7,ry:5,priority:4}};
}

export function rememberDesertBookDrop(before,state,scene) {
  if (state.chapter!=='desert' || !state.inRoom('paperback')
      || !['inventory','pocket','worn'].includes(before.itemLoc.paperback)) return;
  const occupied=before.visual.hotspots.filter(item=>before.itemLoc[item.itemId]===state.room);
  const point=nearbyDrop(before.visual.player,scene,occupied) || before.visual.player;
  state.setCnt('desert_book_x',Math.round(point.x));
  state.setCnt('desert_book_y',Math.round(point.y));
}

export function rememberBookmarkDrop(before,state,scene) {
  const was=before.itemLoc.slip;
  if(!state.inRoom('slip') || !['paperback','inventory','worn','pocket'].includes(was))return;
  const occupied=before.visual.hotspots.filter(o=>o.itemId && before.itemLoc[o.itemId]===state.room);
  const book=was==='paperback' && occupied.find(o=>o.itemId==='paperback');
  let point;
  if(book){
    const [x,y]=book.drawAt||[book.x,book.y];
    const foot={x:x+(before.visual.player.x>x?-14:14),y:y+5};
    if(!isBlocked(scene,foot.x,foot.y))point=foot;
  }
  point=point||nearbyDrop(before.visual.player,scene,occupied)||before.visual.player;
  state.setCnt('bookmark_x_'+state.room,Math.round(point.x));
  state.setCnt('bookmark_y_'+state.room,Math.round(point.y));
}

export function positionBookmark(state,object) {
  if(object.itemId!=='slip' || !state.inRoom('slip') || state.room==='underwater')return object;
  const x=state.cnt('bookmark_x_'+state.room),y=state.cnt('bookmark_y_'+state.room);
  if(!x||!y)return object;
  return {...object,x,y,depthY:y,drawAt:[x,y],radius:17,
    pointerShape:{kind:'ellipse',x,y:y-2.5,rx:6,ry:4.5,priority:4}};
}
