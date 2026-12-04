import {propImage} from './art.js';
import {paintCharacter} from './character.js';
import {renderJapanSprite} from './japan-art.js';
import {JAPAN_BIRD_AIR_DOOR} from './japan-route-layout.js';

export {JAPAN_BIRD_AIR_DOOR};
const pivot={x:233,y:155},traveller='./assets/river-ending-traveller-v1.webp';
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{const f=clamp(t);return f*f*(3-2*f);};
const mix=(a,b,t)=>a+(b-a)*t;

function door(ctx,x,y,scale){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const draw=()=>renderJapanSprite(ctx,{kind:'japan_door',x:0,y:0,visualOptions:{flying:true}}, {},0);
  draw();
  // Keep the jamb of the original painting. The same paneled leaf swings
  // away to the right of the dark opening; there is no floor in midair.
  const shade=ctx.createLinearGradient(-6,0,6,0);
  shade.addColorStop(0,'#222726');shade.addColorStop(.78,'#343936');shade.addColorStop(1,'#494a41');
  ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(-6,-37.5);ctx.lineTo(6,-38.2);
  ctx.lineTo(6,-1.8);ctx.lineTo(-6,-1.1);ctx.closePath();ctx.fill();
  ctx.translate(8,-2);ctx.transform(.32,-.12,0,1,0,0);ctx.translate(6,0);draw();
  ctx.restore();
}

function mountedBird(ctx,x,y,time,moving,scale=1){
  const wave=moving?Math.sin(time*8):0,flap=moving && wave>.18;
  ctx.save();ctx.translate(x,y);ctx.rotate(wave*.027);ctx.scale(scale,scale);
  const object={kind:'giant_paper_bird',x:0,y:0,visualOptions:{flap,flying:true}};
  renderJapanSprite(ctx,object,{},time);
  const seat=propImage(traveller);
  if(seat){
    // The bent knees hang on the near side; the seat rests on the paper's central crease.
    ctx.drawImage(seat,568,27,120,203,-14,-37,20,33.8);
  }else paintCharacter(ctx,-4,-3,'#bca071','right',0,false,{airborne:true,action:'pickup',actionProgress:.5});
  // Restore the paper edge in front of the traveler's far leg.
  ctx.save();ctx.beginPath();ctx.moveTo(-28,-7);ctx.lineTo(-12,-12);
  ctx.lineTo(-4,-8);ctx.lineTo(-1,-1);ctx.lineTo(-22,-1);ctx.closePath();ctx.clip();
  renderJapanSprite(ctx,object,{},time);ctx.restore();ctx.restore();
}

export function drawJapanBirdAir(ctx,time,effects=true){
  const t=effects && Number.isFinite(time)?Math.max(0,time):0;
  door(ctx,JAPAN_BIRD_AIR_DOOR.x,JAPAN_BIRD_AIR_DOOR.y,1);
  const lift=effects?Math.sin(t*4)*1.6:0;
  mountedBird(ctx,pivot.x,pivot.y+lift,t,effects);
}

export function drawJapanBirdTakeoff(ctx,elapsed,groundImage,effects=true,origin={x:394,y:157}){
  if(!effects || !Number.isFinite(elapsed) || elapsed<0 || elapsed>=2)return false;
  const t=elapsed,climb=ease((t-.12)/1.68),groundOpacity=1-ease((t-.39)/.99);
  if(groundImage && groundOpacity>0){
    // Keep the shot full-bleed as the camera pulls back from a crop of the
    // playground. The matching aerial town takes over underneath.
    const zoom=mix(1.10,1,ease(t/1.25)),px=origin.x,py=origin.y;
    ctx.save();ctx.globalAlpha*=groundOpacity;
    ctx.drawImage(groundImage,px*(1-zoom),py*(1-zoom),480*zoom,288*zoom);ctx.restore();
  }
  if(t>.55){
    const approach=ease((t-.55)/1.16);
    ctx.save();ctx.globalAlpha*=approach;
    door(ctx,mix(309,JAPAN_BIRD_AIR_DOOR.x,approach),mix(76,JAPAN_BIRD_AIR_DOOR.y,approach),mix(.28,1,approach));
    ctx.restore();
  }
  const x=mix(origin.x,pivot.x,climb),y=mix(origin.y,pivot.y,climb)-Math.sin(Math.PI*climb)*30;
  mountedBird(ctx,x,y+Math.sin(t*4)*1.6*climb,t,true);
  return true;
}
