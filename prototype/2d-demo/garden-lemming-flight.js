import {cageView} from './cottage-cage.js';
import {cottagePanels} from './cottage-door-layout.js';
import {cottageDoorView} from './cottage-doors.js';
import {drawCliffHerdMember} from './tundra-art.js';
import {findPath,isBlocked} from './world.js';

const sideForRoom={herb_garden:'back',cottage:'front'};
const releaseSeconds=.23,nudgeSeconds=.50,passSeconds=.24;
const mix=(a,b,f)=>a+(b-a)*f;

function releasePoint(before){
  const cage=cageView(before),player=before.visual?.player;
  if(before.itemLoc.lemming==='cage' && cage.here){
    const object=before.visual?.hotspots?.find(o=>o.id==='cottage:cage');
    if(!object)return null;
    const art=object.visualOptions?.art;
    return {x:(art?.x??object.x)+4,y:(art?.y??object.y-11)+4,floor:object.y,anchorX:object.x};
  }
  if(!player || (before.itemLoc.lemming==='cage' && !cage.held))return null;
  const sign=player.face==='left'?-1:1;
  return {x:player.x+sign*(before.itemLoc.lemming==='cage'?12:7),y:player.y-13,floor:player.y,anchorX:player.x};
}

// Called only at the command boundary. No clock, route or visual latch is saved.
export function beginGardenLemmingFlight(before,after,scene,time){
  const room=before.room,side=sideForRoom[room];
  if(!side || room!==after.room || after.turns<=before.turns || after.itemLoc?.lemming!=='destroyed')return null;
  if(!['cage','inventory','pocket','worn'].includes(before.itemLoc?.lemming))return null;
  const source=releasePoint(before);
  if(!source)return null;
  const door=cottagePanels(room).find(panel=>panel.side===side);
  const [x,y]=door.sill;
  const ground={...scene,footprint:{rx:2.3,ry:1.1},contactOffsets:[]};
  // The nose stops at the leaf; the final few pixels are the passage through it.
  // From the back door the front edge of the pot affords a visible run. The
  // shortest route behind the fire would hide the animal for much of the beat.
  const stops=room==='cottage' && source.x>278?[[238,185],[x+3,y]]:[[x+3,y]];
  const route=[];
  let from=[isBlocked(ground,source.x,source.floor)?source.anchorX:source.x,source.floor];
  for(const stop of stops){
    const leg=findPath(ground,from,stop);
    if(!leg.length)return null;
    route.push(...(route.length?leg.slice(1):leg));
    from=leg.at(-1);
  }
  const cumulative=[0];
  for(let i=1;i<route.length;i++){
    cumulative.push(cumulative[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
  }
  const length=cumulative.at(-1),runSeconds=length/115;
  const doors=cottageDoorView(before),closed=side==='back'?!doors.backOpen:!doors.frontOpen;
  const runEnd=releaseSeconds+runSeconds,passStart=runEnd+(closed?nudgeSeconds:0);
  return {room,side,source,route,cumulative,length,start:time,closed,runEnd,passStart,
    duration:passStart+passSeconds,beyond:[x-7,y-6]};
}

export function gardenLemmingPose(flight,room,time,reducedMotion=false){
  if(!flight || flight.room!==room)return null;
  const t=time-flight.start;
  if(t<0 || t>=flight.duration)return null;
  const {closed,route,source,runEnd,passStart}=flight;
  const [nearX,nearY]=route.at(-1);
  const opening=closed?Math.max(0,Math.min(1,1+(t-passStart)/.18)):1;
  const base={side:flight.side,facing:-1,stride:0,alpha:1,scale:1.15,doorHeldClosed:closed && t<passStart,
    doorOpenness:opening*opening*(3-2*opening)};
  if(reducedMotion){
    // One quiet still at the threshold before the game presents the opened door.
    if(t>=.55)return null;
    return {...base,x:nearX,y:nearY,depthY:nearY,phase:closed?'nudge':'pass',doorHeldClosed:closed,doorOpenness:closed?0:1};
  }
  if(t<releaseSeconds){
    const f=t/releaseSeconds,[x,y]=route[0];
    return {...base,x:mix(source.x,x,f),y:mix(source.y,y,f*f),depthY:source.floor+.2,phase:'release'};
  }
  if(t<runEnd){
    const covered=(t-releaseSeconds)*115;
    const i=flight.cumulative.findIndex(distance=>distance>covered);
    const a=route[i-1],b=route[i],distance=flight.cumulative[i]-flight.cumulative[i-1];
    const f=(covered-flight.cumulative[i-1])/distance,y=mix(a[1],b[1],f);
    return {...base,x:mix(a[0],b[0],f),y,depthY:y,facing:b[0]>a[0]?1:-1,stride:Math.sin(t*29),phase:'run'};
  }
  if(t<passStart){
    const press=Math.sin(Math.PI*(t-runEnd)/nudgeSeconds);
    return {...base,x:nearX-1.5*press,y:nearY,depthY:nearY,stride:-press,phase:'nudge'};
  }
  const f=(t-passStart)/passSeconds,y=mix(nearY,flight.beyond[1],f);
  return {...base,x:mix(nearX,flight.beyond[0],f),y,depthY:y,alpha:Math.min(1,(1-f)*2),
    scale:mix(base.scale,.78,f),stride:Math.sin(t*27),phase:'pass'};
}

export function drawGardenLemming(ctx,pose){
  if(pose)drawCliffHerdMember(ctx,pose);
}
