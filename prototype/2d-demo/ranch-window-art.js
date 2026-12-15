import {roomWindows} from './ranch-windows.js';
import {propImage} from './art.js';

const plateURL='./assets/ranch-se_room-v1.png';
const width=52,height=55,frameScale=5;
let cached=null,cachedPlate=null;

function gradient(ctx,x,y,x2,y2,stops){
  const paint=ctx.createLinearGradient(x,y,x2,y2);
  for(const [position,color] of stops)paint.addColorStop(position,color);
  return paint;
}
function rect(ctx,x,y,w,h,paint){
  ctx.fillStyle=paint;ctx.fillRect(x,y,w,h);
}
function polygon(ctx,points,paint){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const p of points.slice(1))ctx.lineTo(...p);
  ctx.closePath();ctx.fillStyle=paint;ctx.fill();
}
// A narrow sample of the existing jamb beside the kitchen doorway supplies
// old wood grain. Rotate the sample for rails, keeping the grain lengthwise.
function timber(ctx,plate,x,y,w,h,vertical=false){
  ctx.save();ctx.translate(x,y);
  const length=vertical?h:w,thickness=vertical?w:h;
  if(vertical){ctx.translate(w,0);ctx.rotate(Math.PI/2);}
  rect(ctx,0,0,length,thickness,gradient(ctx,0,0,0,thickness,
    [[0,'#ad7947'],[.15,'#946336'],[.55,'#714625'],[.86,'#5f391f'],[1,'#452c1d']]));
  if(plate){
    const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
    ctx.save();ctx.globalAlpha=.60;
    ctx.translate(0,thickness);ctx.rotate(-Math.PI/2);
    ctx.drawImage(plate,201*sx,17*sy,3.7*sx,48*sy,0,0,thickness,length);
    ctx.restore();
  }
  rect(ctx,.25,.28,length-.5,.24,'rgba(232,183,114,.52)');
  rect(ctx,.35,thickness-.43,length-.7,.36,'rgba(54,32,20,.72)');
  ctx.restore();
}

function paintWindow(ctx,plate){
  // The sill projects from the plaster. Keep all contact shadows inside the
  // measured silhouette so the ledge never paints over either exit.
  rect(ctx,2.1,1.4,47.9,50.6,'rgba(58,35,21,.38)');
  rect(ctx,2.5,1,47,49,'#412e24');
  const glass=gradient(ctx,7,5,47,48,[
    [0,'#838276'],[.24,'#b4afa0'],[.43,'#c5bba6'],[.52,'#d8c5a3'],
    [.65,'#c9b490'],[.80,'#a59c83'],[1,'#9e8a6f']]);
  rect(ctx,5.2,4.0,41.6,44,glass);
  ctx.save();
  ctx.beginPath();ctx.rect(5.2,4,41.6,44);ctx.clip();
  // Low contrast washes in old wavy glass. There is no legible vista here.
  for(const [x,y,rx,ry,alpha] of [[12,18,18,8,.15],[38,17,14,4,.09],[28,32,19,3,.15],[14,42,15,4,.14]]){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const haze=ctx.createRadialGradient(0,0,0,0,0,1);
    haze.addColorStop(0,'rgba(243,215,167,'+alpha+')');haze.addColorStop(1,'rgba(243,215,167,0)');
    rect(ctx,-1,-1,2,2,haze);ctx.restore();
  }
  for(const [x,a] of [[35,.13],[36,.08],[13,.07]]){
    polygon(ctx,[[x,3],[x+2.1,3],[x-15,49],[x-18.2,49]],'rgba(243,226,188,'+a+')');
  }
  if(plate){
    // A very faint impression of the painted plaster breaks up the flat
    // surface like dust without putting objects behind the glass.
    ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.27;
    const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
    ctx.drawImage(plate,94*sx,19*sy,61*sx,35*sy,5.2,4.1,41.6,43.7);
    ctx.restore();
  }
  let seed=225;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<310;i++){
    const x=5.3+noise()*41.3,y=4+noise()*44;
    const edge=Math.min(x-5,47-x,y-4,48-y);
    const a=(edge<2 ? .17 : .06)+noise()*.11;
    rect(ctx,x,y,.1+noise()*.34,.12+noise()*.34,'rgba(86,70,52,'+a+')');
  }
  rect(ctx,5,4,42,3,gradient(ctx,0,4,0,7,[[0,'rgba(45,40,35,.56)'],[1,'rgba(45,40,35,0)']]));
  ctx.restore();
  // Recess, a pair of narrow meeting rails and glazing putty. At normal
  // scale the four panes read together; the worn rebates hold up in optics.
  rect(ctx,5.5,4.2,1.1,43.6,'#74604b');
  rect(ctx,45.6,4.3,.7,43.3,'#d3aa78');
  rect(ctx,5.5,46.9,41,.85,'#d1b18b');
  rect(ctx,26.4,4.4,.94,43,'rgba(59,52,44,.36)');
  timber(ctx,plate,24.9,4.3,1.6,42.9,true);
  rect(ctx,5.2,25.2,41.2,1.45,'rgba(74,59,44,.39)');
  timber(ctx,plate,5.1,23.6,41.8,1.85);
  timber(ctx,plate,2,1,3.8,48.2,true);
  timber(ctx,plate,46.2,1,3.7,48.2,true);
  timber(ctx,plate,1.5,.35,48.6,3.85);
  timber(ctx,plate,2.3,47.5,47,3.1);
  for(const [x,y,len] of [[3.3,2,2.4],[42,2.3,2.1],[11,48.4,1.9],[37.8,48.3,3.2],[8.6,24.1,1.6]]){
    rect(ctx,x,y,len,.26,'rgba(215,167,100,.49)');
  }
  polygon(ctx,[[.25,50.6],[2.5,49.2],[49.7,49.2],[51.8,50.6],[50.5,51.7],[.5,51.7]],'#b78a58');
  timber(ctx,plate,.35,50.8,51.3,2.25);
  polygon(ctx,[[1.45,53],[50.55,53],[49.5,55],[3.5,54.1]],'rgba(53,33,21,.48)');
}

// Both room art and binoculars call this in world coordinates. Rasterize at
// five times game resolution once, so close inspection preserves the grain.
export function drawRanchWindow(ctx,room){
  const window=roomWindows[room];
  if(!window)return false;
  const plate=propImage(plateURL);
  if(!cached||cachedPlate!==plate){
    const surface=ctx.canvas?.ownerDocument?.createElement('canvas')??
      (typeof OffscreenCanvas==='function'?new OffscreenCanvas(width*frameScale,height*frameScale):null);
    if(surface){
      surface.width=width*frameScale;surface.height=height*frameScale;
      const brush=surface.getContext('2d');
      brush.scale(frameScale,frameScale);paintWindow(brush,plate);
      cached=surface;cachedPlate=plate;
    }
  }
  ctx.save();
  ctx.translate(...window.origin);
  if(window.scale!==1)ctx.scale(window.scale,window.scale);
  if(cached)ctx.drawImage(cached,0,0,width,height);
  else paintWindow(ctx,plate);
  ctx.restore();return true;
}
