import {summitShade} from './summit-story.js';

// Only swap the routes verified on both sides of the pergola. Direction
// changes are independent of the dial's position, and never move an item.
const forks = {
  bottom_of_stairs:['e','w','se','sw','ne','nw'],
  // The other two diagonals are already exchanged by withCottageRooms.
  chasms_brink:['e','w','se','sw'],
  under_cliff:['e','w','se','sw'],
  moor:['w','nw'],
  waterfall:['ne','e','se','w'],
  // The bluff and the descent already reverse in the cottage and pit rules.
  craters_edge:['sw'],
  trellises:['e','w','se','sw','ne','nw'],
  summit:['e','ne'],
  south_bog:['e','w','se','sw','ne'],
  north_bog:['e','se','sw'],
  the_bend:['e','w','sw','ne','nw'],
  arboretum:['e','w'],
  arborvitaes_n:['nw','w'],
  arborvitaes_s:['ne','e'],
  the_river:['w','e','nw','ne'],
  forest_clearing:['w','e','nw','ne'],
};
const opposite={e:'w',w:'e',ne:'nw',nw:'ne',se:'sw',sw:'se'};
export function otherBearing(dir){
  return opposite[dir]??dir;
}
const views={
  north_bog(s){
    return 'A thick, suffocating miasma lingers among the trees; the black earth is squishy with corruption. You can hear dripping liquids and other moist sounds close by.\n\n'+
      'Paths wander off in many directions. High rock walls curve away to the north and '+(s.flipped?'southeast':'southwest')+'.\n\n'+
      '林间瘴气浓得令人窒息。脚下的黑土湿软腐烂，近处传来滴答声，夹杂着一阵阵湿漉漉的轻响。\n\n'+
      '小径四通八达。高耸的岩壁弯弯曲曲，一头伸向北方，另一头伸向'+(s.flipped?'东南':'西南')+'。';
  },
  forest_clearing(s){
    const [hedge,peak]=s.flipped?['west','east']:['east','west'];
    return 'The tightly woven arborvitaes stretch '+hedge+'ward through the forest like a green wall, thirty feet high.\n\n'+
      'A barren hilltop is visible to the '+peak+'. Many footpaths wander off between the trees.\n\n'+
      '崖柏密密交织，像一道三十英尺高的绿墙，穿过树林向'+(s.flipped?'西':'东')+'延伸。\n\n'+
      (s.flipped?'东':'西')+'边露出光秃秃的山头。许多小径隐入林间。';
  },
  the_bend(s){
    return 'An exhausted stream trickles into a river that bends to the south and '+(s.flipped?'west':'east')+'. The opposite shore is veiled behind a thick mist.\n\n'+
      "Paths meander off in many directions from the river's edge.\n\n"+
      '溪水只剩一股细流，汇入一条向南和向'+(s.flipped?'西':'东')+'弯去的河。对岸笼罩在浓雾里。\n\n小径从河岸边向四面八方蜿蜒而去。';
  },
  bottom_of_stairs(){
    return 'The triangular structure before you must be thousands of feet high. It divides the sky like a razor, casting a stern, precise shadow over the surrounding landscape.\n\n'+
      'A narrow stairway climbs north, up the hypotenuse of the triangle. Footpaths converge on the stair from every direction.\n\n'+
      '眼前的三角形建筑足有数千英尺高。它像剃刀一样割开天空，在四周投下轮廓分明的阴影。\n\n一段窄窄的石阶沿着三角形的斜边向北爬升。小径从四面八方汇到阶前。';
  },
  summit(s){
    const at=s.flipped?'southeast':'southwest',side=s.flipped?'western':'eastern';
    const [en,cn]=summitShade(s).split('\n\n');
    return "The hill you've climbed lies at the "+at+" edge of a vast wilderness. "+
      "A giant triangle, thousands of feet high, rises above the "+side+" treetops. Its vertex casts a long shadow across the wood."+(en?'\n\n'+en:'')+'\n\n'+
      '脚下的山丘位于辽阔荒野的'+(s.flipped?'东南':'西南')+'边缘。'+(s.flipped?'西':'东')+'边的树梢上方，矗立着一个高达数千英尺的巨大三角形。它的顶点在林间投下长长的影子。'+(cn?'\n\n'+cn:'');
  }
};
export function withReflectedTrails(id,room){
  if(!Object.hasOwn(forks,id))return room;
  return {...room,desc:views[id]??room.desc,exits(state){
    const roads={...room.exits(state)};
    if(id==='forest_clearing')roads.w='summit';
    if(id==='south_bog')roads.sw='summit';
    if(!state?.flipped)return roads;
    return Object.fromEntries(Object.entries(roads).map(([dir,route])=>
      [forks[id].includes(dir)?otherBearing(dir):dir,route]));
  }};
}

// At a symmetrical junction the two lanes can trade destinations. On a
// one-sided bank the painting and every contact must turn together.
export function hedgeLane(room){
  return room==='arborvitaes_n'||room==='arborvitaes_s';
}
export function reflectedPlate(room,state){
  return state?.flipped && (['forest_clearing','the_river','north_bog','south_bog','summit','the_bend','moor','craters_edge','crater','waterfall','ice_cavern','promontory'].includes(room)||hedgeLane(room));
}
const cache=new WeakMap();
const pair=([x,y])=>[480-x,y];
const point=p=>({...p,x:480-p.x});
const path=points=>points.map(pair);
const lanes=(data,convert)=>Object.fromEntries(Object.entries(data).map(([dir,v])=>[otherBearing(dir),convert(v)]));

// Saves retain their original coordinates in the source painting. Applying
// this on both save and restore also covers the pre-boarding return snapshot.
export function paintedFeet(state,{x,y,face}){
  if(!reflectedPlate(state.room,state))return {x,y,face};
  return {x:480-x,y,face:face==='right'?'left':face==='left'?'right':face};
}
export function reflectedLayout(room,scene,state){
  if(!state?.flipped || !scene)return scene;
  if(cache.has(scene))return cache.get(scene);
  let layout;
  if(room==='bottom_of_stairs'){
    const entries=scene.sourceArrivals;
    layout={...scene,sourceArrivals:{...entries,the_river:entries.forest_clearing,forest_clearing:entries.the_river}};
  }else if(reflectedPlate(room,state)){
    layout={...scene,spawn:pair(scene.spawn),walkablePolygons:scene.walkablePolygons.map(path),
      exitAnchors:lanes(scene.exitAnchors,pair),exitApproaches:lanes(scene.exitApproaches,([dx,dy])=>[-dx,dy])};
    if(scene.obstacles?.length)layout.obstacles=scene.obstacles.map(o=>({...o,x:480-o.x-o.w}));
    if(scene.hiddenExitDirs)layout.hiddenExitDirs=scene.hiddenExitDirs.map(otherBearing);
    if(scene.occluders?.length)layout.occluders=scene.occluders.map(o=>({...o,points:path(o.points)}));
    if(scene.exitPointerPolygons)layout.exitPointerPolygons=lanes(scene.exitPointerPolygons,path);
    if(scene.exitLabelAnchors)layout.exitLabelAnchors=lanes(scene.exitLabelAnchors,pair);
    if(scene.sourceArrivals)layout.sourceArrivals=Object.fromEntries(Object.entries(scene.sourceArrivals).map(
      ([from,p])=>[from,{...p,...paintedFeet({room,flipped:true},p),entrance:otherBearing(p.entrance)}]));
  }else return scene;
  cache.set(scene,layout);
  return layout;
}

export function shoreContact(spot){
  const copy=point(spot);
  if(spot.alternate)copy.alternate=shoreContact(spot.alternate);
  if(spot.foot)copy.foot=pair(spot.foot);
  if(spot.focusPoint)copy.focusPoint=pair(spot.focusPoint);
  if(spot.faceAt)copy.faceAt=pair(spot.faceAt);
  if(spot.drawAt)copy.drawAt=Array.isArray(spot.drawAt)?pair(spot.drawAt):point(spot.drawAt);
  const shape=spot.pointerShape;
  if(shape)copy.pointerShape=shape.points?{...shape,points:path(shape.points)}:point(shape);
  // The moving boat still paints in source coordinates, including the
  // passengers walking ashore. Only the land view uses this transform.
  if(spot.visualOptions?.ferryVisual)copy.visualOptions={...spot.visualOptions,reflected:true};
  return copy;
}

// Scenery across the road stays impassable even after a reversal.
// Test in the original bearing so water and reeds never swap messages.
export function bankObstacle(s,dir){
  const way=s.flipped?otherBearing(dir):dir;
  if(s.room==='under_cliff'&&['nw','n','ne'].includes(way))
    return 'The cliff blocks your path.\n\n峭壁挡住了去路。';
  if(s.room==='moor'&&['ne','e'].includes(way))
    return 'Tall cattails block your path.\n\n高高的香蒲挡住了去路。';
  if(s.room==='moor'&&['se','s','sw'].includes(way)||s.room==='the_bend'&&way==='se')
    return 'The misty waters block your path.\n\n雾中的河水挡住了去路。';
}
