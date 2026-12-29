import {wallTargets} from './ranch-wall.js';
import {hallwayViews} from './hallway-observation.js';
import {closestOnSegment} from './world.js';
import {southeastHandle} from './southeast-gate.js';
import {hasSubmergedCargo,submergedCargo} from './reservoir-salvage.js';
import {cargoAtWater} from './reservoir-cargo.js';
import { RANCH_HOUSE_ACCESS_LAYOUT } from './ranch-house-access-layout.js';
import { RANCH_KITCHEN_LAYOUT } from './ranch-kitchen-layout.js';
import { RANCH_CLOSET_LAYOUT } from './ranch-closet-layout.js';
import { closetView } from './ranch-closet-story.js';
import {benchTargets} from './ranch-workbench.js';
import { companionHotspots } from './roadrunner-layout.js';
import { RANCH_EAST_YARDS_LAYOUT } from './ranch-east-yards-layout.js';
import { RANCH_DECK_LAYOUT } from './ranch-deck-layout.js';
import { ITEMS } from './exploration-items.js';
import { RANCH_WATER_LAYOUT } from './ranch-water-layout.js';
import { RANCH_WINDMILL_LANDING_LAYOUT } from './ranch-windmill-landing-layout.js';
import { RANCH_PERIMETER_LAYOUT } from './ranch-perimeter-layout.js';
import { RANCH_RESERVOIR_LAYOUT } from './ranch-reservoir-layout.js';
import { CUPBOARD_ITEM_NAMES, cupboardSlots, ROOMS, reservoirBottomLit, windmillBinocularsLocation } from './ranch-story.js';
import { groundItems, positionPossessionDrop } from './loose-items.js';
import { indoorFloorPoint } from './ranch-floor-items.js';
import { passageHotspots } from './scene-passages.js';
import {canPlaceInBasin} from './ranch-basin.js';
import {bedroomViewHotspots} from './ranch-bedroom-layout.js';
import {ranchDoorInspectionSpot} from './ranch-door-inspection.js';
import {applyBackyardOptics,yardViewHotspots} from './ranch-yard-layout.js';

const layouts = {...RANCH_PERIMETER_LAYOUT,...RANCH_RESERVOIR_LAYOUT,
  ...RANCH_WINDMILL_LANDING_LAYOUT,...RANCH_WATER_LAYOUT,...RANCH_DECK_LAYOUT,...RANCH_EAST_YARDS_LAYOUT,
  ...RANCH_HOUSE_ACCESS_LAYOUT,...RANCH_KITCHEN_LAYOUT,...RANCH_CLOSET_LAYOUT};

// Keep the fall's scattered cargo inside the pool of light. Stable positions
// leave the painted bottom and both swimming approaches free after a pickup.
const ROOM_ITEM_SLOTS={
  paperback:[279,111],slip:[318,185],splinter:[293,154],paper_bird:[276,182],umbrella:[247,133],bag:[333,190],ball:[348,145],
  bandage:[302,196],spade:[252,158],ruby:[266,128],screwdriver:[290,121],
  cage:[220,145],dead_lemming:[215,195],watch:[318,114],shroud:[235,104],credit_card:[247,191]
};
function reserveSiltSlot(id){
  // All item IDs have a stable index in the chapter's inventory catalogue.
  const index=Object.keys(ITEMS).indexOf(id);
  return [110+(index%5)*25,133+Math.floor(index/5)*11];
}
export function ranchDoors(layout) {
  return layout?.doorPlacements || (layout?.doorPlacement ? [layout.doorPlacement] : []);
}

// Saved scenes carry plain flag arrays, live scenes carry a GameState.
// The original closet stores a closed flag because it starts open.
export function ranchDoorOpen(state, door) {
  const flags=state?.flags;
  const set=state?.hasFlag?.(door.flag) ?? (flags instanceof Set ? flags.has(door.flag) : flags?.includes(door.flag));
  return door.closedOverlay ? !set : Boolean(set);
}

function doorHotspots(state,layout,door) {
  const open=ranchDoorOpen(state,door);
  const [x,y]=open && door.openLeafApproach ? door.openLeafApproach : door.approach;
  const handle={id:door.id,kind:'ranch_outside_door',baked:true,label:door.label,x,y,
    closedApproach:door.approach,radius:door.radius||18,pointerShape:open && door.openLeafShape?{...door.openLeafShape,touchPadding:7}:door.pointerShape,
    physicalHint:open?'合上门':'推开门',actions:[{label:open?'关门':'开门',
      command:(open?'close ':'open ')+door.noun}]};
  const inspection=ranchDoorInspectionSpot(door,open);
  const objects=inspection?[handle,inspection]:[handle];
  if(!open || !door.dir || !door.openingShape) return objects;
  const exit=ROOMS[state.room].exits(state)[door.dir];
  const target=typeof exit==='string'?exit:exit?.to;
  if(!layouts[target] || target===state.room || exit?.when===false
    || (typeof exit?.when==='function' && !exit.when(state)))return objects;

  // The hole and the swung-aside leaf have distinct silhouettes. Pressing F
  // at the threshold or tapping the hollow opening passes through the doorway.
  const [passX,passY]=layout.exitAnchors[door.dir];
  return [...objects,{id:door.id+':opening',kind:'passage',baked:true,
    label:door.label,x:passX,y:passY,radius:13,navigationHint:'穿过门口',
    pointerShape:door.openingShape,actions:[{label:'通行',command:door.dir}]}];
}

function shelfHotspots(state,placement) {
  const [x,y]=placement.approach;
  const puts=state.inventoryList().filter(({id,loc})=>loc!=='pocket'&&Object.hasOwn(CUPBOARD_ITEM_NAMES,id)).map(({id})=>({
    label:'放入',itemId:id,command:'put '+ITEMS[id].aliases[0]+' in cupboard',
  }));
  const objects=[{id:'kitchen:cupboard',kind:'ranch_cupboard',label:'橱柜',baked:true,
    x,y,radius:18,pointerShape:placement.pointerShape,
    actions:[{label:'查看',command:'examine cupboard'},...puts]}];
  const [left,right,top,bottom]=placement.shelf;
  const columns=[0.5,0.13,0.88,0.31,0.69,0.02,0.98];
  for(const [id,slot] of cupboardSlots(state)){
    const sx=Math.round(left+(right-left)*columns[slot%columns.length]);
    const rows=[0.86,0.13,0.48,0.30,0.66], sy=Math.round(top+(bottom-top)*rows[Math.floor(slot/columns.length)]);
    const noun=ITEMS[id].aliases[0];
    objects.push({id:'kitchen:shelf:'+id,kind:id==='knife'?'ranch_tableware':id,
      itemId:id,label:id==='knife'?'牛排刀':ITEMS[id].cn,x:sx,y:placement.itemApproachY,
      drawAt:[sx,sy],depthY:sy,visualOptions:{onShelf:true},physicalHint:'拿取',radius:13,
      pointerShape:{kind:'ellipse',x:sx,y:sy-2,rx:5,ry:3.5,priority:5},
      actions:[{label:'拿取',command:'take '+noun+' from cupboard'},{label:'查看',command:'examine '+noun}]});
  }
  return objects;
}

// The player stands on the path or platform while pointing at the painted water.
const waterViews={
  // Only the patch of reflected light is a target. The rest of the water
  // remains open to swimming, and a tap on the swimmer always dives.
  reservoir:{at:[58,83],outline:[[4,62],[36,67],[49,85],[28,104],[4,111]]},
  south_reservoir:{at:[181,159],outline:[[103,6],[393,6],[364,56],[328,76],[162,76],[121,51]]},
  north_reservoir:{at:[215,106],outline:[[166,148],[340,148],[372,181],[416,284],[76,284],[143,170]]},
  under_windmill:{at:[215,144],outline:[[2,27],[129,83],[148,136],[133,180],[2,259]]},
  edge_reservoir:{at:[170,143],outline:[[4,5],[476,5],[476,104],[357,104],[350,113],[110,114],[88,103],[4,102]]},
  windmill:{at:[186,134],outline:[[2,22],[71,63],[90,107],[74,164],[2,243]]},
};
export function getRanchHotspots(state,{heldItem=null,observed}={}) {
  const layout = layouts[state.room];
  if (!layout) return [];
  const objects = passageHotspots(state,layout,ROOMS[state.room]);
  const handle=southeastHandle(state);
  if(handle)objects.push(handle);
  objects.push(...hallwayViews(state.room),...yardViewHotspots(state,heldItem),...bedroomViewHotspots(state,heldItem));
  for(const wall of layout.stoneWallPlacements || []) {
    objects.push({id:state.room+':'+wall.id,kind:'ranch_yard_view',label:'石围墙',baked:true,
      x:wall.approach[0],y:wall.approach[1],radius:17,focusPoint:wall.focusPoint,pointerShape:{kind:'polygon',points:wall.outline,priority:1},
      physicalHint:'观察',actions:[{label:'观察',command:'examine stone wall'}]});
  }
  objects.push(...companionHotspots(state,layout));
  for(const door of ranchDoors(layout)) objects.push(...doorHotspots(state,layout,door));
  // The player can feel for the only door in the dark. Loose objects have
  // no visible target until light reaches the boards again.
  if(state.room==='closet' && !closetView(state).lit)return objects;
  if(state.room==='assembly_room')objects.push(...benchTargets(state,heldItem));
  if(state.room==='closet' && !closetView(state).doorOpen){
    // Keep the handle and the loose items ahead of the painted surfaces.
    objects.push({id:'closet:lintel',kind:'ranch_view',label:'门板',baked:true,pointerOnly:true,
      x:237,y:168,radius:18,pointerShape:{kind:'polygon',points:[[216,95],[262,95],[262,111],[216,111]],priority:5},
      actions:[{label:'细看',command:'examine closet door'}]},
    {id:'closet:floor',kind:'ranch_view',label:'地板',baked:true,
      x:205,y:189,radius:13,pointerShape:{kind:'ellipse',x:205,y:189,rx:13,ry:7,priority:-1},
      actions:[{label:'查看',command:'examine floor'}]});
  }
  if(state.room==='assembly_room' && closetView(state).snake==='warning'){
    const [x,y]=layout.snakeAt;
    objects.push({id:'assembly_room:rattlesnake',kind:'ranch_snake',label:'响尾蛇',x,y,radius:35,
      pointerShape:{kind:'ellipse',x,y:y-4,rx:10,ry:6,priority:3},
      actions:[{label:'观察',command:'examine rattlesnake'}]});
  }
  for(const x of layout.windowCenters || []){
    const id=state.room+':window:'+x;
    const part=(suffix,label,dx,regions,commands)=>({id:id+suffix,kind:'ranch_window',label,baked:true,x:x+dx,y:95,
      // Only twelve pixels separate these three standing points. A player
      // arriving sideways at the middle must not select the far strip of tape.
      radius:dx===0?15:9,pointerShape:{kind:'polygons',polygons:regions.map(points=>points.map(([offset,y])=>[x+offset,y])),priority:3},
      actions:commands.map(command=>({label,command}))});
    objects.push(
      part('','窗玻璃',0,[[[-10,29],[10,29],[10,48],[-10,48]]],['examine window','look through window']),
      part(':tape','窗边的胶带',-12,[[[-16,24],[15,24],[15,28],[-16,28]],
        [[-16,28],[-11,28],[-11,51],[-16,51]],[[11,28],[15,28],[15,51],[10,51]]],['examine tape']),
      part(':sash','窗扇',12,[[[-11,49],[9,49],[9,51],[14,51],[14,55],[-14,55],[-14,52],[-11,52]]],['open window'])
    );
  }
  if(layout.wallPlacement){
    const {approach,approachSpan,pointerShape}=layout.wallPlacement;
    objects.push({id:'icehouse:cold-wall',kind:'ranch_cold_wall',baked:true,label:'墙面',x:approach[0],y:approach[1],radius:20,
      approachSpan,pointerShape,actions:[{label:'摸一摸',command:'touch wall'}]});
  }
  if(layout.cupboardPlacement)objects.push(...shelfHotspots(state,layout.cupboardPlacement));
  for(const [spot,kind,label,noun] of [
    [layout.pipesPlacement,'ranch_pipes','炉管','stove pipes'],
    [layout.sinkPlacement,'ranch_sink','洗手池','sink'],
  ]){
    if(!spot)continue;
    objects.push({id:state.room+':'+kind,kind,label,baked:true,x:spot.approach[0],y:spot.approach[1],radius:21,
      ...(kind==='ranch_pipes'?{faceAt:[112,59],closeReach:11}:{}),
      pointerShape:spot.pointerShape,actions:[{label:'查看',command:'examine '+noun},{label:'试着取下',command:'take '+noun}],
      ...(kind==='ranch_sink' && canPlaceInBasin(heldItem) && state.has(heldItem)&&!state.inPocket(heldItem)?{deposit:'put '+ITEMS[heldItem].aliases[0]+' in sink'}:{})});
  }
  // Resolve the lens only after the room's fixtures and door leaves exist.
  applyBackyardOptics(state,heldItem,objects);
  // One painted wall, two intentions. Keep the primary observation (including
  // optics) and the original approach. Only the enclosure has another side.
  if(wallTargets[state.room])for(const spot of objects){
    if(spot.kind!=='ranch_yard_view'||!['wall','stone-wall','west-wall'].includes(spot.id.split(':')[1]))continue;
    const label='翻过石墙';
    spot.faceAt=spot.focusPoint;
    spot.alternate={...spot,id:'vault:'+spot.id,label,physicalHint:label,
      actions:[{label,command:'jump over wall'}]};
  }
  if(layout.floorMarkPlacement){
    const {id,approach,pointerShape}=layout.floorMarkPlacement;
    const focus=heldItem==='binoculars'&&state.has('binoculars');
    objects.push({id,kind:'ranch_floor_mark',label:'地板痕迹',baked:true,x:approach[0],y:approach[1],radius:25,
      pointerShape,actions:[focus?{label:'举镜观察',command:'look at corner through binoculars'}:{label:'查看',command:'examine corner'}]});
  }
  if(layout.wallMapPlacement){
    const {id,approach,pointerShape}=layout.wallMapPlacement;
    const focus=heldItem==='binoculars'&&state.has('binoculars');
    objects.push({id,kind:'ranch_wall_map',label:'墙上挂图',baked:true,x:approach[0],y:approach[1],radius:22,
      pointerShape,actions:[focus?{label:'举镜观察',command:'look at map through binoculars'}:{label:'查看',command:'examine map'}]});
  }
  if(state.room==='underwater'){
    if(!reservoirBottomLit(state))return objects;
    const gather=observed?.has('underwater:bottom')&&hasSubmergedCargo(state);
    for(const [id,x,y,label,command] of [
      ['surface',300,86,'抬头看','look up'],
      ['bottom',265,222,gather?'打捞散物':'观察池底',gather?'take all':'examine bottom'],
    ]){
      objects.push({id:'underwater:'+id,kind:'ranch_view',baked:true,x,y,label,radius:15,
        pointerShape:{kind:'ellipse',x,y,rx:16,ry:10,priority:-1},physicalHint:label,actions:[{label,command}]});
    }
  }
  const placement = layout.binocularsPlacement;
  if (placement && windmillBinocularsLocation(state) === state.room) {
    const [x,y] = placement.at;
    objects.push({id:'ranch:item:binoculars',kind:'binoculars',itemId:'binoculars',label:'望远镜',x,y,
      radius:25,pointerShape:{...placement.pointerShape,priority:4},
      ...(state.room==='windmill'?{visualOptions:{onLanding:true}}:
        state.room==='underwater'?{visualOptions:{underwater:true}}:{}),
      physicalHint:state.room === 'windmill' ? '伸手' : '拾取',
      actions:[{label:'拿取',command:'take binoculars'}]});
    if(state.room==='windmill')objects.push({
      id:'windmill:strap',kind:'ranch_view',label:'望远镜挂带',baked:true,
      x:201,y:126,radius:12,faceAt:[185,125],physicalHint:'细看望远镜',
      pointerShape:{kind:'polygon',points:[[169,112],[174,112],[181,121],[188,122],[183,111],[186,111],
        [194,122],[193,127],[186,130],[176,124]],touchPadding:4,priority:3},
      actions:[{label:'细看望远镜',command:'examine binoculars'}]
    });
  }
  const shore=waterViews[state.room];
  const lowerCage=heldItem==='cage' && state.carrying('cage');
  if(state.room==='windmill'){
    // Only the exposed front edge is clickable. Leave the walking surface
    // clear so approaching the binoculars does not spend an observation.
    objects.push({id:'windmill:planks',kind:'ranch_view',baked:true,label:'木板',
      x:236,y:134,radius:16,physicalHint:'查看木板',
      pointerShape:{kind:'polygon',points:[[188,158],[266,144],[266,152],[188,166]]},
      actions:[{label:'查看木板',command:'examine planks'}]});
    if(!lowerCage)objects.push({id:'windmill:below',kind:'ranch_view',baked:true,label:'蓄水池',
      x:199,y:90,radius:14,physicalHint:'往下看',
      pointerShape:{kind:'polygon',points:shore.outline},actions:[{label:'往下看',command:'look down'}]});
  }
  const northBank=state.room==='north_reservoir';
  const southBank=state.room==='south_reservoir';
  const surface=state.room==='reservoir';
  const underMill=state.room==='under_windmill';
  const rim=[[159,129],[344,129],[360,145],[339,147],[165,147],[142,145]];
  const useOptics=(southBank||heldItem==='binoculars') &&
    (state.carrying('binoculars') || state.wearing('binoculars'));
  if(shore && (state.room!=='windmill'||lowerCage)){
    const deposit=cargoAtWater(state,heldItem);
    const label=lowerCage?'把鸟笼放入水中':useOptics?'举镜看水面':'看水面';
    const pointerShape=northBank&&useOptics
      ?{kind:'polygons',polygons:[rim,shore.outline]}:{kind:'polygon',points:shore.outline};
    if(surface)pointerShape.priority=-1;
    objects.push({id:state.room+':view-water',kind:'ranch_water_view',baked:true,label:'水库',
      x:shore.at[0],y:shore.at[1],radius:surface?16:24,pointerShape,
      ...(northBank||southBank?{faceAt:northBank?[215,183]:[181,56]}:{}),
      ...(deposit&&state.room==='edge_reservoir'?{faceAt:[150,86]}:{}),
      ...(underMill?{faceAt:[105,144]}:{}),
      physicalHint:deposit?.label??label,actions:[deposit??{label,command:lowerCage?'put cage in water':useOptics?'look at reservoir through binoculars':'examine water'}]});
  }
  if(underMill){
    if(!useOptics)objects.push({id:'under_windmill:sand',kind:'ranch_view',baked:true,label:'沙地',
      x:287,y:186,radius:13,faceAt:[287,192],physicalHint:'低头看',
      pointerShape:{kind:'ellipse',x:287,y:186,rx:11,ry:7,priority:1},
      actions:[{label:'低头看',command:'look down'}]});
    // The ladder's lower rungs remain reachable after the landing folds.
    // Keep the intact climb and its original hit area unless looking through the glasses.
    if(state.hasFlag('binoculars_broken')||useOptics){
      const index=objects.findIndex(o=>o.id==='under_windmill:passage:u');
      if(index!==-1)objects.splice(index,1);
      const id='under_windmill:ladder',seen=observed?.has(id);
      const label=useOptics?'举镜观察':seen?'试着攀爬':'观察梯子';
      const command=useOptics?'look at ladder through binoculars':seen?'climb ladder':'examine ladder';
      const [x,y]=layout.exitAnchors.u;
      objects.push({id,kind:'ranch_view',baked:true,label:'梯子',x,y,radius:26,
        pointerShape:layout.passageVisuals.u.pointerShape,physicalHint:label,actions:[{label,command}]});
    }
    const label=useOptics?'举镜观察':'观察风车';
    objects.push({id:'under_windmill:timbers',kind:'ranch_view',baked:true,label:'风车',
      x:305,y:179,radius:17,faceAt:[283,53],pointerShape:{kind:'polygon',points:[[249,35],[258,16],[280,5],
        [305,14],[316,37],[312,56],[301,69],[305,86],[291,88],[282,75],[241,86],[249,71],[259,61]]},
      physicalHint:label,actions:[{label,command:useOptics?'look at windmill through binoculars':'examine windmill'}]});
  }else if(northBank){
    if(!useOptics){
      const id='north_reservoir:rim',seen=observed?.has(id);
      const label=seen?'往池里看':'观察池壁';
      objects.push({id,kind:'ranch_water_view',baked:true,label:'池壁',x:302,y:107,radius:20,
        pointerShape:{kind:'polygon',points:rim},physicalHint:label,
        actions:[{label,command:seen?'look in reservoir':'examine reservoir'}]});
    }
    const label=useOptics?'举镜远望':'观察风车';
    objects.push({id:'north_reservoir:view-windmill',kind:'ranch_view',baked:true,
      label:'风车',x:409,y:158,radius:19,faceAt:[452,126],
      pointerShape:{kind:'polygon',points:[[445,99],[458,99],[467,108],[466,120],[459,128],
        [467,160],[462,164],[438,164],[444,128],[437,119],[437,109]]},
      physicalHint:label,actions:[{label,command:useOptics?'look at windmill through binoculars':'examine windmill'}]});
  }else if(southBank){
    const label=useOptics?'举镜远望':'观察风车';
    objects.push({id:'south_reservoir:view-windmill',kind:'ranch_view',baked:true,
      label:'远处的风车',x:377,y:110,radius:26,faceAt:[409,93],
      pointerShape:{kind:'polygon',points:[[403,69],[416,69],[421,77],[420,86],[414,92],[422,122],
        [417,125],[395,125],[400,94],[396,86],[397,76]]},physicalHint:label,
      actions:[{label,command:useOptics?'look at windmill through binoculars':'examine windmill'}]});
  }
  if(southBank||state.room==='edge_reservoir'){
    const id=state.room+':rim',seen=observed?.has(id);
    const label=seen?'往池里看':'观察池壁';
    const points=southBank?[[264,88],[321,88],[348,68],[350,82],[323,107],[267,110]]:
      [[359,112],[373,111],[378,139],[362,147],[355,134]];
    objects.push({id,kind:'ranch_water_view',baked:true,label:'池壁',x:southBank?307:335,
      y:southBank?145:140,radius:17,pointerShape:{kind:'polygon',points},physicalHint:label,
      actions:[{label,command:seen?'look in reservoir':'examine reservoir'}]});
  }
  const loose=groundItems(state,layout.looseAnchor,placement?['binoculars']:[]);
  for(const object of loose){
    if(southBank&&object.itemId==='binoculars')Object.assign(object,positionPossessionDrop(state,object,'shore_glasses'));
    const point=indoorFloorPoint(state,object.itemId,layout.looseAnchor);
    if(point){
      object.x=point.x;
      object.y=point.y;
      object.pointerShape={...object.pointerShape,x:point.x,y:point.y-3};
      if(state.room==='assembly_room' && object.itemId==='screwdriver'){
        object.physicalHint='捡起螺丝刀';
        // The handle lies down-left of the shaft. Match both visible ends,
        // with a finger margin that still gives adjacent artwork its own tap.
        const {x,y}=point;
        object.pointerShape={kind:'polygon',x,y:y-2,priority:4,touchPadding:6,
          points:[[x-8,y],[x-6,y-2],[x+6,y-7],[x+8,y-5],[x+1,y-1],[x-4,y+4],[x-7,y+3]]};
      }
      if(state.room==='icehouse'&&object.itemId==='splinter'){
        object.radius=17;
        object.pointerShape={kind:'ellipse',x:point.x,y:point.y-7,rx:11,ry:8,priority:4};
      }
    }
    if(['kitchen','nw_room'].includes(state.room)&&object.itemId==='bandage'){
      object.width=17;
      object.pointerShape={...object.pointerShape,rx:9,ry:7};
    }
    if(object.itemId==='knife'){
      object.kind='ranch_tableware';
      object.label='牛排刀';
      object.drawAt=[object.x,object.y];
    }
  }
  if(state.room==='underwater'){
    // Keep each fallen silhouette on its own patch of silt, including the
    // paper bird's wings. Picking up a neighbour must not move the light.
    for(const object of loose){
      const slot=ROOM_ITEM_SLOTS[object.itemId] ?? reserveSiltSlot(object.itemId);
      object.x=slot[0];object.y=slot[1];
      object.pointerShape={...object.pointerShape,x:object.x,y:object.y-3};
      if(object.itemId==='slip'||object.itemId==='paperback'){
        const card=object.itemId==='slip';
        object.actions=[{label:card?'拾起书签':'拿起书',command:card?'take slip':'take book'}];
        object.radius=18;
        object.pointerShape={kind:'ellipse',x:object.x,y:object.y-(card?3:5),rx:card?8:11,ry:card?6:8,priority:4};
      }
      if(object.itemId==='paper_bird'&&state.hasFlag('bird_unfolded')){
        object.label='纸片';
        object.actions=[{label:'查看',command:'examine paper'},{label:'拿取',command:'take paper'}];
      }
    }
  }
  const targets=[...objects,...loose];
  if(state.room==='underwater'){
    // Grasping a group is an explicit alternative, never an automatic
    // pickup. Only visible items handled by the original TAKE ALL qualify.
    const ids=submergedCargo(state);
    const cargo=targets.filter(o=>ids.includes(o.itemId));
    if(ids.length>1){
      const label='打捞散物';
      for(const spot of cargo){
        spot.alternate={id:'gather:'+spot.id,kind:'ranch_view',x:spot.x,y:spot.y,radius:spot.radius,
          baked:true,focusPoint:[spot.x,spot.y-10],label,physicalHint:label,actions:[{label,command:'take all'}]};
      }
    }
  }
  return targets;
}

// The surface and bottom share depth controls wherever the swimmer is.
// The landing spans the painted concrete lip and is reachable along its width.
export function positionWaterTarget(object,player) {
  if(object.sideApproaches){
    const [left,right]=object.sideApproaches;
    const [x,y]=player.x<(left[0]+right[0])/2?left:right;
    // A secondary gesture must be in reach from the same side as the
    // visible book. Never keep the left-hand approach in the nested action.
    return object.alternate?{...object,x,y,alternate:{...object.alternate,x,y}}:{...object,x,y};
  }
  if (object.actorRelative) return {...object,x:player.x,y:player.y,
    pointerShape:{...object.pointerShape,x:player.x,y:player.y-5}};
  if (object.shoreline) return {...object,x:Math.max(object.shoreline[0],Math.min(object.shoreline[1],player.x))};
  if (object.approachSpan){
    const [a,b]=object.approachSpan;
    // Oblique road shoulders, unlike the level concrete lip, also change depth.
    return Array.isArray(a)?{...object,...closestOnSegment(player,a,b)}:
      {...object,x:Math.max(a,Math.min(b,player.x))};
  }
  return object;
}
