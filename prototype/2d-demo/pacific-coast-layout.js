import {PACIFIC_SHORE_TERRAIN as terrain,WEST_SHORE_ISLET as islet} from './pacific-shore-terrain.js';
import {PACIFIC_SHORE_DOOR_ART as art,PACIFIC_SHORE_DOOR_POINTS as controls} from './pacific-shore-door-art.js';

// Each shore has two painted ends. The text parser's compass aliases share
// those ends. Only the warehouse's southern wall has a public doorway.
export function coastFloors(layouts,lower){
  const inside=controls.bottom_scaffold,outside=controls.south_beach;
  const floorPoint=point=>[point.x,point.y];
  const floors={
    bottom_scaffold:{...lower,preloadArt:[art.innerOpen,art.lidOpen,art.lidClosed],hiddenExitDirs:['n','out'],
      exitAnchors:{...lower.exitAnchors,s:floorPoint(inside.door)},exitApproaches:{...lower.exitApproaches,s:[0,-1]},
      interactionExitDirs:['u','s'],passageVisuals:{...lower.passageVisuals,s:{label:'南侧推拉门',pointerShape:inside.door.pointerShape}},
      sourceArrivals:{...lower.sourceArrivals,south_beach:inside.arrival}},
    south_beach:{...layouts.south_beach,...terrain.south_beach,preloadArt:[art.outerOpen,art.lidOpen],hiddenExitDirs:['n','nw','ne'],
      exitAnchors:{w:[16,163],e:[464,193],in:floorPoint(outside.door)},
      sourceArrivals:{bottom_scaffold:{...outside.arrival,entrance:'in'}},
      interactionExitDirs:['in'],passageVisuals:{in:{label:'推拉门',pointerShape:outside.door.pointerShape}}},
    east_beach:{...layouts.east_beach,...terrain.east_beach,hiddenExitDirs:['sw','nw'],interactionExitDirs:[],
      exitAnchors:{n:[252,16],s:[239,275]}},
    north_beach:{...layouts.north_beach,spawn:[248,151],...terrain.north_beach,hiddenExitDirs:['sw','se'],interactionExitDirs:[],
      exitAnchors:{e:[464,143],w:[16,148]}},
    west_beach:{...layouts.west_beach,...terrain.west_beach,hiddenExitDirs:['ne','se'],interactionExitDirs:[],
      exitAnchors:{n:[224,16],s:[466,275]},exitApproaches:{n:[0,-1],s:[.4,1]},
      blockedPolygons:[]},
  };
  return floors;
}

const shoreWater={
  south_beach:{foot:[242,176],points:[[77,211],[170,193],[280,202],[403,237],[383,273],[96,267]]},
  east_beach:{foot:[292,167],points:[[335,97],[398,71],[463,60],[471,182],[419,188],[361,156]]},
  north_beach:{foot:[275,143],points:[[210,53],[328,31],[410,48],[370,89],[276,113],[213,105]]},
  west_beach:{foot:[218,174],points:[[41,56],[108,46],[147,68],[153,105],[119,127],[50,111]]},
};

export function coastScenery(state,view){
  const room=state.room,objects=[];
  const prop=(id,kind,label,foot,shape,commands,radius=24)=>({
    id:room+':'+id,kind,label,x:foot[0],y:foot[1],radius,baked:true,pointerShape:shape,
    actions:commands.map(command=>({command,label})),
  });
  const face=controls[room];
  const control=(id,kind,label,point,commands,radius)=>
    prop(id,kind,label,[point.x,point.y],point.pointerShape,commands,radius);
  if(room==='bottom_scaffold'){
    objects.push(control('control-box','coast_box','壁盒',view.boxOpen?face.lid:face.box,
      ['examine box',view.boxOpen?'close box':'open box']));
  }
  if(face && view.buttonVisible){
    objects.push(control('door-button','coast_button','红色按钮',face.button,['push red button']));
  }
  if(face && !view.doorsOpen){
    objects.push(control('sliding-doors','scaffold_sliding_doors','推拉门',face.door,['examine sliding doors'],30));
  }
  const water=shoreWater[room];
  if(water){
    objects.push(prop('lagoon','coast_water','潟湖',water.foot,{kind:'polygon',points:water.points},
      ['examine lagoon','listen to lagoon','smell lagoon','look in lagoon'],23));
  }
  if(room==='west_beach'){
    objects.push(prop('islet','coast_islet','离岸沙洲',[islet.x,islet.y],islet.pointerShape,
      ['examine islet'],17));
  }
  return objects;
}
