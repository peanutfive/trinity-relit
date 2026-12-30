// Only swap the routes verified on both sides of the pergola. Direction
// changes are independent of the dial's position, and never move an item.
const forks = {
  bottom_of_stairs:['e','w','se','sw'],
  trellises:['e','w','se','sw','ne','nw'],
  summit:['e','ne'],
  south_bog:['e','w','se','sw','ne'],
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
export function withReflectedTrails(id,room){
  if(!Object.hasOwn(forks,id))return room;
  const hill=id==='summit'?{desc(s){
    const at=s.flipped?'southeast':'southwest',side=s.flipped?'western':'eastern';
    return "The hill you've climbed lies at the "+at+" edge of a vast wilderness. "+
      "A giant triangle, thousands of feet high, rises above the "+side+" treetops. Its vertex casts a long shadow across the wood.\n\n"+
      '脚下的山丘位于辽阔荒野的'+(s.flipped?'东南':'西南')+'边缘。'+(s.flipped?'西':'东')+'边的树梢上方，矗立着一个高达数千英尺的巨大三角形。它的顶点在林间投下长长的影子。';
  }}:{};
  return {...room,...hill,exits(state){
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
  return state?.flipped && (['forest_clearing','the_river','south_bog','summit','the_bend'].includes(room)||hedgeLane(room));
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
  if(spot.drawAt)copy.drawAt=Array.isArray(spot.drawAt)?pair(spot.drawAt):point(spot.drawAt);
  const shape=spot.pointerShape;
  if(shape)copy.pointerShape=shape.points?{...shape,points:path(shape.points)}:point(shape);
  // The moving boat still paints in source coordinates, including the
  // passengers walking ashore. Only the land view uses this transform.
  if(spot.visualOptions?.ferryVisual)copy.visualOptions={...spot.visualOptions,reflected:true};
  return copy;
}
