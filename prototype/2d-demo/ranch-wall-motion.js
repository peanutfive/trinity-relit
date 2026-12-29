import {wallTargets} from './ranch-wall.js';
import {paintCharacter} from './character.js';
import {RANCH_PERIMETER_LAYOUT} from './ranch-perimeter-layout.js';
import {RANCH_HOUSE_ACCESS_LAYOUT} from './ranch-house-access-layout.js';
import {RANCH_EAST_YARDS_LAYOUT} from './ranch-east-yards-layout.js';
import {RANCH_DECK_LAYOUT} from './ranch-deck-layout.js';
import {closestOnSegment,findPath,isSegmentWalkable} from './world.js';

// A cap is the painted handhold, and base is the last grounded step. Rim
// slopes follow the local masonry where the actor passes behind a course.
const walls={
  sw_yard:{layout:RANCH_HOUSE_ACCESS_LAYOUT.sw_yard,feet:[260,189],cap:[265,217],rim:0},
  sw_ranch:{layout:RANCH_PERIMETER_LAYOUT.sw_ranch,feet:[304,187],cap:[311,116]},
  se_yard:{layout:RANCH_EAST_YARDS_LAYOUT.se_yard,feet:[236,189],cap:[241,226],rim:0},
  se_ranch:{layout:RANCH_PERIMETER_LAYOUT.se_ranch,feet:[64,157],cap:[77,115]},
  back_yard:{layout:RANCH_HOUSE_ACCESS_LAYOUT.back_yard,feet:[239,58],cap:[239,18],base:[228,48],capScale:.60},
  nw_ranch:{layout:RANCH_PERIMETER_LAYOUT.nw_ranch,feet:[329,91],cap:[334,107],base:[323,98],rim:-.025},
  ne_yard:{layout:RANCH_EAST_YARDS_LAYOUT.ne_yard,feet:[283,104],cap:[285,27],base:[273,61]},
  ne_ranch:{layout:RANCH_PERIMETER_LAYOUT.ne_ranch,feet:[163,94],cap:[158,118],base:[168,107],rim:.31,mirror:-1},
  front_yard:{layout:RANCH_PERIMETER_LAYOUT.front_yard,feet:[192,211],cap:[149,191],base:[169,206],face:'right',mirror:-1},
  front_deck:{layout:RANCH_DECK_LAYOUT.front_deck,feet:[302,131],cap:[351,111],base:[333,125],face:'left'},
};
const westBackWall={layout:walls.back_yard.layout,feet:[53,154],cap:[21,153],base:[38,166],mirror:-1};
export function wallArrival(room){
  const wall=walls[room];
  return wall?{x:wall.feet[0],y:wall.feet[1],face:wall.face??(wall.rim!=null?'up':'down'),entrance:null}:null;
}
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const strideSpeed=92;
const timeToCut=.55, timeAfterCut=.49;
function leg(room,player){
  let wall=walls[room];
  if(room==='back_yard'){
    const distance=([x,y])=>Math.hypot(player.x-x,player.y-y);
    if(distance(westBackWall.feet)<distance(wall.feet))wall=westBackWall;
  }
  // Two grounded steps from the public path onto the bare strip by the stones.
  const [x,y]=wall.cap;
  const base=wall.base??[x-12,y+(wall.rim!=null?-9:16)];
  // Someone already on the last stretch would have to turn away from the
  // wall to visit the usual approach. Keep their feet on the clear strip.
  const join=closestOnSegment(player,wall.feet,base);
  const pastApproach=join.x!==wall.feet[0]||join.y!==wall.feet[1];
  const onStrip=pastApproach&&Math.hypot(player.x-join.x,player.y-join.y)<=5&&
    isSegmentWalkable(wall.layout,player,join);
  const path=findPath(wall.layout,player,onStrip?join:wall.feet);
  if(!path.length)return null;
  path.push(base);
  const distances=[0];
  for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const length=distances.at(-1);
  return {path,distances,length,time:length/strideSpeed,cap:wall.cap,mirror:wall.mirror??1,rim:wall.rim,capScale:wall.capScale??1};
}
export function wallVaultMotion(before,after,command){
  const source=walls[before.room],target=walls[after.room];
  if(!source||!target||wallTargets[before.room]!==after.room||after.turns<=before.turns||after.visual.effects===false||
    command!=='jump over wall')return null;
  const first=leg(before.room,before.visual.player),last=leg(after.room,after.visual.player);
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
  const room=depart?m.from:m.to,segment=depart?m.first:m.last;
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
  const [px,py]=segment.cap;
  // On the remote north wall the stones and figures are both smaller.
  // Ease into that perspective and keep the hand touching the same stone.
  const scale=mix(1,segment.capScale,vault),dx=-11*scale,dy=3*scale;
  const x=px+segment.mirror*(dx*Math.cos(angle)-dy*Math.sin(angle)),y=py+dx*Math.sin(angle)+dy*Math.cos(angle);
  const base=segment.path.at(-1);
  const foot=[mix(base[0],x,vault),mix(base[1],y,vault)-3.2*Math.sin(vault*Math.PI)];
  return {room,foot,phase,vault,angle,stage:swing>0?'brace':(depart?'takeoff':'landing'),
    shadow:[foot[0]+2,mix(base[1]+1,py+1,vault)],scale,cap:segment.cap,mirror:segment.mirror,rim:segment.rim};
}

export function drawWallVault(c,m,t,costumeAtlas){
  const p=wallVaultPose(m,t),[x,y]=p.foot;
  const options={costumeAtlas,time:t*m.duration};
  if(p.stage==='walk'){
    paintCharacter(c,x,y,'#bca071',p.face,p.phase,false,{...options,moving:t>0&&t<1,blend:1});
  }else{
    c.save();
    c.beginPath();c.ellipse(...p.shadow,6.6-p.vault*2,1.5-.5*p.vault,.1,0,Math.PI*2);
    c.fillStyle='rgba(51,37,22,.23)';c.fill();
    if(p.rim!=null){
      const [hx,hy]=p.cap;
      c.beginPath();c.moveTo(0,0);c.lineTo(480,0);
      c.lineTo(480,hy+.8+(480-hx)*p.rim);c.lineTo(0,hy+.8-hx*p.rim);c.closePath();c.clip();
    }
    c.translate(x,y);c.scale(p.mirror*p.scale,p.scale);c.rotate(p.angle);
    paintCharacter(c,0,0,'#bca071','right',0,false,{...options,airborne:true,
      action:'pickup',actionProgress:.18+.32*p.vault});
    c.restore();
  }
  // The two illustrations frame the common wall from opposite distances.
  // Cut on the supported pose with a brief dip, while the palm stays planted.
  const cover=clamp(1-Math.abs(t-m.cut)*m.duration/.12);
  if(cover){c.fillStyle=`rgba(57,44,29,${cover})`;c.fillRect(0,0,480,288);}
}
