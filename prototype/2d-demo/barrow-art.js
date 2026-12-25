import {propImage} from './art.js';
import {barrowView} from './barrow-story.js';

const sprites={
  ug_barrow_door:['barrow-gate-v1',106],
  barrow_wight:['barrow-wight-v1',23],
};

// Start the drop on the first visible destination frame, after the tunnel crossing.
let arriving=null;
export function beginBarrowArrival(state,from){
  arriving=from==='cemetery' && state.room==='barrow' && barrowView(state).gateClosed?{state,start:null}:null;
}

export function drawBarrowObject(ctx,object,state,time){
  if(object.kind==='barrow_fitted_key'){
    drawWallKey(ctx,state,time);
    return true;
  }
  const sprite=sprites[object.kind];
  if(!sprite)return false;
  const image=propImage('./assets/'+sprite[0]+'.webp');
  if(!image)return true;
  const width=sprite[1],height=width*image.naturalHeight/image.naturalWidth;
  const at=object.kind==='ug_barrow_door'?{x:240,y:286}:object.visualOptions.drawAt;
  let bottom=at.y;
  if(object.kind==='ug_barrow_door' && arriving?.state===state && time>0){
    arriving.start??=time;
    const progress=Math.min(1,Math.max(0,(time-arriving.start)/.45));
    bottom-= (1-progress*progress)*height*1.5;
    if(progress===1)arriving=null;
  }
  ctx.drawImage(image,at.x-width/2,bottom-height,width,height);
  return true;
}

export function drawBarrowLight(ctx,state,objects,player){
  const view=barrowView(state);
  if(view.dark){
    if(!view.legacyEscape){ctx.fillStyle='#08090a';ctx.fillRect(0,0,480,288);}
    return;
  }
  const floor=objects.find(o=>o.itemId===view.light);
  const x=floor?.x??player.x,y=floor?floor.y-5:player.y-14;
  const shade=ctx.createRadialGradient(x,y,13,x,y,view.light==='lantern'?193:159);
  shade.addColorStop(0,view.light==='lantern'?'rgba(255,194,114,.05)':'rgba(171,213,161,.1)');
  shade.addColorStop(.52,'rgba(7,9,15,.2)');
  shade.addColorStop(1,'rgba(4,6,10,.67)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,480,288);
}

// The key turns in the wall before the floor gives way. The room flag is
// authoritative, so loading a save with an open slope never replays the cut.
let opening=null;
export function beginBarrowTurn(state,time,player){
  // Clear the crumbling northern lip before navigation is recomputed.
  const y=Math.min(player.y,123);
  opening={state,time,drop:player.y-y};
  player.y=y;
  player.face='down';
}
const ramp=n=>Math.max(0,Math.min(1,n));
const age=(state,time)=>time>0 && opening?.state===state?time-opening.time:Infinity;
export function stepAside(state,time){
  const t=(age(state,time)-.33)/.46;
  if(t>=1)return null;
  if(t<=0)return {offsetY:opening.drop,face:'up',moving:false};
  const lift=4*t*(1-t);
  return {offsetX:4*lift,offsetY:opening.drop*(1-t)-7*lift,face:'down',moving:false};
}

function drawWallKey(c,state,time){
  const image=propImage('./assets/ossuary-key-v1.webp');
  if(!image)return;
  const progress=barrowView(state).slopeOpen?ramp(age(state,time)/.4):0;
  c.save();
  // The teeth are inside the stone. Register the shaft in the painted
  // hole, with just the bow and shank catching the lantern light.
  c.translate(277,71);
  c.rotate(-.1+1.08*progress);
  c.scale(-1,1);
  const draw=()=>c.drawImage(image,0,0,image.naturalWidth*.7,image.naturalHeight,-17,-9.4,17,16);
  c.shadowColor='#110b05';c.shadowOffsetY=2;c.shadowBlur=1.5;draw();
  c.shadowColor='transparent';c.globalCompositeOperation='lighter';c.globalAlpha=.8;draw();
  const shine=.35+.65*Math.pow(Math.max(0,Math.cos(time*2.7)),8);
  c.globalAlpha=shine;
  const gradient=c.createRadialGradient(-14,-8,0,-14,-8,5);
  gradient.addColorStop(0,'#ffe9af');gradient.addColorStop(.4,'#ffc87375');gradient.addColorStop(1,'#fbb85900');
  c.fillStyle=gradient;c.fillRect(-19,-12,10,10);
  c.restore();
}

export function drawBarrowFloor(c,state,time){
  if(!barrowView(state).slopeOpen)return;
  const t=ramp((age(state,time)-.32)/.69);
  if(t<1){
    const stone=propImage('./assets/barrow-v2.webp');
    if(stone){
      c.save();c.beginPath();c.rect(0,0,480,288);
      c.ellipse(242,164,93*t,64*t,-.32,0,Math.PI*2);
      c.clip('evenodd');c.drawImage(stone,0,0,480,288);c.restore();
    }
  }
  c.save();
  for(let i=0;i<7;i++){
    const phase=(i/7+time*.38)%1;
    const x=248+Math.sin(i*8+phase*2)*16,y=168-42*phase;
    c.globalAlpha=t*.24*Math.sin(Math.PI*phase);
    c.save();c.translate(x,y);c.scale(1.6+phase,.8);
    const cloud=c.createRadialGradient(0,0,0,0,0,13);
    cloud.addColorStop(0,'#c8e4ec');cloud.addColorStop(1,'#c8e4ec00');
    c.fillStyle=cloud;c.fillRect(-13,-13,26,26);c.restore();
  }
  c.restore();
}

// The path descends into shadow just before it leaves the bottom edge.
export function drawOssuaryMouth(c){
  c.save();c.translate(240,295);c.scale(1.45,1);
  const shade=c.createRadialGradient(0,0,9,0,0,54);
  shade.addColorStop(0,'#0b0a0a');shade.addColorStop(.42,'#160e09d9');shade.addColorStop(1,'#1b151000');
  c.fillStyle=shade;c.fillRect(-54,-54,108,54);c.restore();
}

// Close inspection uses the same shaft and pivot as the room, so clicking
// the bow and pressing the contextual button select the same mechanism.
export function drawKeyInspection(c,state,time){
  const stone=propImage('./assets/barrow-v2.webp');
  if(!stone)return;
  c.save();
  c.fillStyle='#14221d';c.fillRect(149,12,182,102);
  c.strokeStyle='#cfb27c';c.lineWidth=.8;c.strokeRect(151,14,178,98);
  c.beginPath();c.rect(153,16,174,94);c.clip();
  c.translate(240,63);c.scale(4.4,4.4);c.translate(-284,-71);
  c.drawImage(stone,0,0,480,288);
  drawWallKey(c,state,time);
  c.restore();
}
export function pointedKeyBow(state,{x,y}){
  const open=barrowView(state).slopeOpen;
  return Math.hypot((x-263)/25,(y-(open?94:42))/19)<=1;
}
