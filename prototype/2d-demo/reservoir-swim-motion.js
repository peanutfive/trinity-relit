import {paintCharacter} from './character.js';
import {reservoirBottomLit} from './ranch-story.js';

const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const depthCut=.70,depthDuration=1.50,braceTime=.65;

export function reservoirSwim(before,after){
  const from=before.room,to=after.room;
  if(after.visual.effects===false||after.turns<=before.turns)return null;
  const dive=from==='reservoir'&&to==='underwater',rise=from==='underwater'&&to==='reservoir';
  const shore=from==='reservoir'&&to==='edge_reservoir';
  if(!dive&&!rise&&!shore)return null;
  const start=before.visual.player,end=after.visual.player;
  const motion={kind:'swim',from,to,start,end,shrouded:before.itemLoc?.shroud==='worn'};
  if(!shore)return {...motion,mode:dive?'dive':'rise',bottomLit:reservoirBottomLit(dive?after:before),
    cut:depthCut,duration:depthDuration};
  // Both paintings look north across this landing. Keep the swimmer on
  // the same portion of the stone lip when the camera changes distance.
  const shoreX=Math.max(143,Math.min(329,start.x));
  const capX=mix(103,358,(shoreX-101)/(375-101)),waterY=210;
  const cut=Math.max(.27,Math.hypot(shoreX-start.x,waterY-start.y)/87);
  const dry={x:capX-6,y:136},walkTime=Math.hypot(end.x-dry.x,end.y-dry.y)/82;
  return {...motion,mode:'shore',cut,shoreX,waterY,capX,dry,duration:cut+braceTime+walkTime};
}
export function swimPose(m,t){
  const s=clamp(t)*m.duration,first=s<m.cut,room=first?m.from:m.to;
  if(m.mode!=='shore'){
    const f=first?clamp(s/m.cut):clamp((s-m.cut)/(m.duration-m.cut));
    const at=first?m.start:m.end;
    if(room==='underwater'){
      const amount=m.mode==='dive'?1-ease(f):ease(f);
      return {room,stage:'submerged',x:at.x,y:at.y-18*amount,face:at.face,
        pitch:(m.mode==='dive'?.75:-.60)*amount,visible:m.bottomLit};
    }
    const sink=m.mode==='dive'?ease(f):1-ease(f);
    return {room,stage:'waterline',x:at.x,y:at.y,face:at.face,sink};
  }
  if(first){
    const f=clamp(s/m.cut);
    const dx=m.shoreX-m.start.x,dy=m.waterY-m.start.y;
    const face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):'down';
    return {room,stage:'approach',x:mix(m.start.x,m.shoreX,f),y:mix(m.start.y,m.waterY,f),face};
  }
  const f=clamp((s-m.cut)/braceTime);
  if(f<1){
    // At first the deck hides the swimmer's legs. The palm reaches the
    // cap at (capX,124) and takes the weight as the traveller draws up a knee.
    const tuck=ease(clamp((f-.53)/.47));
    return {room,stage:'brace',f,x:mix(m.capX-11,m.dry.x,tuck),
      y:mix(144,127,ease(clamp(f/.53)))+9*tuck,face:'right'};
  }
  const walk=clamp((s-m.cut-braceTime)/Math.max(.001,m.duration-m.cut-braceTime));
  const face=Math.abs(m.end.x-m.dry.x)>Math.abs(m.end.y-m.dry.y)?(m.end.x>m.dry.x?'right':'left'):'down';
  return {room,stage:'walk',x:mix(m.dry.x,m.end.x,walk),y:mix(m.dry.y,m.end.y,walk),face:t>=1?m.end.face:face};
}

export function drawReservoirSwim(c,m,t,costumeAtlas,drawSwimmer){
  const p=swimPose(m,t),time=t*m.duration;
  if(p.stage==='submerged'){
    if(p.visible)drawSwimmer(c,p.room,p,time,true,costumeAtlas);
  }else if(p.stage==='waterline'){
    c.save();c.beginPath();c.rect(0,0,480,p.y+.8);c.clip();
    drawSwimmer(c,p.room,{...p,y:p.y+18*p.sink},time,false,costumeAtlas);c.restore();
    if(p.sink>.02){
      const age=m.mode==='dive'?p.sink:1-p.sink;
      c.strokeStyle=`rgba(179,211,200,${.48*Math.sin(Math.PI*age)})`;c.lineWidth=.8;
      c.beginPath();c.ellipse(p.x,p.y,6+age*15,1.4+age*3.5,0,0,Math.PI*2);c.stroke();
    }
  }else if(p.stage==='approach')drawSwimmer(c,p.room,p,time,true,costumeAtlas);
  else if(p.stage==='brace'){
    c.save();
    if(p.f<.66){
      c.beginPath();c.rect(0,0,480,124+ease(clamp((p.f-.49)/.17))*16);c.clip();
    }
    paintCharacter(c,p.x,p.y,'#bca071',p.face,0,false,{costumeAtlas,time,airborne:true,action:'pickup',actionProgress:.50});
    c.restore();
  }else paintCharacter(c,p.x,p.y,'#bca071',p.face,(time-m.cut-braceTime)*12,false,
    {costumeAtlas,time,moving:t<1,blend:t<1?1:0});
}
