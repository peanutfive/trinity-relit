// Only swap the routes verified on both sides of the pergola. Direction
// changes are independent of the dial's position, and never move an item.
const forks = {
  bottom_of_stairs:['se','sw'],
  trellises:['e','w','se','sw'],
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
  return {...room,exits(state){
    const roads=room.exits(state);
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
  return state?.flipped && (room==='forest_clearing'||room==='the_river'||hedgeLane(room));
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
  if(spot.drawAt)copy.drawAt=Array.isArray(spot.drawAt)?pair(spot.drawAt):point(spot.drawAt);
  const shape=spot.pointerShape;
  if(shape)copy.pointerShape=shape.points?{...shape,points:path(shape.points)}:point(shape);
  // The moving boat still paints in source coordinates, including the
  // passengers walking ashore. Only the land view uses this transform.
  if(spot.visualOptions?.ferryVisual)copy.visualOptions={...spot.visualOptions,reflected:true};
  return copy;
}
