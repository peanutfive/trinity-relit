import {propImage} from './art.js';
import {renderJapanSprite} from './japan-art.js';
import {drawStoryProp} from './prologue-art.js';
import {renderUmbrellaMotion} from './umbrella-motion-art.js';
import {HANGING_ICE,FALLEN_ICE} from './icicle-layout.js';

let strike=null;
const clamp=value=>Math.min(1,Math.max(0,value));
function needle(ctx,x,y,length,angle){
  const image=propImage('./assets/ice-cavern-icicle-v1.webp');
  if(!image)return;
  const height=Math.max(2.6,length*image.naturalHeight/image.naturalWidth);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(image,-length/2,-height/2,length,height);
  ctx.restore();
}

export function beginIceStrike(before,state,time,action){
  strike=null;
  if(state.room!=='ice_cavern'||before.room!==state.room)return;
  const tool=action?.verb==='throw' && before.itemLoc[action.tool]==='inventory' && state.inRoom(action.tool) && action.tool;
  const swept=action?.verb==='hit' && action.tool==='umbrella' && state.carrying('umbrella');
  if(!swept&&!tool)return;
  strike={state,start:time,tool:tool||'umbrella',swept,from:before.visual.player,
    released:!before.flags.includes('ice_cluster_dislodged')&&state.hasFlag('ice_cluster_dislodged')};
}

function phase(state,time){
  if(!time||strike?.state!==state)return null;
  const elapsed=time-strike.start;
  return elapsed>=0 && elapsed<.85 ? elapsed/.85 : null;
}

export function drawIceItem(ctx,object,state,time){
  const t=phase(state,time);
  if(t!==null && !strike.swept && object.itemId===strike.tool)return true;
  if(object.itemId==='spade' && state.room==='ice_cavern' && state.inRoom?.('spade')){
    ctx.save();ctx.translate(object.x-9,object.y);ctx.rotate(.83);
    const drawn=renderJapanSprite(ctx,{kind:'spade',x:0,y:0,visualOptions:{flying:true}},state,time);
    ctx.restore();return drawn;
  }
  if(object.itemId!=='icicle')return false;
  if(t!==null && strike.released)return true;
  const warm=state.cnt?.('icicle_warm_turns')??state.counters?.icicle_warm_turns??0;
  const length=18-Math.max(0,warm-2)*1.4;
  ctx.save();ctx.translate(object.x,object.y-.5);ctx.rotate(-.1);
  ctx.fillStyle='rgba(18,32,40,.46)';ctx.beginPath();ctx.ellipse(0,0,length*.49,1.4,0,0,Math.PI*2);ctx.fill();
  if(warm>=3){
    ctx.fillStyle='rgba(174,203,210,.34)';ctx.beginPath();ctx.ellipse(-3,1,warm,1.2,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  needle(ctx,object.x,object.y-2,length,-.1);
  return true;
}

export function drawCeilingIce(ctx,state,time){
  const t=phase(state,time);
  const dislodged=state.hasFlag?.('ice_cluster_dislodged')??state.flags?.includes('ice_cluster_dislodged');
  if(!dislodged || (t!==null && strike.released && t<.40))
    needle(ctx,state.flipped?480-HANGING_ICE.x:HANGING_ICE.x,HANGING_ICE.y,19,Math.PI/2);
}

export function drawIceStrike(ctx,state,time){
  const t=phase(state,time);
  if(t===null)return;
  // Throw and fall share the same source coordinates as the saved
  // items. Only the player's hand is already in screen coordinates.
  const hand={x:(state.flipped?480-strike.from.x:strike.from.x)+4,y:strike.from.y-24};
  ctx.save();
  if(state.flipped){ctx.translate(480,0);ctx.scale(-1,1);}
  const tip={x:HANGING_ICE.x,y:HANGING_ICE.y+8};
  if(strike.swept){
    const swing=Math.min(1,t/.4);
    ctx.save();ctx.translate(hand.x,hand.y);
    const aim=Math.atan2(tip.y-hand.y,tip.x-hand.x)-Math.PI/2;
    ctx.rotate(aim+(1-swing)*1.5+Math.max(0,t-.5)*2);
    renderUmbrellaMotion(ctx,{kind:'umbrella',x:0,y:0,visualOptions:{gripAnchor:true,openness:state.hasFlag('umbrella_open')?1:0}},state,time);
    ctx.restore();
  }else{
    const rising=t<.4;
    const f=clamp(rising?t/.4:(t-.4)/.6);
    const from=rising?hand:tip;
    const to=rising?tip:{x:state.cnt('ice_floor_x_'+strike.tool+'_ice_cavern'),y:state.cnt('ice_floor_y_'+strike.tool+'_ice_cavern')};
    const x=from.x+(to.x-from.x)*f,y=from.y+(to.y-from.y)*f-9*Math.sin(Math.PI*f);
    ctx.save();ctx.translate(x,y);ctx.rotate(t*2*Math.PI);
    if(strike.tool==='umbrella')renderUmbrellaMotion(ctx,{kind:'umbrella',x:0,y:0,visualOptions:{gripAnchor:true}},state,time);
    else drawStoryProp(ctx,{kind:strike.tool,x:0,y:0,visualOptions:{flying:true}},state,time);
    ctx.restore();
  }
  if(strike.released && t>=.4){
    const fall=clamp((t-.4)/.6);
    needle(ctx,HANGING_ICE.x+(FALLEN_ICE.x-HANGING_ICE.x)*fall,
      HANGING_ICE.y+(FALLEN_ICE.y-2-HANGING_ICE.y)*fall*fall,18,Math.PI/2-1.67*fall);
  }
  ctx.restore();
}
