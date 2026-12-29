import {toolOnLid} from './tower-lid.js';
import { passageHotspots } from './scene-passages.js';
import { SHACK_ROUTE_LAYOUT } from './shack-route-layout.js';
import { DESERT_ROOMS, shackDoorOpen } from './shack-story.js';
import { nearbyDrop } from './ranch-floor-items.js';
import { isBlocked,isSegmentWalkable } from './world.js';
import {parcelOffer} from './islet-parcel.js';
import {doorOffer} from './shack-paper-flight.js';
import {floorJoint} from './shack-floor.js';
import {fixtureHotspots} from './shack-fixture-layout.js';
import {bulbHotspots} from './shack-bulb.js';
import {ropeHotspots} from './shack-rope.js';
import {railHotspots,towerInSight,towerLadderWarning} from './tower-watch.js';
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
  if(state.room==='base_of_tower'||state.room==='tower_landing'){
    const up=objects.find(o=>o.id===state.room+':passage:u');
    for(const ladder of objects){
      const dir=ladder.actions[0].command;
      const warning=towerLadderWarning(state,dir);
      if(warning)ladder.navigationHint+=' · '+warning;
      else if(dir==='d')ladder.navigationHint='下梯回地面';
    }
    if(state.room==='base_of_tower' && up)up.focusPoint=[119,83];
    // Only the ground viewpoint has an optical view of the ladder.
    // Stowing the glasses must leave the very same rungs usable for climbing.
    const aim=up && state.room==='base_of_tower' && mountainOpticsCommand(state,'ladder',heldItem);
    if(aim){
      up.physicalHint='举镜看梯级';
      up.actions.push({label:up.physicalHint,command:aim});
    }
  }
  if(state.room==='tower_platform')objects.push(...railHotspots(state));
  if(state.room==='tower_landing')objects.push(...landingHotspots(state));
  // The handle occupies the left edge of the lid. When placing or
  // reading it, stop short even on the nearest edge of the approach.
  const clearLid=state.room==='base_of_tower' &&
    (toolOnLid(state)||(heldItem==='screwdriver'&&state.carrying('screwdriver')));
  const caseReach=clearLid?6:16;
  if(state.room==='base_of_tower')objects.push({
    id:'tower:frame',kind:'tower_view',label:'钢塔',focusPoint:[92,78],inspectionHint:'仰望钢塔',
    baked:true,x:146,y:155,radius:12,faceAt:[88,78],
    pointerShape:{kind:'polygons',priority:1,touchPadding:4,polygons:[
      [[77,0],[104,0],[103,132],[69,140]],[[134,0],[148,0],[157,141],[135,139]]
    ]},
    actions:[{label:'仰望钢塔',command:'examine tower'}]
  },{
    id:'tower:ropes',kind:'tower_view',label:'悬绳',focusPoint:[57,75],inspectionHint:'看悬绳',
    baked:true,x:80,y:156,radius:11,faceAt:[55,92],
    pointerShape:{kind:'polygon',priority:1,touchPadding:5,points:[[51,10],[70,10],[67,113],[42,113]]},
    actions:[{label:'观察',command:'examine ropes'}]
  },{
    id:'tower:lines',kind:'tower_view',label:'线缆',focusPoint:[109,194],inspectionHint:'看线缆',
    baked:true,x:136,y:184,radius:13,faceAt:[109,201],
    pointerShape:{kind:'polygon',priority:1,touchPadding:5,
      points:[[82,197],[111,190],[132,194],[132,204],[107,211],[82,215]]},
    actions:[{label:'观察',command:'examine lines'}]
  },{
    id:'tower:ground',kind:'tower_view',label:'箱前地面',focusPoint:[199,180],physicalHint:'低头看',
    baked:true,x:222,y:199,radius:7,faceAt:[198,181],
    // Leave a strip of bare ground between the case and this viewpoint.
    // The default touch expansion of an ellipse would reach under the lock.
    pointerShape:{kind:'polygon',priority:-1,touchPadding:2,
      points:[[187,181],[191,176],[204,176],[209,181],[204,186],[191,186]]},
    actions:[{label:'低头看',command:'look down'}]
  },{
    // Leave the right end of the lid visible even when approaching from
    // the gem's side. Keep the former keyboard stance within reach.
    id:'tower:case',kind:'tower_case',label:'木箱',focusPoint:[177,156],inspectionHint:'看木箱',baked:true,x:clearLid?147:158,y:183,faceAt:[183,171],radius:caseReach,closeReach:caseReach,
    pointerShape:{kind:'polygon',points:[[168,162],[174,157],[202,157],[202,167],[197,171],[168,171]],priority:1,touchPadding:3},
    actions:[{label:'查看',command:'examine box'}],
  });
  if(heldItem==='binoculars'){
    for(const spot of objects){
      const target=opticalTargets[spot.id];
      if(!target)continue;
      const command=mountainOpticsCommand(state,target,heldItem);
      if(command){
        spot.physicalHint='举镜看'+spot.label;
        spot.actions=[{label:spot.physicalHint,command}];
      }
    }
  }
  if((state.room==='tower_landing'||state.room==='tower_platform')&&towerInSight(state)){
    for(const spot of objects){
      if(spot.kind==='tower_view')spot.physicalHint=(spot.physicalHint||spot.inspectionHint)+' · 仍在灯下';
      if(spot.id==='tower_platform:passage:d')spot.navigationHint='下梯 · 梯台仍在灯下';
    }
  }
  if (state.room!=='shack') return objects;
  if(towerInSight(state)){
    const west=objects.find(o=>o.id==='shack:passage:w');
    if(west)west.navigationHint='走出棚屋 · 会被发现';
  }
  objects.push(...bulbHotspots(),...ropeHotspots(),...fixtureHotspots(),floorJoint());
  const door=layout.eastDoor;
  const offer=parcelOffer(state,heldItem)??doorOffer(state,heldItem);
  const [x,y]=offer?[379,185]:door.at;
  objects.push({
    id:'shack:white-door',kind:'shack_door',label:'白门',x,y,offer,
    radius:21,faceAt:[445,150],focusPoint:[442,135],baked:true,
    pointerShape:{kind:'polygon',points:door.points,priority:3},
    alternate:{id:'east:inspect',kind:'shack_door',label:'细看白门',physicalHint:'细看白门',
      x,y,radius:21,baked:true,faceAt:[445,150],focusPoint:[442,135],
      actions:[{label:'细看白门',command:'examine door'}]},
    physicalHint:offer?.hint??(shackDoorOpen(state)?'走向门口':'推门'),
    actions:[{label:'互动',command:offer?.command??(shackDoorOpen(state)?'e':'open door')}],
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

// Saves can predate the equipment. Keep the same floor item and put
// the pickup, touch target and drawing together on the clear lip.
export function clearShackBase(state,spots){
  if(state.room!=='shack')return;
  for(const spot of spots){
    if(!['slip','paperback'].includes(spot.itemId)||!state.inRoom(spot.itemId))continue;
    const [x,y]=spot.drawAt||[spot.x,spot.y];
    if(x<184||x>324||y>216||y<(x<250?146:161))continue;
    const other=spots.filter(o=>o!==spot&&o.itemId&&state.inRoom(o.itemId));
    const clear=dx=>other.every(o=>{
      const [a,b]=o.drawAt||[o.x,o.y];
      return Math.hypot(a-x-dx,b-224)>18;
    });
    const at=x+([0,21,-21,42,-42].find(clear)??0);
    Object.assign(spot,{x:at,y:224,depthY:224,drawAt:[at,224],radius:17,
      visualOptions:{...spot.visualOptions,drawAt:{x:at,y:224}},
      pointerShape:{...spot.pointerShape,x:at,y:221}});
  }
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
    const player=before.visual.player;
    const sign=player.x>x?-1:1;
    // At the shed the player, book and steel key form a narrow triangle.
    // Fan the card toward the player’s toes without covering an existing
    // target. All three should be reachable before taking a step.
    if(state.room==='tower_roadside_shed'){
      const obstacles=[...occupied,...before.visual.hotspots.filter(o=>o.kind==='companion_bird')];
      const safe=p=>isSegmentWalkable(scene,player,p)&&
        Math.hypot(p.x-player.x,p.y-player.y+7)>13&&
        obstacles.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>18);
      const candidates=[[0,18],[sign*7,19],[sign*14,15],[-sign*8,19],[sign*20,7],[-sign*20,7]];
      point=candidates.map(([dx,dy])=>({x:Math.round(player.x+dx),y:Math.round(player.y+dy)})).find(safe);
    }
    const foot={x:x+sign*14,y:y+5};
    if(!point&&!isBlocked(scene,foot.x,foot.y))point=foot;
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
