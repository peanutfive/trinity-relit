import {nearbyDrop} from './ranch-floor-items.js';
import {isletDoorView} from './islet-shadow.js';
import {shackDoorOpen} from './shack-door.js';
import {isletParcelDoor} from './shack-throw.js';
import {ITEMS} from './exploration-items.js';

const landing={bandage:[369,184],spade:[346,207],splinter:[334,171]};
export const isParcel=id=>Object.hasOwn(landing,id);
const toss=id=>'throw '+id+' through door';

export function parcelHeld(state,id){
  return isParcel(id)&&(state.carrying(id)||(id==='bandage'&&state.wearing(id)));
}
export function parcelOffer(state,id){
  const inside=state.room==='shack';
  if(!parcelHeld(state,id)||(!inside&&!isletParcelDoor(state)))return;
  const name=ITEMS[id].cn;
  const open=inside?shackDoorOpen(state):isletDoorView(state).open;
  return {id,inside,command:toss(id),hint:'举起'+name,action:'掷出'+name,
    focus:name+'　·　'+(open?'敞开的白门':'紧闭的白门')};
}

// Persist only the physical landing. Whether the object got through is
// decided by the engine before the shadow can move on this same turn.
export function landParcel(before,after,input,scene){
  if(!['islet','shack'].includes(after.room)||before.room!==after.room)return;
  for(const [id,destination] of Object.entries(landing)){
    if(!['inventory','worn'].includes(before.itemLoc[id]))continue;
    const thrown=input===toss(id);
    const through=thrown&&before.room==='islet'&&after.itemAt(id)==='shack';
    if(!through&&!after.inRoom(id))continue;
    const occupied=before.visual.hotspots.filter(o=>o.itemId&&before.itemLoc[o.itemId]===after.room);
    const point=through?{x:destination[0],y:destination[1]}:
      nearbyDrop(before.visual.player,scene,occupied,true);
    if(!point)continue;
    const {x,y}=point;
    after.setCnt(id+'_x_'+after.itemAt(id),x);
    after.setCnt(id+'_y_'+after.itemAt(id),y);
    if(thrown&&!through)return {id,x,y};
  }
}

export function placeParcels(state,objects,heldItem){
  const island=state.room==='islet';
  if(!island&&state.room!=='shack')return;
  const floor=objects.filter(o=>isParcel(o.itemId)&&state.inRoom(o.itemId));
  const pair=floor.length>1||(!island&&state.inRoom('paperback'));
  for(const spot of floor){
    const id=spot.itemId;
    const x=state.cnt(id+'_x_'+state.room),y=state.cnt(id+'_y_'+state.room);
    if(!x||!y)continue;
    const wide=id==='spade';
    Object.assign(spot,{x,y,depthY:y,drawAt:[x,y],radius:25,parcel:true,
      physicalHint:'拾起'+spot.label,focusPoint:[x,y-12],
      pointerShape:{kind:'ellipse',x,y:y-4,rx:wide?13:9,ry:7,priority:5,touchPadding:4}});
    if(pair)spot.alternate={id:'pair:'+spot.id,kind:'ridge_ground',label:'一起拾起',physicalHint:'一起拾起',
      x,y,radius:spot.radius,baked:true,actions:[{label:'一起拾起',command:'take all'}]};
  }
  if(!island)return;
  const offer=parcelOffer(state,heldItem);
  const gate=objects.find(o=>o.id==='islet:gate');
  if(offer&&gate){
    gate.physicalHint=offer.hint;
    gate.offer=offer;
  }
}

export function parcelFlight(before,after,input,sill,now){
  const inside=before.room==='shack';
  if((!inside&&before.room!=='islet')||before.room!==after.room)return;
  const id=Object.keys(landing).find(k=>toss(k)===input);
  const across=inside?'beyond_shack_door':'shack';
  if(!id||!['inventory','worn'].includes(before.itemLoc[id])||(!sill&&after.itemLoc[id]!==across))return;
  return {id,inside,at:now,player:before.visual.player,sill};
}
