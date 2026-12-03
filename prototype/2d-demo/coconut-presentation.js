// The real coconut stays in itemLoc. Only its transient milk has a separate
// painted target, so a second shell can never be picked up from a puddle.
import {PACIFIC_COCONUT_REGIONS} from './pacific-art.js';
export {coconutMilkHotspot} from './coconut-controls.js';

const atlas='./assets/pacific-props-v1.png';
const whole=PACIFIC_COCONUT_REGIONS.whole;

function ellipse(c,x,y,rx,ry,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function paintShell(c,x,y,view,clock,imageAt,hand){
  const sheet=imageAt(atlas);
  const width=hand?7:8.8;
  const scale=width/whole.source[2];
  c.save();c.translate(x,y);
  if(!hand)ellipse(c,.65,.3,3.8,1.1,'rgba(40,32,19,.29)');
  if(sheet){
    const [sx,sy,sw,sh]=whole.source;
    c.imageSmoothingEnabled=true;
    c.drawImage(sheet,sx,sy,sw,sh,(sx-whole.foot[0])*scale,(sy-whole.foot[1])*scale,sw*scale,sh*scale);
  }else{
    ellipse(c,0,-3.6,width*.46,3.8,'#765330');
    ellipse(c,-1.1,-4.6,2.2,2.5,'#9a7444');
  }
  if(view.cracked){
    c.scale(hand?.8:1,hand?.8:1);
    c.beginPath();c.moveTo(-1.2,-7.6);c.lineTo(.65,-5.5);c.lineTo(-.25,-4.1);c.lineTo(2,-2.8);
    c.strokeStyle='#402b20';c.lineWidth=1.15;c.stroke();
    if(view.milk){
      c.beginPath();c.moveTo(.65,-5.5);c.lineTo(.05,-4.1);c.lineTo(2,-2.9);
      c.strokeStyle='#e9dcb8';c.lineWidth=.65;c.stroke();
      const t=(clock*(view.remaining===2?2:1))%1;
      ellipse(c,2.4,-2.1+t*(hand?4:1.8),.54,.7,'#efe6c9');
    }
  }
  c.restore();
}
function paintMilk(c,object,view,clock){
  const {x,y}=object,source=object.visualOptions.source;
  const dx=x-source.x,dy=y-source.y;
  const phase=clock*2;
  c.save();
  c.beginPath();c.moveTo(source.x+Math.sign(dx)*2,source.y-.6);
  c.quadraticCurveTo(source.x+dx*.38,source.y+dy*.9,x,y);
  c.strokeStyle='rgba(224,210,172,.77)';c.lineWidth=view.remaining===2?1:.65;c.stroke();
  ellipse(c,x+.2,y+.45,4.2,1.7,'rgba(75,57,40,.4)');
  ellipse(c,x,y,3.9,1.45,'#cdbf9e');
  ellipse(c,x-.8+.2*Math.sin(phase),y-.25,2.6,.68,'#ede4c8');
  c.restore();
}
export function drawGroundCoconut(c,object,view,clock,imageAt){
  if(object.kind==='coconut_milk'){
    if(view.milk && !view.held)paintMilk(c,object,view,clock);
    return true;
  }
  if(object.itemId!=='coconut')return false;
  if(!view.local||view.held||view.shattered)return true;
  paintShell(c,object.x,object.y,view,clock,imageAt,false);
  return true;
}
export function coconutHandPoint(player){
  const dx=player.face==='left'?-4.3:player.face==='right'?4.3:player.face==='up'?-5:4;
  return {x:player.x+dx,y:player.y-10};
}
export function drawHeldCoconut(c,player,view,clock,imageAt){
  if(!view.held||view.shattered)return;
  const p=coconutHandPoint(player);
  paintShell(c,p.x,p.y,view,clock,imageAt,true);
}

export const COCONUT_SHATTER_SECONDS=.6;
// Debris and spray are a one-shot effect at the pre-action item position.
export function drawShatteredCoconut(c,age,point,wasWet){
  if(!point||!(age>=0 && age<COCONUT_SHATTER_SECONDS))return false;
  const t=age/COCONUT_SHATTER_SECONDS;
  c.save();c.translate(point.x,point.y-2);c.globalAlpha*=1-t*t;
  for(const [dx,dy,spin] of [[-6,1,2],[4,2,-3],[2,-2,2],[-2,-1,-2]]){
    c.save();c.translate(dx*t,dy*t-12*t*(1-t));c.rotate(t*spin);
    c.fillStyle='#735031';c.beginPath();c.moveTo(-1.6,0);c.lineTo(-.3,-2);
    c.lineTo(1.3,-.6);c.closePath();c.fill();c.restore();
  }
  if(wasWet){
    for(const [dx,dy] of [[-7,0],[6,-1],[2,-3],[-4,-4]])
      ellipse(c,dx*t,dy*t-19*t*(1-t),.65,.86,'#efe3c9');
  }
  c.restore();return true;
}
