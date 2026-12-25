import {ITEMS} from '../js/data/items.js';
import {orbitView} from './orbit-story.js';
import {orbitReturnView} from './orbit-return.js';
import {approachingOrbitDoor,hullContact} from './orbit-return-layout.js';
export const ORBIT_ROOMS=Object.freeze(['orbit_satellite','orbit_space']);
const action=(label,command)=>({label,command});
export function getOrbitHotspots(s){
  if(!ORBIT_ROOMS.includes(s.room))return [];
  const view=orbitView(s);
  const flight=orbitReturnView(s);
  const feet=flight.attached?hullContact:{x:240,y:160};
  const membrane={id:`${s.room}:membrane`,kind:'orbit_membrane',label:'身边的泡膜',...feet,radius:60,pointerOnly:true,baked:true,
    actions:[action('观察泡膜','examine bubble'),...(view.frozen&&s.carrying('spade')?[action('用铲尖戳破泡膜','pop bubble with spade')]:[]),
      ...(s.room==='orbit_satellite'&&s.has('axe')?[action('尝试手中斧头','break bubble with axe')]:[])],
    pointerShape:{kind:'annulus',x:feet.x,y:feet.y-17,rx:30,ry:32,innerRx:24,innerRy:26,priority:3}};
  const objects=!view.modern || view.frozen ? [membrane] : [];
  if(view.modern){
    objects.push({id:'orbit:earth',kind:'orbit_earth',label:'地球',...feet,radius:160,baked:true,
      actions:[action('俯瞰地球','examine earth')],pointerShape:{kind:'polygon',points:[[0,205],[480,205],[480,288],[0,288]],priority:1}},
    {id:'orbit:stars',kind:'orbit_stars',label:'群星',x:240,y:158,radius:160,pointerOnly:true,baked:true,
      actions:[action('仰望星空','examine stars')],pointerShape:{kind:'ellipse',x:247,y:51,rx:68,ry:28,priority:1}});
    if(flight.doorAhead){
      const point=approachingOrbitDoor(view.age);
      objects.push({id:'orbit:approaching-door',kind:'orbit_return_door',label:'前方的白门',x:point.x,y:point.y,radius:190,pointerOnly:true,
        visualOptions:{scale:point.scale},actions:[action('望向白门','examine white door'),action('试图穿门','enter white door')],
        pointerShape:{kind:'ellipse',x:point.x,y:point.y-17*point.scale,rx:Math.max(5,15*point.scale),ry:Math.max(6,24*point.scale),priority:3}});
    }else if(view.doorVisible)objects.push({id:'orbit:retreating-door',kind:'orbit_distant_door',label:'远去的白门',x:133,y:115,radius:160,pointerOnly:true,
      actions:[action('望向白门','examine white door')],pointerShape:{kind:'ellipse',x:133,y:103,rx:8,ry:14,priority:3}});
    if(flight.attached)objects.push({id:'orbit:attached-hull',kind:'orbit_attached_hull',label:'卫星外壳',...feet,radius:160,baked:true,pointerOnly:true,
      actions:[action('观察外壳','examine satellite')],pointerShape:{kind:'polygon',points:[[328,62],[347,42],[383,44],[403,64],[400,94],[384,112],[346,100],[325,84]],priority:1}});
    else if(view.satelliteVisible)objects.push({id:'orbit:passing-satellite',kind:'orbit_distant_satellite',label:'远处的卫星',x:343,y:65,radius:160,baked:true,pointerOnly:true,
      actions:[action('遥望卫星','examine satellite')],pointerShape:{kind:'ellipse',x:343,y:55,rx:20,ry:12,priority:3}});
  }else if(s.room==='orbit_satellite'){
    objects.push({id:'orbit:white-door',kind:'passage',label:'白门',x:90,y:155,radius:40,visualOptions:{prop:'japan_door'},actions:[action('穿过白门','out')],pointerShape:{kind:'ellipse',x:90,y:134,rx:14,ry:25,priority:1}});
    // This event has a side effect only in the existing magnet-carrying state.
    // Never claim that viewing the hull normally awards or reveals a magnet.
    objects.push({id:'orbit:hull',kind:'orbit_hull',label:'卫星外壳',x:305,y:130,radius:78,baked:true,eventId:'examine_satellite',actions:[action('观察卫星',s.has('lump')?'examine satellite':'look')],pointerShape:{kind:'ellipse',x:365,y:76,rx:42,ry:34,priority:1}});
  }else objects.push({id:'orbit:distant-satellite',kind:'passage',label:'远处的卫星',x:350,y:100,radius:150,baked:true,actions:[action('靠近卫星','d')],pointerShape:{kind:'ellipse',x:350,y:60,rx:28,ry:26,priority:1}});
  s.roomItems().filter(id=>ITEMS[id]&&id!=='soap_bubble').forEach((id,i)=>objects.push({id:`orbit:item:${id}`,kind:id==='axe'?'arbor_axe':id,itemId:id,label:ITEMS[id].cn,x:220+i*15,y:190,radius:37,actions:[action('查看',`examine ${ITEMS[id].aliases?.[0]||id}`),...(!ITEMS[id].fixed?[action('拿取',`take ${ITEMS[id].aliases?.[0]||id}`)]:[])]}));
  if(view.modern){
    // Pointer-only targets never take over proximity focus. Tab can still
    // select the visible silhouette while the traveller is weightless.
    for(const o of objects){
      o.selectable=true;
      const p=o.pointerShape;
      if(o.kind==='orbit_earth')o.focusPoint=[238,218];
      else if(o.kind==='orbit_attached_hull')o.focusPoint=[360,60];
      else o.focusPoint=[p.x,p.y-p.ry];
    }
  }
  return objects;
}
export function getOrbitInventoryActions(id,s){
  if(!ORBIT_ROOMS.includes(s.room)||!s.has(id)||!ITEMS[id])return [];
  return [action('查看',`examine ${ITEMS[id].aliases?.[0]||id}`),...(!ITEMS[id].fixed&&id!=='soap_bubble'?[action('放下',`drop ${ITEMS[id].aliases?.[0]||id}`)]:[])];
}
