import {wallTargets} from './ranch-wall.js';
import {paintCharacter} from './character.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_HOUSE_ACCESS_LAYOUT} from './ranch-house-access-layout.js';
import {RANCH_EAST_YARDS_LAYOUT} from './ranch-east-yards-layout.js';
import {findPath} from './world.js';

// The cap is the visible handhold in this view. On the yard paintings the
// near course of stone hides the boots when the traveller is behind it.
const walls={
  sw_yard:{layout:RANCH_HOUSE_ACCESS_LAYOUT.sw_yard,feet:[260,189],cap:[265,217],inside:true},
  sw_ranch:{layout:RANCH_PERIMETER_LAYOUT.sw_ranch,feet:[304,187],cap:[311,116]},
  se_yard:{layout:RANCH_EAST_YARDS_LAYOUT.se_yard,feet:[236,189],cap:[241,226],inside:true},
  se_ranch:{layout:RANCH_PERIMETER_LAYOUT.se_ranch,feet:[64,157],cap:[77,115]},
};
export function wallArrival(room){
  const wall=walls[room];
  return wall?{x:wall.feet[0],y:wall.feet[1],face:wall.inside?'up':'down',entrance:null}:null;
}
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const strideSpeed=92;
const timeToCut=.55, timeAfterCut=.49;
function leg(wall,player){
  const path=findPath(wall.layout,player,wall.feet);
  if(!path.length)return null;
  // Two grounded steps from the public path onto the bare strip by the stones.
  const [x,y]=wall.cap;
  path.push([x-12,y+(wall.inside?-9:16)]);
  const distances=[0];
  for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const length=distances.at(-1);
  return {path,distances,length,time:length/strideSpeed};
}
export function wallVaultMotion(before,after,command){
  const source=walls[before.room],target=walls[after.room];
  if(!source||wallTargets[before.room]!==after.room||after.turns<=before.turns||after.visual.effects===false||
    command!=='jump over wall')return null;
  const first=leg(source,before.visual.player),last=leg(target,after.visual.player);
  if(!first||!last)return null;
  const duration=first.time+timeToCut+timeAfterCut+last.time;
  return {kind:'wall_vault',from:before.room,to:after.room,start:before.visual.player,end:after.visual.player,
    shrouded:before.itemLoc?.shroud==='worn',first,last,duration,cut:(first.time+timeToCut)/duration};
}
function walking(leg,dist,fallbackFace,reverse){
  const d=Math.min(leg.length,Math.max(0,dist));
  const i=leg.distances.findIndex((n,index)=>index>0&&n>=d&&n>leg.distances[index-1]);
  if(i<0)return {foot:leg.path.at(-1),face:fallbackFace};
  const a=leg.path[i-1],b=leg.path[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const f=(d-leg.distances[i-1])/(leg.distances[i]-leg.distances[i-1]);
  const sign=reverse?-1:1,face=Math.abs(dx)>Math.abs(dy)?(dx*sign>0?'right':'left'):(dy*sign>0?'down':'up');
  return {foot:[mix(a[0],b[0],f),mix(a[1],b[1],f)],face};
}
export function wallVaultPose(m,t){
  const seconds=clamp(t)*m.duration,depart=t<m.cut;
  const room=depart?m.from:m.to,wall=walls[room],segment=depart?m.first:m.last;
  const since=seconds-m.first.time;
  const landing=timeToCut+timeAfterCut;
  const phase=(m.start.walk||0)+seconds*strideSpeed/46*Math.PI*2;
  if(since<=0||since>=landing){
    const dist=depart?seconds*strideSpeed:segment.length-(since-landing)*strideSpeed;
    const state=walking(segment,dist,depart?m.start.face:m.end.face,!depart);
    if(t<=0)return {room,foot:[m.start.x,m.start.y],face:m.start.face,phase,stage:'walk',vault:0};
    if(t>=1)return {room,foot:[m.end.x,m.end.y],face:m.end.face,phase,stage:'walk',vault:0};
    return {room,...state,phase,stage:'walk',vault:0};
  }
  // The crouched painted frame has its extended palm about eleven pixels
  // ahead of the boot. Pin that palm to the cap while the hips turn over it.
  const local=depart?since:landing-since;
  const vault=clamp(local/.29),swing=clamp((local-.23)/((depart?timeToCut:timeAfterCut)-.23));
  const angle=.96*Math.sin(swing*Math.PI/2);
  const [px,py]=wall.cap;
  const dx=-11,dy=3;
  const x=px+dx*Math.cos(angle)-dy*Math.sin(angle),y=py+dx*Math.sin(angle)+dy*Math.cos(angle);
  const base=segment.path.at(-1);
  const foot=[mix(base[0],x,vault),mix(base[1],y,vault)-3.2*Math.sin(vault*Math.PI)];
  return {room,foot,phase,vault,angle,stage:swing>0?'brace':(depart?'takeoff':'landing'),
    shadow:[foot[0]+2,mix(base[1]+1,wall.cap[1]+1,vault)],far:wall.inside};
}

export function drawWallVault(c,m,t,costumeAtlas){
  const p=wallVaultPose(m,t),[x,y]=p.foot,wall=walls[p.room];
  const options={costumeAtlas,time:t*m.duration};
  if(p.stage==='walk'){
    paintCharacter(c,x,y,'#bca071',p.face,p.phase,false,{...options,moving:t>0&&t<1,blend:1});
  }else{
    c.save();
    c.beginPath();c.ellipse(...p.shadow,6.6-p.vault*2,1.5-.5*p.vault,.1,0,Math.PI*2);
    c.fillStyle='rgba(51,37,22,.23)';c.fill();
    if(p.far){
      // Match the short, nearly horizontal top course at this handhold.
      c.beginPath();c.rect(0,0,480,wall.cap[1]+.8);c.clip();
    }
    c.translate(x,y);c.rotate(p.angle);
    paintCharacter(c,0,0,'#bca071','right',0,false,{...options,airborne:true,
      action:'pickup',actionProgress:.18+.32*p.vault});
    c.restore();
  }
  // The two illustrations frame the common wall from opposite distances.
  // Cut on the supported pose with a brief dip, while the palm stays planted.
  const cover=clamp(1-Math.abs(t-m.cut)*m.duration/.12);
  if(cover){c.fillStyle=`rgba(57,44,29,${cover})`;c.fillRect(0,0,480,288);}
}
