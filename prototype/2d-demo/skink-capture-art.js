import {skinkArt,drawLizard} from './underground-skink-art.js';

export const litFissure={x:234,y:190};
const eastMouth={x:461,y:133};
const smooth=t=>{const p=Math.max(0,Math.min(1,t));return p*p*(3-2*p);};
const mix=(a,b,t)=>a+(b-a)*t;
function hand(player){
  return {x:player.x+(['left','up'].includes(player.face)?-4.8:4.8),y:player.y-12};
}
function groundPose(x,y,right=false,stride=0){
  return {x,y,right,tilt:0,width:5.8,stride,visible:1};
}
export function circlePose(player,t){
  const phase=t*3.7;
  return groundPose(player.x+10*Math.cos(phase),player.y-1+3.8*Math.sin(phase),Math.sin(phase)<0,Math.sin(phase*4.4));
}
export function skinkBodyTarget(room,view,player,t){
  if(!view.held && !view.canTake)return null;
  const grip=view.held,point=grip?hand(player):circlePose(player,t);
  return {id:room+(grip?':skink-hand':':circling-skink'),kind:grip?'skink_hand':'skink_feet',
    label:grip?'手中的石龙子':'脚边的石龙子',baked:true,actorRelative:true,
    x:player.x,y:player.y,radius:14,pointerShape:{kind:'ellipse',x:point.x,y:point.y,rx:5.4,ry:3.6,priority:3},
    physicalHint:grip?'收进口袋':'捉住',actions:[{label:grip?'收进口袋':'捉住',command:grip?'put skink in pocket':'take skink'}]};
}
export function captureBeat(before,after,room){
  if(before.held && !after.held && !after.pocketed)
    return after.stage==='crevice'?'slip-crevice':after.stage==='west'?'slip-west':'slip-away';
  if(room==='underground_1' && ['west','crevice','inactive'].includes(before.stage)){
    if(after.stage==='circling')return before.stage==='west'?'bend-back':'turn-back';
    if(after.stage==='middle')return before.stage==='west'?'bend-east':'flush-east';
  }
  // A second flash in the middle room is a floor sighting, not an escape from the hand.
  return null;
}
export function captureCue(kind,text,last){
  if(last)return true;
  return ['flush-east','turn-back','bend-east','bend-back'].includes(kind)?/scurries away into the east tunnel|向东侧隧道逃去/.test(text):
    /wiggles out of your grasp|scrambles away|从你手中挣脱|慌忙向西/.test(text);
}
function alongPath(points,progress){
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
  let distance=lengths.reduce((a,b)=>a+b,0)*Math.min(1,Math.max(0,progress));
  for(let i=0;i<lengths.length;i++){
    if(distance<=lengths[i]||i===lengths.length-1){
      const a=points[i],b=points[i+1],t=distance/Math.max(lengths[i],.01);
      const pose=groundPose(mix(a.x,b.x,t),mix(a.y,b.y,t),b.x>a.x,Math.sin(distance*1.5));
      pose.tilt=Math.max(-.65,Math.min(.65,Math.atan2(a.y-b.y,Math.abs(b.x-a.x)||1)));
      return pose;
    }
    distance-=lengths[i];
  }
}
export function capturePose(beat,age,player){
  if(!beat||age==null||age<0)return null;
  const feet={x:player.x,y:player.y-1},held=hand(player);
  if(['flush-east','turn-back','bend-east','bend-back'].includes(beat)){
    // After the player brings a lamp back to the middle, the animal
    // approaches the east bend along the floor, not out of the wood again.
    const path=beat.startsWith('bend-')?[{x:313,y:160},{x:375,y:155},eastMouth]:
      [litFissure,{x:233,y:178},feet,{x:405,y:154},eastMouth];
    if(age<1.6)return alongPath(path,smooth(age/1.6));
    if((beat==='turn-back'||beat==='bend-back')&&age<2.64)
      return alongPath([eastMouth,{x:Math.min(446,feet.x+42),y:(feet.y+eastMouth.y)/2},feet],smooth((age-1.6)/1.04));
    return null;
  }
  if(age>=1.32)return null;
  const target=beat==='slip-crevice'?litFissure:beat==='slip-west'?{x:23,y:126}:
    {x:Math.min(473,player.x+34),y:player.y-3};
  const pose=alongPath([held,feet,target],smooth(age/1.32));
  pose.visible=1-smooth((age-1.05)/.27);
  return pose;
}
export function paintCaptureSkink(c,pose,propImage){
  if(!pose)return;
  const art=propImage(skinkArt);
  if(art)drawLizard(c,art,pose,pose.width);
}
export function heldSkinkPose(player,t){
  const p=hand(player),pose=groundPose(p.x,p.y,player.face==='left',Math.sin(t*13));
  pose.width=4.7;pose.tilt=.37*Math.sin(t*9);return pose;
}
export function drawFissureLight(c,t){
  c.save();c.translate(litFissure.x,litFissure.y);
  const strength=.89+.11*Math.sin(t*2.7);
  c.globalAlpha=strength;
  const glow=c.createRadialGradient(0,0,0,0,0,10);
  glow.addColorStop(0,'rgba(171,206,145,.47)');glow.addColorStop(.32,'rgba(116,172,123,.20)');
  glow.addColorStop(1,'rgba(83,130,102,0)');
  c.scale(.58,1);c.fillStyle=glow;c.fillRect(-10,-10,20,20);
  c.strokeStyle='rgba(184,211,156,.78)';c.lineWidth=.65;
  c.beginPath();c.moveTo(.7,-3.6);c.lineTo(-.6,-1);c.lineTo(-.9,2.3);c.lineTo(-1.5,4.1);c.stroke();c.restore();
}

export const SKINK_POCKET_SECONDS=1.6;
export function skinkGripCut(before,after){
  if(!before.held && after.held)return 'hold';
  if(before.held && after.pocketed)return 'pocket';
  return null;
}
export function drawSkinkGrip(c,kind,age,propImage,still=false){
  if((kind!=='hold' && kind!=='pocket') || !(age>=0) || (kind==='pocket' && age>=SKINK_POCKET_SECONDS))return false;
  const sheet=propImage('./assets/skink-hand-pocket-v1.webp');
  if(!sheet)return false;
  const w=126,h=63,frameHeight=sheet.naturalHeight/3;
  c.save();c.translate(177,17);c.fillStyle='#20251e';c.fillRect(-2,-2,w+4,h+4);
  c.strokeStyle='#b6a477';c.lineWidth=.74;c.strokeRect(-1,-1,w+2,h+2);
  const frame=i=>c.drawImage(sheet,0,i*frameHeight,sheet.naturalWidth,frameHeight,0,0,w,h);
  if(kind==='hold')frame(0);
  // Cut on the pocket closing. Overlapping the two hand poses would
  // double the thumb and fingertips while the animal is going inside.
  else frame(still || age>=.78 ? 2 : 1);
  c.restore();return true;
}
