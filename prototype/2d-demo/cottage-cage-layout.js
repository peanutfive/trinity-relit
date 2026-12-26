import {drawStillLemming} from './tundra-art.js';
import {cageView} from './cottage-cage.js';
import {cottageDoorView} from './cottage-doors.js';
import {cottagePanels} from './cottage-door-layout.js';
import {nearbyDrop} from './ranch-floor-items.js';
import {drawLizard,skinkArt} from './underground-skink-art.js';

const CAGE_ID='cottage:cage';
const CAGE_DOOR_ID='cottage:cage-door';
const JAPAN_CAGE_POINT={x:258,y:160};
const wall={x:302,y:10,width:36,height:51};
const sources={wall:'./assets/cottage-cage-wall-v1.webp',full:'./assets/cottage-cage-full-v1.webp',
  closed:'./assets/cottage-cage-closed-v1.webp',open:'./assets/cottage-cage-open-v1.webp',
  lemmingClosed:'./assets/cottage-cage-lemming-closed-v1.webp',
  lemmingOpen:'./assets/cottage-cage-lemming-open-v1.webp',flight:'./assets/cottage-magpie-flight-v1.webp'};
const action=(label,command)=>({label,command});
const ellipse=(x,y,rx,ry,priority)=>({kind:'ellipse',x,y,rx,ry,priority});
const floorKey=room=>'cottage_cage_floor_'+room;

export function cageDoorControl(view){
  return view.open?action('关上鸟笼','close cage'):action('打开鸟笼','open cage');
}

export function lemmingCageControl(state,view=cageView(state)){
  if(!view.open)return null;
  if(view.lemming)return cageDoorControl(view);
  if(state.has('lemming')&&!view.magpie)return action('放进鸟笼','put lemming in cage');
  return null;
}

export function rememberCageDrop(before,state,scene){
  const previous=cageView(before),current=cageView(state);
  if(before.room!==state.room || !previous.held || !current.here)return;
  const occupied=before.visual.hotspots.filter(object=>object.itemId && state.inRoom(object.itemId));
  const point=nearbyDrop(before.visual.player,scene,occupied)||before.visual.player;
  state.setCnt(floorKey(state.room)+'_x',Math.round(point.x));
  state.setCnt(floorKey(state.room)+'_y',Math.round(point.y));
}

export function placeCageHotspots(state,objects){
  if(state.room==='assembly_room'&&state.itemLoc.cage==='assembly_paper')return objects;
  if(state.room==='bathroom' && state.itemLoc.cage==='ranch_basin')return objects;
  const view=cageView(state);
  const other=objects.filter(object=>object.id!==CAGE_ID && (object.itemId!=='cage'||!view.here));
  if(!view.here)return other;
  const former=objects.find(object=>object.itemId==='cage');
  // On the dark reservoir bottom only the depth controls are visible.
  if(['underwater','closet'].includes(state.room) && !former)return other;
  const inSand=view.location==='japan_sandpile';
  const x=view.originalSpot?321:inSand?JAPAN_CAGE_POINT.x:(state.cnt(floorKey(state.room)+'_x')||former?.x||240);
  const y=view.originalSpot?119:inSand?JAPAN_CAGE_POINT.y:(state.cnt(floorKey(state.room)+'_y')||former?.y||185);
  const artCenter=view.originalSpot?40:y-11;
  const art={x,y:artCenter,width:view.originalSpot?30:26,height:view.originalSpot?34:27};
  return [...other,{
    id:CAGE_ID,kind:'cottage_cage',itemId:'cage',label:'鸟笼',x,y,depthY:y,radius:28,
    visualOptions:{art,onWall:view.originalSpot},
    pointerShape:view.originalSpot?ellipse(x,artCenter-3,12,15,4):ellipse(x-4,artCenter+2,9,9,4),
    actions:[lemmingCageControl(state,view),action('查看鸟笼','examine cage'),action('拿起鸟笼','take cage')].filter(Boolean),
  },{
    id:CAGE_DOOR_ID,kind:'cottage_cage_door',label:'笼门',x,y,radius:28,baked:true,pointerOnly:true,
    selectable:state.room==='cottage'||state.room==='cliff_edge',
    pointerShape:view.originalSpot?ellipse(x-(view.open?11:0),artCenter+8,5,5,5):ellipse(x+7,artCenter+3,4,5,5),
    actions:[cageDoorControl(view)],
  }];
}

let flight=null;
let skinkExit=null;
const duration=1.3;
export function resetCageFlight(){flight=null;skinkExit=null;}
const handBox=player=>({x:player.x+(player.face==='left'?-12:12),y:player.y-17,width:21,height:23});

export function beginCageSkinkExit(before,time){
  const view=cageView(before);
  const object=before.visual.hotspots.find(o=>o.id===CAGE_ID);
  const cage=view.held?handBox(before.visual.player):object?.visualOptions?.art;
  if(!cage)return;
  const floor=view.held?before.visual.player.y:object.y;
  skinkExit={room:before.room,start:time,x:cage.x,y:cage.y,floor};
}

export function cageSkinkPose(room,time){
  if(skinkExit?.room!==room)return null;
  const {x,y,floor,start}=skinkExit,t=(time-start)/1.45;
  if(t<0||t>=1)return null;
  // A brief squeeze through the wicker, then a drop and a dash along the floor.
  const slip=Math.min(1,t/.24),fall=Math.min(1,Math.max(0,(t-.24)/.34));
  const run=Math.max(0,(t-.58)/.42),dir=x>240?1:-1;
  return {x:x+dir*(6*slip+3*fall+30*run),y:y+(floor-y)*fall*fall,
    right:dir>0,tilt:fall>0&&fall<1?-.8*dir:0,stride:Math.sin(t*48),
    visible:Math.min(1,(1-t)*6),width:3+2.7*slip};
}

export function drawCageSkinkExit(ctx,room,time,loadImage){
  const pose=cageSkinkPose(room,time);
  if(!pose)return;
  const image=loadImage(skinkArt);
  if(image)drawLizard(ctx,image,pose,pose.width);
}

export function beginCageFlight(before,after,time){
  if(before.room!==after.room||before.turns>=after.turns)return;
  const previous=cageView(before),current=cageView(after);
  if(!previous.magpie||previous.open||!(previous.here||previous.held))return;
  const room=after.room;
  const recaptured=current.magpie && !current.open;
  if(current.magpie && !recaptured)return;
  const held=handBox(before.visual.player);
  const source=previous.held?held:before.visual.hotspots.find(object=>object.id===CAGE_ID)?.visualOptions?.art;
  if(!source)return;
  const from={x:source.x,y:source.y};
  const doors=cottageDoorView(before);
  const openPanels=room==='cottage'?cottagePanels(room).filter(door=>door.side==='front'?doors.frontOpen:doors.backOpen):[];
  const panel=openPanels.sort((a,b)=>Math.abs(a.opening[0]-from.x)-Math.abs(b.opening[0]-from.x))[0];
  const outside=from.x<240?500:-20;
  const to=recaptured?from:panel?{x:panel.opening[0]<240?-20:500,y:panel.opening[1]}:{x:outside,y:52};
  flight={room,start:time,mode:recaptured?'recaptured':'escaped',targetDoor:recaptured?null:panel?.side??null,from,to};
}

function activeFlight(room,time){
  if(!flight||flight.room!==room)return null;
  const timeSinceStart=time-flight.start;
  if(timeSinceStart<0||timeSinceStart>=duration)return null;
  return {...flight,progress:timeSinceStart/duration};
}

export function cageFlightView(room,time){
  const active=activeFlight(room,time);
  return active?{mode:active.mode,targetDoor:active.targetDoor,progress:Math.round(active.progress*100)/100}:null;
}

function drawContained(ctx,image,box){
  const scale=Math.min(box.width/image.naturalWidth,box.height/image.naturalHeight);
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
  ctx.drawImage(image,box.x-width/2,box.y-height/2,width,height);
}

export function drawCageWall(ctx,room,loadImage){
  if(room!=='cottage')return;
  const patch=loadImage(sources.wall);
  if(patch)ctx.drawImage(patch,wall.x,wall.y,wall.width,wall.height);
}

function drawCage(ctx,state,art,time,effects,loadImage,onFloor){
  const view=cageView(state);
  const birdFlying=effects && activeFlight(state.room,time);
  let asset=view.magpie?sources.full:sources.closed;
  if(birdFlying || view.open)asset=sources.open;
  if(view.lemming)asset=view.open?sources.lemmingOpen:sources.lemmingClosed;
  const image=loadImage(asset);
  if(!image)return;
  if(onFloor){
    ctx.save();ctx.fillStyle='rgba(26,18,8,.36)';ctx.beginPath();
    ctx.ellipse(art.x,art.y+8,8,2,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  if(view.deadLemming)drawStillLemming(ctx,art.x+art.width*.17,art.y+art.height*.28,art.width*.30);
  drawContained(ctx,image,art);
  if(view.open && view.magpie && !birdFlying){
    const bird=loadImage(sources.flight);
    if(bird)drawContained(ctx,bird,{x:art.x-2,y:art.y+3,width:art.width*.32,height:art.height*.25});
  }
}

export function drawCageObject(ctx,object,state,time,effects,loadImage){
  if(object.itemId==='cage'&&object.visualOptions?.onShelf){
    drawCage(ctx,state,{x:object.x,y:object.y-5,width:12,height:12},time,effects,loadImage,false);
    return true;
  }
  if(object.kind!=='cottage_cage')return false;
  drawCage(ctx,state,object.visualOptions.art,time,effects,loadImage,!object.visualOptions.onWall);
  return true;
}

export function drawHeldCage(ctx,state,player,time,effects,loadImage){
  const view=cageView(state);
  if(view.held)drawCage(ctx,state,handBox(player),time,effects,loadImage,false);
}

function flightPoint(active,t){
  const {from,to}=active;
  if(active.mode==='recaptured'){
    const reach=from.x<240?85:-85;
    return {x:from.x+reach*Math.sin(Math.PI*t),y:from.y-25*Math.sin(Math.PI*t)+11*Math.sin(2*Math.PI*t)};
  }
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t-40*Math.sin(Math.PI*t)};
}

export function drawCageFlight(ctx,room,time,loadImage){
  const active=activeFlight(room,time);
  if(!active)return;
  const image=loadImage(sources.flight);
  if(!image)return;
  const point=flightPoint(active,active.progress);
  const forward=flightPoint(active,Math.min(1,active.progress+.01)).x>point.x;
  ctx.save();ctx.translate(point.x,point.y);
  ctx.scale(forward?-1:1,.88+.12*Math.sin(time*36));
  drawContained(ctx,image,{x:0,y:0,width:21,height:15});ctx.restore();
}

// The door hinges outward to the left. Follow its painted leaf on the
// magnified view as well as on the small cage hanging on the wall.
export function cageDetailLatch(state,{x,y}){
  const open=cageView(state).open;
  return Math.abs(x-(open?213:239))<=17 && Math.abs(y-95)<=17;
}

export function drawCageInspection(c,state,time,loadImage,backdrop){
  const stone=backdrop||loadImage(sources.wall);
  if(!stone)return;
  c.save();
  c.fillStyle='#14221d';c.fillRect(177,8,126,126);
  c.strokeStyle='#cfb27c';c.lineWidth=.8;c.strokeRect(179,10,122,122);
  c.beginPath();c.rect(181,12,118,118);c.clip();
  if(backdrop)c.drawImage(backdrop,-51,-140,480,288);
  else c.drawImage(stone,181,-61,118,194);
  c.fillStyle='#1a140f73';c.fillRect(181,12,118,118);
  drawCage(c,state,{x:240,y:71,width:108,height:110},time,false,loadImage,false);
  c.restore();
}
