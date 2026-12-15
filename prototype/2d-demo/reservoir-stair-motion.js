import {paintCharacter} from './character.js';
import {RANCH_RESERVOIR_LAYOUT as layout} from './ranch-reservoir-layout.js';

const stairFoot=[235,137],stairCrown=[235,104],platformStair=[234,202],waterLip=[236,129];
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const speed=96;
function walkAt(leg,distance,fallback){
  const d=Math.max(0,Math.min(leg.length,distance));
  const i=leg.distances.findIndex((v,index)=>index>0&&v>=d&&v>leg.distances[index-1]);
  if(i<0)return {x:leg.path.at(-1)[0],y:leg.path.at(-1)[1],face:fallback};
  const a=leg.path[i-1],b=leg.path[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const f=(d-leg.distances[i-1])/(leg.distances[i]-leg.distances[i-1]);
  return {x:mix(a[0],b[0],f),y:mix(a[1],b[1],f),
    face:Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')};
}
export function reservoirStairs(before,after,command,walkLeg){
  const from=before.room,to=after.room;
  const up=from==='south_reservoir'&&to==='edge_reservoir';
  const down=from==='edge_reservoir'&&to==='south_reservoir';
  const enter=from==='edge_reservoir'&&to==='reservoir'&&command!=='jump in water';
  if((!up&&!down&&!enter)||after.visual.effects===false||after.turns<=before.turns)return null;
  const start=before.visual.player,end=after.visual.player,mode=up?'up':down?'down':'enter';
  let approach=enter?waterLip:up?stairFoot:platformStair;
  if(up&&Math.abs(start.x-235)<13&&start.y<137)approach=[235,Math.max(124,start.y)];
  if(down&&Math.abs(start.x-234)<12&&start.y>202)approach=[234,Math.min(208,start.y)];
  const first=walkLeg(layout[from],start,approach);
  const last=enter?null:walkLeg(layout[to],up?platformStair:stairFoot,end);
  if(!first||(!enter&&!last))return null;
  const approachTime=first.length/speed;
  const actionTime=enter ? .85 : up ? (approach[1]-stairCrown[1])/49 : (251-approach[1])/60;
  const cut=approachTime+actionTime;
  const waterStart=enter?{x:235,y:204}:null;
  const finishTime=enter?Math.max(.27,Math.hypot(end.x-waterStart.x,end.y-waterStart.y)/63):last.length/speed;
  return {kind:'stairs',mode,from,to,start,end,approach,first,last,waterStart,approachTime,actionTime,cut,
    duration:cut+finishTime,shrouded:before.itemLoc?.shroud==='worn'};
}
export function reservoirStairPose(m,t){
  const time=clamp(t)*m.duration;
  if(time<m.approachTime)return {room:m.from,stage:'walk',...walkAt(m.first,time*speed,m.start.face)};
  if(time<m.cut){
    const f=clamp((time-m.approachTime)/m.actionTime);
    if(m.mode==='enter'){
      const rest=clamp(f/.34),slide=clamp((f-.34)/.66);
      // He turns sideways to sit down at the lip, then lowers his legs
      // over the wet side. The concrete lip stays visible in front of him.
      return {room:m.from,stage:'lower',f,slide,face:'right',x:mix(236,230,slide),
        y:129-3*rest+18*slide,waterline:mix(127,121,slide)};
    }
    const up=m.mode==='up',height=up?stairCrown[1]:251;
    return {room:m.from,stage:'steps',x:m.approach[0],y:mix(m.approach[1],height,f)-
      1.15*Math.abs(Math.sin(f*(up?6:7)*Math.PI)),face:up?'up':'down'};
  }
  if(m.mode==='enter'){
    const f=clamp((time-m.cut)/(m.duration-m.cut));
    return {room:m.to,stage:'swim',x:mix(m.waterStart.x,m.end.x,f),y:mix(m.waterStart.y,m.end.y,f),
      face:t>=1?m.end.face:'up'};
  }
  const pose=walkAt(m.last,(time-m.cut)*speed,m.end.face);
  return {room:m.to,stage:'walk',...pose,face:t>=1?m.end.face:pose.face};
}
export function drawReservoirStairs(c,m,t,costumeAtlas,drawSwimmer){
  const p=reservoirStairPose(m,t),time=t*m.duration,phase=(m.start.walk||0)+time*speed/46*Math.PI*2;
  if(p.stage==='swim'){
    drawSwimmer(c,p.room,p,time,t<1,costumeAtlas);
  }else if(p.stage==='lower'){
    c.save();
    if(p.slide>0){
      c.strokeStyle=`rgba(192,208,189,${.54*Math.sin(p.slide*Math.PI)})`;c.lineWidth=.75;
      c.beginPath();c.ellipse(p.x,p.waterline-1,4+p.slide*9,1+p.slide*1.6,0,0,Math.PI*2);c.stroke();
      c.beginPath();c.rect(0,0,480,p.waterline);c.clip();
    }
    paintCharacter(c,p.x,p.y,'#bca071',p.face,0,false,{costumeAtlas,time,airborne:p.slide>0,
      action:'pickup',actionProgress:Math.min(.5,p.f*1.65)*(1-p.slide)});
    c.restore();
  }else paintCharacter(c,p.x,p.y,'#bca071',p.face,phase,false,{costumeAtlas,time,moving:t<1,blend:t<1?1:0});
  if(m.mode!=='enter'){
    const fade=clamp(1-Math.abs(time-m.cut)/.07);
    if(fade){c.fillStyle=`rgba(67,51,34,${fade*.80})`;c.fillRect(0,0,480,288);}
  }
}
