import {woodShadow,woodShape,woodSlope} from './wood-shadow.js';

// Slide only between two observations in the same place. A load, a change
// of bank or an invisible shadow must never drag a stripe across the map.
export function woodMotion(before,after,clock){
  if(before.room!==after.room||before.flipped!==after.flipped)return;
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
  if(s.flipped)shape.points=shape.points.map(([x,y])=>[480-x,y]);
  return {...object,pointerShape:shape};
}

export function drawWoodShade(c,s,clock,effects,motion){
  const shade=slidingPoint(s,clock,effects&&motion)||woodShadow(s);
  if(!shade)return;
  const {x,y}=shade;
  const bend=s.room==='the_bend';
  c.save();
  c.translate(x,y);c.rotate(woodSlope(s.room,y));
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
