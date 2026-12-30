import {ARBOR_ROUTE_LAYOUT} from './arbor-route-layout.js';
import {CLIFF_ROUTE_LAYOUT} from './cliff-route-layout.js';
import {UG_ROUTE_LAYOUT,barrowObstacles} from './underground-route-layout.js';
import {findPath} from './world.js';
import {reflectedLayout,otherBearing,reflectedPlate} from './wabe-reflection.js';
const pairs={
  'arboretum:north_arbor':'n','north_arbor:arboretum':'d',
  'arboretum:south_arbor':'s','south_arbor:arboretum':'d',
  'top_of_arbor:north_arbor':'n','north_arbor:top_of_arbor':'u',
  'top_of_arbor:south_arbor':'s','south_arbor:top_of_arbor':'u',
  'waterfall:orbit_satellite':'in','waterfall:orbit_space':'in','waterfall:ice_cavern':'w','ice_cavern:waterfall':'out',
  'waterfall:cemetery':'n','cemetery:waterfall':'s',
  'cemetery:barrow':'n','barrow:cemetery':'s','barrow:ossuary':'n','ossuary:barrow':'s','barrow:ice_cavern':'d',
  'ossuary:underground_3':'in','underground_3:ossuary':'e',
  'ice_cavern:under_cliff':'out',
  'craters_edge:crater':'d','crater:craters_edge':'u',
};
export function createCliffPassage(before,after){
  const dir=pairs[`${before.room}:${after.room}`];if(!dir)return null;
  const room=before.room;
  const scene=reflectedLayout(room,CLIFF_ROUTE_LAYOUT[room]||UG_ROUTE_LAYOUT[room]||ARBOR_ROUTE_LAYOUT[room],before);
  const p=before.visual?.player||{x:scene.spawn[0],y:scene.spawn[1]};
  const [x,y]=scene.exitAnchors[reflectedPlate(room,before)?otherBearing(dir):dir],obstacles=before.room==='barrow'?barrowObstacles(before):scene.obstacles,
    path=findPath({...scene,obstacles,footprint:{rx:6,ry:3}},p,{x,y},{nearest:true});
  if(!path.length)return null;
  const distance=path.slice(1).reduce((sum,to,i)=>sum+Math.hypot(to[0]-path[i][0],to[1]-path[i][1]),0);
  const sliding=before.room==='barrow' && dir==='d';
  const walkDuration=Math.max(.4,distance/46);
  return {path,distance,walkDuration,sliding,duration:walkDuration+(sliding ? .85 : .45)};
}
export function sampleCliffPassage(motion,elapsed){
  let remaining=motion.distance*Math.min(1,Math.max(0,elapsed/motion.walkDuration));
  let p=motion.path[0],dx=0,dy=-1;
  for(let i=1;i<motion.path.length;i++){
    const a=motion.path[i-1],b=motion.path[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    dx=b[0]-a[0];dy=b[1]-a[1];
    if(remaining<=length){const t=length?remaining/length:1;p=[a[0]+dx*t,a[1]+dy*t];break;}
    remaining-=length;p=b;
  }
  const slide=motion.sliding?Math.min(1,Math.max(0,(elapsed-motion.walkDuration)/.65)):0;
  if(slide){p=[p[0]+(243-p[0])*slide,p[1]+(167-p[1])*slide];dx=0;dy=-1;}
  return {actor:{id:'cliff:traveller',kind:'cliff_traveller',x:p[0],y:p[1],visualOptions:{
    sceneScale:1-slide*.55,walking:elapsed<motion.walkDuration,distance:Math.min(motion.distance,elapsed*46),
    facing:Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')}},
    fade:Math.max(0,Math.min(1,(elapsed-motion.walkDuration-(motion.sliding ? .4 : 0))/.45))};
}
