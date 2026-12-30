import {ferryView} from './ferry-state.js';
import {reflectedPlate} from './wabe-reflection.js';
import {woodShadow,woodShape,woodSlope} from './wood-shadow.js';

// Slide only between two observations in the same place. A load, a change
// of bank or an invisible shadow must never drag a stripe across the map.
export function woodMotion(before,after,clock){
  if(before.room!==after.room||before.flipped!==after.flipped)return;
  if(before.room==='the_river'&&ferryView(before).onboard!==ferryView(after).onboard)return;
  const start=woodShadow(before),end=woodShadow(after);
  if(!start||!end||!start.moving||start.x===end.x&&start.y===end.y)return;
  return {start,clock,room:after.room,turn:after.turns};
}

function slidingPoint(s,clock,motion){
  if(!motion||motion.room!==s.room||motion.turn!==s.turns||clock-motion.clock>=.51)return;
  const shade=woodShadow(s);
  if(!shade)return;
  const u=Math.min(1,1-(clock-motion.clock)/.51),t=u*u*(3-2*u);
  return {x:shade.x+(motion.start.x-shade.x)*t,y:shade.y+(motion.start.y-shade.y)*t};
}

// A quick tap during the sweep follows the visible contact, while the
// navigator still walks to the reachable landing on the current turn.
export function woodContact(s,object,clock,motion){
  const p=slidingPoint(s,clock,motion);
  if(!p)return object;
  const shape=woodShape(s.room,p);
  if(reflectedPlate(s.room,s)&&!ferryView(s).onboard)shape.points=shape.points.map(([x,y])=>[480-x,y]);
  return {...object,pointerShape:shape};
}

// On the water, each ribbon catches a different part of the reflection.
// The boat and its occupants are painted afterwards, in front of the light.
function waterBand(c,time){
  c.save();
  c.scale(1,.82);
  const shade=c.createLinearGradient(-165,0,165,0);
  shade.addColorStop(0,'#091c2600');shade.addColorStop(.34,'#071527b5');
  shade.addColorStop(.66,'#081828cf');shade.addColorStop(1,'#0c283200');
  c.fillStyle=shade;
  for(let i=-18;i<=18;i++){
    const swell=1.5*Math.sin(i*1.3+time);
    c.globalAlpha=(1-Math.pow(Math.abs(i)/18,2.3))*(.72+.19*Math.cos(6*i+time));
    c.fillRect(-165,i+swell*.2,330,1.6);
  }
  c.globalCompositeOperation='screen';
  for(let i=0;i<73;i++){
    const x=112*Math.sin(i*37.5),y=16*Math.sin(i*23);
    const drift=3*Math.sin(i+time*1.6);
    c.globalAlpha=(.09+.17*Math.cos(i+time)**2)*(1-Math.abs(x)/140);
    c.fillStyle=x>45?'#ffe6a8':'#a3c5d9';
    c.fillRect(x+drift,y,2+i%10,.78);
  }
  c.restore();
}

export function drawWoodShade(c,s,clock,effects,motion){
  const shade=slidingPoint(s,clock,effects&&motion)||woodShadow(s);
  if(!shade)return;
  const {x,y}=shade;
  const bend=s.room==='the_bend'||s.room==='the_river';
  c.save();
  c.translate(x,y);c.rotate(woodSlope(s.room,y));
  // Keep the near bank's shade off the mesa, the gap and the hive.
  if(s.room==='chasms_brink'||s.room==='under_cliff')c.scale(.50,1);
  if(s.room==='the_river'&&ferryView(s).onboard){
    waterBand(c,effects?clock:0);
    c.restore();return;
  }
  // Let the dark body absorb the gold on the path. Over foliage it fades
  // out, leaving broken glints along the edge nearest the sun.
  c.scale(1,.58+y/370);
  const body=c.createLinearGradient(-132,0,132,0);
  for(const [p,color] of [[0,'#131f3200'],[.29,'#101a35aa'],[.48,'#0b152bdc'],[.68,'#0b1a31ba'],[1,'#161e3000']])
    body.addColorStop(p,color);
  c.fillStyle=body;
  for(const spread of [5,2,0]){
    c.globalAlpha=spread ? .28 : .72;
    c.beginPath();
    c.moveTo(-132,-9-spread);
    c.quadraticCurveTo(1,-19-spread,132,-7-spread);
    c.lineTo(132,4+spread);
    c.quadraticCurveTo(15,18+spread,-132,12+spread);
    c.closePath();c.fill();
  }
  c.globalCompositeOperation='screen';
  for(let i=0;i<22;i++){
    const offset=Math.sin(i*41.5)*56;
    const flicker=effects?Math.sin(clock*1.6+i*7):0;
    c.globalAlpha=(1-Math.abs(offset)/80)*(.58+.32*flicker);
    c.fillStyle=i%3?'#ffc971':'#ffeda2';
    c.fillRect(offset,(bend?14:-14)+Math.cos(i*9)*3,1+i%3,.9);
  }
  c.restore();
}
