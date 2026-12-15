import {paintCharacter} from './character.js';
import {RANCH_RESERVOIR_LAYOUT} from './ranch-reservoir-layout.js';

// Feet on the two paintings, from the foot of the stairs to the rim.
const stairFoot=[235,137],stairTop=[235,104],platformTop=[234,202],lip=[236,129];
const speed=103,stairTime=.66,crouchTime=.21,flightTime=.57,splashTime=.94;
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;

export function reservoirPlunge(before,after,command,walkLeg){
  const from=before.room,long=from==='south_reservoir';
  if((!long&&from!=='edge_reservoir')||after.room!=='reservoir'||command!=='jump in water'||
    after.turns<=before.turns||after.visual.effects===false)return null;
  const start=before.visual.player,end=after.visual.player;
  // Someone already standing on the bottom tread can continue climbing from it.
  const stairStart=long&&Math.abs(start.x-stairFoot[0])<13&&start.y<stairFoot[1]
    ?[stairFoot[0],Math.max(start.y,124)]:stairFoot;
  const shore=long?walkLeg(RANCH_RESERVOIR_LAYOUT.south_reservoir,start,stairStart):null;
  const edge=walkLeg(RANCH_RESERVOIR_LAYOUT.edge_reservoir,long?platformTop:start,lip);
  if((long&&!shore)||!edge)return null;
  const shoreTime=long?shore.length/speed:0;
  const stairCut=long?shoreTime+stairTime*(stairStart[1]-stairTop[1])/(stairFoot[1]-stairTop[1]):0;
  const takeoff=stairCut+edge.length/speed+crouchTime,impact=takeoff+flightTime;
  return {kind:'plunge',from,to:after.room,start,end,shrouded:before.itemLoc?.shroud==='worn',
    stairStart,shore,edge,shoreTime,stairCut,takeoff,impact,duration:impact+splashTime};
}

function walkPose(leg,time,fallback){
  const dist=Math.min(leg.length,Math.max(0,time*speed));
  const i=leg.distances.findIndex((d,index)=>index>0&&d>=dist&&d>leg.distances[index-1]);
  if(i<0)return {x:leg.path.at(-1)[0],y:leg.path.at(-1)[1],face:fallback};
  const a=leg.path[i-1],b=leg.path[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const f=(dist-leg.distances[i-1])/(leg.distances[i]-leg.distances[i-1]);
  const face=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
  return {x:mix(a[0],b[0],f),y:mix(a[1],b[1],f),face};
}
export function plungePose(m,t){
  const time=clamp(t)*m.duration;
  if(time<m.shoreTime)return {room:m.from,stage:'walk',...walkPose(m.shore,time,m.start.face)};
  if(time<m.stairCut){
    const f=clamp((time-m.shoreTime)/(m.stairCut-m.shoreTime));
    const stair=(m.stairStart[1]-stairTop[1])/5;
    return {room:'south_reservoir',stage:'stairs',x:stairTop[0],face:'up',
      y:mix(m.stairStart[1],stairTop[1],f)-1.1*Math.abs(Math.sin(f*stair*Math.PI))};
  }
  if(time<m.takeoff-crouchTime)return {room:'edge_reservoir',stage:'walk',...walkPose(m.edge,time-m.stairCut,'up')};
  if(time<m.takeoff)return {room:'edge_reservoir',stage:'push',x:lip[0],y:lip[1],face:'up',
    f:clamp((time-m.takeoff+crouchTime)/crouchTime)};
  if(time<m.impact){
    const f=clamp((time-m.takeoff)/flightTime),lift=4*f*(1-f);
    const entry=clamp((f-.76)/.24);
    return {room:'edge_reservoir',stage:'leap',face:'up',f,lift,x:mix(lip[0],226,f),waterY:mix(lip[1],95,f),
      y:mix(lip[1],95,f)-20*lift+19*entry*entry};
  }
  return {room:'reservoir',stage:'splash',...m.end,f:clamp((time-m.impact)/splashTime)};
}

function drawSplash(c,m,p,costumeAtlas,drawSwimmer){
  const {x,y,f}=p;
  if(f>.15){
    const rise=clamp((f-.15)/.41);
    c.save();
    if(rise<1){c.beginPath();c.rect(0,0,480,y+1);c.clip();}
    drawSwimmer(c,'reservoir',{...m.end,y:y+14*(1-rise)**2},f,false,costumeAtlas);
    c.restore();
  }
  for(let i=0;i<3;i++){
    const a=(f-i*.10)/(1-i*.10);
    if(a<0||a>=1)continue;
    c.strokeStyle=`rgba(200,218,202,${.74*(1-a)})`;c.lineWidth=.8;
    c.beginPath();c.ellipse(x,y,3+a*24,.8+a*5.1,0,0,Math.PI*2);c.stroke();
  }
  const spray=clamp(f/.69);
  if(spray>=1)return;
  c.fillStyle=`rgba(213,228,216,${1-spray})`;
  for(let i=0;i<13;i++){
    const dx=(i-6)*3.65,dy=(9+i*7%16)*4*spray*(1-spray);
    c.fillRect(x+dx*(.21+.79*spray),y-dy+Math.abs(dx)*spray*.065,1.2,1+2*(1-spray));
  }
}
export function drawPlunge(c,m,t,costumeAtlas,drawSwimmer){
  const p=plungePose(m,t),time=clamp(t)*m.duration;
  const phase=(m.start.walk||0)+time*speed/46*Math.PI*2;
  const options={costumeAtlas,time};
  if(p.stage==='splash'){
    drawSplash(c,m,p,costumeAtlas,drawSwimmer);
  }else if(p.stage==='leap'){
    c.save();
    c.fillStyle=`rgba(36,47,39,${.15-.08*p.lift})`;
    c.beginPath();c.ellipse(p.x+2,p.waterY,6-2*p.lift,1.5,0,0,Math.PI*2);c.fill();
    if(p.y>p.waterY){
      // Let the boots break the water in the wide shot before the splash cut.
      c.strokeStyle='rgba(199,218,201,.66)';c.lineWidth=.8;
      c.beginPath();c.ellipse(p.x,p.waterY,3+(p.y-p.waterY)*.35,1.7,0,0,Math.PI*2);c.stroke();
      c.beginPath();c.rect(0,0,480,p.waterY+.4);c.clip();
    }
    c.translate(p.x,p.y);c.rotate(-.12*p.lift-.13*p.f);
    paintCharacter(c,0,0,'#bca071','up',phase,false,{...options,airborne:true,
      action:'pickup',actionProgress:.43*(1-p.f),moving:true,blend:.85});
    c.restore();
  }else{
    const prep=p.stage==='push';
    paintCharacter(c,p.x,p.y,'#bca071',p.face,phase,false,{...options,moving:!prep,blend:prep?0:1,
      action:prep?'pickup':null,actionProgress:prep ? .43*p.f : 0});
  }
  if(m.shore){
    const cover=clamp(1-Math.abs(time-m.stairCut)/.075);
    if(cover){c.fillStyle=`rgba(66,53,37,${cover*.88})`;c.fillRect(0,0,480,288);}
  }
}
