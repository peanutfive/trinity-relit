import {reflectedPlate,hedgeLane,shoreContact} from './wabe-reflection.js';
import {coconutView} from './coconut-story.js';
import {coconutMilkHotspot} from './coconut-controls.js';
import {placedGarlic} from './cottage-cauldron-layout.js';
import {placedMetal} from './cliff-actions.js';
import { getRanchHotspots } from './ranch-actions.js';
import { shackRouteHotspots, positionDesertBook, positionBookmark, clearShackBase } from './shack-route-actions.js';
import { carriedItemActions,positionPossessionDrop } from './loose-items.js';
import {craterSpade} from './shallow-crater.js';
import { positionCompanionDrop } from './roadrunner-layout.js';
import {usesTrailGround} from './mountain-optics.js';
import {indoorFloorPoint} from './ranch-floor-items.js';
import {positionIceItem} from './icicle-layout.js';
import {directBookPickup} from './bookmark-story.js';
import {isBirdPage,roadGift} from './roadrunner-story.js';
import {positionDroppedSkeletonKey} from './ossuary-key-layout.js';
import {cageDoorControl,placeCageHotspots} from './cottage-cage-layout.js';
import {cageView} from './cottage-cage.js';
import {getOrbitHotspots,getOrbitInventoryActions} from './orbit-actions.js';
import {getPacificHotspots,getPacificInventoryActions} from './pacific-actions.js';
import {getPacificPassages} from './pacific-passages.js';
import {getTundraHotspots,getTundraInventoryActions} from './tundra-actions.js';
import {getRiverFerryHotspots,getIsletHotspots,getIsletInventoryActions} from './islet-actions.js';
import {ferryView} from './ferry-state.js';
import { getHotspots as getPrologueHotspots, getInventoryActions as getPrologueInventoryActions } from './prologue-actions.js';
import { getWabeHotspots, getWabeInventoryActions } from './wabe-actions.js';
import { getJapanHotspots, getJapanInventoryActions } from './japan-actions.js';
import {getUndergroundHotspots,getUndergroundInventoryActions} from './underground-actions.js';
import {lidToolHotspots} from './tower-lid-layout.js';
import {shedParcel,shedPair,steelKey} from './shed-key.js';
import {placeParcels} from './islet-parcel.js';
import {positionTowerTool} from './tower-tool-ground.js';
import { applyTerrainHotspotAdjustments } from './terrain.js';

// A visual action catalog only. State mutation remains inside engine commands.
export function getHotspots(state,options={}) {
  if(state.room==='the_river' && ferryView(state).onboard)return getRiverFerryHotspots(state);
  const objects=state.chapter==='wabe'?[...getWabeHotspots(state),...getRiverFerryHotspots(state)]
    :state.chapter==='japan'?getJapanHotspots(state)
      :state.chapter==='underground'?getUndergroundHotspots(state)
      :state.chapter==='orbit'?getOrbitHotspots(state)
      :state.chapter==='pacific'?[...getPacificHotspots(state),...getPacificPassages(state)]
      :state.chapter==='ranch'?getRanchHotspots(state,options)
      :state.chapter==='tundra'?getTundraHotspots(state,options)
      :state.chapter==='desert'?[...getIsletHotspots(state,options).map(o=>positionDesertBook(state,o)),...shackRouteHotspots(state,options),...lidToolHotspots(state,options)]
      :state.chapter==='islet'?getIsletHotspots(state)
      :state.chapter==='prologue'?getPrologueHotspots(state):[];
  const placed=applyTerrainHotspotAdjustments(state.room,placeCageHotspots(state,objects)).map(object=>{
    if(object.itemId==='coconut' && (state.chapter==='pacific' || state.hasFlag('pacific_coconut_retrieved')))return positionPossessionDrop(state,object,'coast_coconut');
    if(object.itemId==='watch' && state.inRoom('watch'))return positionPossessionDrop(state,object,'watch_floor');
    if(state.room==='shallow_crater'&&object.itemId==='spade')return craterSpade(state,object);
    if(object.itemId==='lump')return placedMetal(state,object);
    if(object.itemId==='garlic')return placedGarlic(state,object);
    if(object.itemId==='key_barrow')return positionDroppedSkeletonKey(state,object);
    if(state.room==='base_of_tower'&&['screwdriver','binoculars'].includes(object.itemId))return positionTowerTool(state,object);
    if(object.itemId==='key_padlock')return positionPossessionDrop(state,object,'steel_key');
    return positionIceItem(state,positionCompanionDrop(state,positionBookmark(state,object)));
  });
  const view=coconutView(state);
  if(view.milk && !view.held && view.retrieved){
    const ground=placed.find(o=>o.itemId==='coconut');
    const milk=coconutMilkHotspot(state,ground,view,options.scene);
    if(milk)placed.push(milk);
  }
  if(usesTrailGround(state.room))for(const o of placed){
    if(!o.itemId||!state.inRoom(o.itemId))continue;
    // Older roadside saves already record some drops (watch, steel key)
    // with item-specific coordinates. Don't replace them with a fallback.
    if(o.drawAt&&!state.cnt('ranch_floor_'+state.room+'_'+o.itemId+'_x'))continue;
    const p=indoorFloorPoint(state,o.itemId,[220,215]);
    const wood=o.itemId==='splinter';
    Object.assign(o,p,{depthY:p.y,drawAt:[p.x,p.y],radius:15,
      visualOptions:{...o.visualOptions,drawAt:p},
      pointerShape:{kind:'ellipse',x:p.x,y:p.y-(wood?7:4),rx:wood?11:8,ry:wood?8:6,priority:4}});
  }
  clearShackBase(state,placed);
  placeParcels(state,placed,options.heldItem);
  for(const spot of placed){
    directBookPickup(state,spot,options);
    if(!roadGift(state,spot.itemId)||!state.inRoom(spot.itemId))continue;
    spot.radius=22;
    spot.physicalHint='拾起'+spot.label;
    spot.focusPoint=[spot.x,spot.y-11];
  }
  if(state.room==='tower_roadside_shed'){
    const pair=shedPair(state);
    for(const spot of placed){
      if(spot.itemId!==steelKey&&!shedParcel(state,spot.itemId))continue;
      spot.physicalHint='拾起'+spot.label;
      spot.focusPoint=[spot.x,spot.y-11];
      // A short press still takes the book. A sustained press opens it
      // on the ground, leaving the key's own group gesture intact.
      if(spot.itemId==='paperback'&&!state.hasFlag('paperback_open')&&state.itemAt('slip')==='paperback'){
        const label='翻开书';
        spot.radius=23;
        spot.alternate={id:'leaf:open',kind:'ridge_ground',label,physicalHint:label,
          x:spot.x,y:spot.y,radius:spot.radius,focusPoint:[spot.x,spot.y-10],baked:true,
          actions:[{label,command:'open book'}]};
        continue;
      }
      if(!pair){
        // The bird releases the key about nineteen units to one side.
        // Reach the first delivery from the same spot after a reload.
        if(spot.itemId===steelKey&&!state.hasFlag('shelter_key_collected'))spot.radius=22;
        continue;
      }
      spot.radius=isBirdPage(spot.itemId)||isBirdPage(pair)?23:18;
      const label='一起拾起';
      spot.alternate={id:'pair:'+spot.id,kind:'ridge_ground',label,physicalHint:label,
        x:spot.x,y:spot.y,radius:spot.radius,focusPoint:[spot.x,spot.y-10],baked:true,
        actions:[{label,command:'take all'}]};
    }
  }
  // The two hedge lanes already project their individual dropped items.
  return reflectedPlate(state.room,state)&&!hedgeLane(state.room)?placed.map(shoreContact):placed;
}

export function getInventoryActions(id, state) {
  if(id==='cage' && state.has('cage')){
    const cage=cageView(state);
    if(!cage.lemming)return [{label:'查看鸟笼',command:'examine cage'},
      {label:'查看笼内',command:'look in cage'},cageDoorControl(cage),{label:'放下',command:'drop cage'}];
  }
  if (state.chapter === 'wabe') return getWabeInventoryActions(id, state);
  if(state.chapter==='underground')return getUndergroundInventoryActions(id,state);
  if (state.chapter === 'japan') return getJapanInventoryActions(id, state);
  if(state.chapter==='orbit')return getOrbitInventoryActions(id,state);
  if(state.chapter==='pacific')return getPacificInventoryActions(id,state);
  if(state.chapter==='ranch')return carriedItemActions(id,state);
  if(state.chapter==='tundra')return getTundraInventoryActions(id,state);
  if(['islet','desert'].includes(state.chapter))return getIsletInventoryActions(id,state);
  if (state.chapter === 'prologue') return getPrologueInventoryActions(id, state);
  return [];
}
