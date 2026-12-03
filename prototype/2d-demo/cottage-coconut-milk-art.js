import {PACIFIC_COCONUT_REGIONS} from './pacific-art.js';

export const CAULDRON_MILK_SECONDS=1.25;
const frame={x:166,y:20,w:148,h:74};
// Plate coordinates are 480 by 288 in the scene renderer. This crop includes
// the actual iron lip; the graphical inset has its own clipped coordinate space.
const crop={x:201,y:83,w:77,h:38.5};
const boil={x:(251-crop.x)*frame.w/crop.w,y:(111-crop.y)*frame.h/crop.h};
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{const t=clamp(n);return t*t*(3-2*t);};

function path(c,color,draw){
  c.beginPath();draw();c.closePath();c.fillStyle=color;c.fill();
}
function shapeGradient(c,x0,y0,x1,y1,stops){
  const g=c.createLinearGradient(x0,y0,x1,y1);
  for(const [t,col] of stops)g.addColorStop(t,col);
  return g;
}
function hand(c,angle,propImage){
  // Back of a right hand lit from the same warm direction as the pot.
  // Both forearm and cuff continue past the crop. The thumb is painted LAST.
  const skin=shapeGradient(c,7,-8,14,10,[[0,'#ad7952'],[.28,'#d2a276'],[.55,'#c68f65'],[1,'#785337']]);
  const cloth=shapeGradient(c,48,0,38,18,[[0,'#a78f69'],[.45,'#827153'],[1,'#4d493b']]);
  path(c,cloth,()=>{
    c.moveTo(20,-2);c.lineTo(69,11);c.lineTo(69,32);c.lineTo(19,11);
    c.quadraticCurveTo(17,4,20,-2);
  });
  c.save();c.clip();
  // Worn twill and a soft crease continuing into the off-frame elbow.
  for(let i=0;i<100;i++){
    const x=20+(i*37)%52,y=-2+(i*23)%34;
    c.lineWidth=.36;c.strokeStyle=i%3?'rgba(46,40,32,.23)':'rgba(225,199,145,.28)';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+2.8,y+1.4);c.stroke();
  }
  c.lineWidth=1.1;c.strokeStyle='rgba(58,48,34,.37)';
  c.beginPath();c.moveTo(22,4);c.quadraticCurveTo(35,6,47,15);c.stroke();
  c.restore();
  path(c,'#b29b75',()=>{
    c.moveTo(18,-3);c.lineTo(23,-2);c.lineTo(21,12);c.lineTo(17,10);
    c.quadraticCurveTo(15,3,18,-3);
  });
  path(c,skin,()=>{
    c.moveTo(20,-1);c.quadraticCurveTo(15,-2,13,-5);
    c.bezierCurveTo(11,-10,5,-11,2,-9);c.lineTo(-3,-8);
    c.bezierCurveTo(-5,-7,-4,-5,-2,-5);c.lineTo(4,-5);
    c.lineTo(1,5);c.bezierCurveTo(6,10,11,8,17,10);c.lineTo(20,10);
  });
  c.save();c.clip();
  c.strokeStyle='rgba(125,76,48,.42)';c.lineWidth=.65;
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(11+i*1.2,-.6+i*.9);c.quadraticCurveTo(13+i*1.2,2+i*.9,12+i*1.2,5+i*.9);c.stroke();
  }
  c.restore();
  c.save();c.rotate(angle);
  const shell=PACIFIC_COCONUT_REGIONS.whole,texture=propImage('./assets/pacific-props-v1.png');
  if(texture)c.drawImage(texture,...shell.source,-9,-9.6,18,19.2);
  else{c.fillStyle='#775536';c.beginPath();c.ellipse(0,0,8,9,0,0,Math.PI*2);c.fill();}
  c.beginPath();c.moveTo(-4,0);c.lineTo(-1.6,2.1);c.lineTo(-3,4);c.lineTo(-1.5,7);
  c.lineWidth=1;c.strokeStyle='#4e3425';c.stroke();c.restore();
  path(c,skin,()=>{
    c.moveTo(14,-3);c.quadraticCurveTo(10,-8,6,-7);
    c.bezierCurveTo(4,-6,3,-4,2,-2);c.bezierCurveTo(1,1,3,2,5,1);
    c.lineTo(9,-3);c.lineTo(13,0);
  });
  for(const [i,y] of [2.5,5.4,7.6].entries()){
    path(c,i===2?'#ac7951':skin,()=>{
      c.moveTo(11,y-2);c.quadraticCurveTo(9,y-1,7-i*.7,y-.6);
      c.lineTo(4-i*.4,y-1);c.quadraticCurveTo(1.8-i*.4,y,3.2-i*.4,y+1.1);
      c.quadraticCurveTo(7,y+3,11,y);
    });
  }
}
export function drawCauldronMilk(c,age,propImage,reducedMotion=false){
  if(!(age>=0 && age<CAULDRON_MILK_SECONDS))return false;
  const plate=propImage('./assets/cottage-v2.webp');
  if(!plate)return false;
  const time=reducedMotion?.57:age;
  const tilt=ease(time/.26)*(1-ease((time-.91)/.34));
  const x=boil.x+8+(1-tilt)*9,y=boil.y-27+(1-tilt)*4;
  c.save();c.translate(frame.x,frame.y);
  c.fillStyle='#19241e';c.fillRect(-2,-2,frame.w+4,frame.h+4);
  c.strokeStyle='#c5ae79';c.lineWidth=.8;c.strokeRect(-1,-1,frame.w+2,frame.h+2);
  c.beginPath();c.rect(0,0,frame.w,frame.h);c.clip();
  c.drawImage(plate,crop.x*plate.naturalWidth/480,crop.y*plate.naturalHeight/288,
    crop.w*plate.naturalWidth/480,crop.h*plate.naturalHeight/288,0,0,frame.w,frame.h);
  c.save();c.translate(x,y);hand(c,tilt*.75,propImage);c.restore();
  for(const start of [.27,.40,.55,.72]){
    const fall=(time-start)/.21;
    if(fall<0||fall>=1.45)continue;
    c.beginPath();
    if(fall<1){
      c.fillStyle='#e6dab8';
      c.ellipse(boil.x+1.3*(1-fall),boil.y-20*(1-fall*fall),.75,1+.55*fall,0,0,Math.PI*2);c.fill();
    }else{
      const r=(fall-1)/.45;c.strokeStyle='rgba(227,207,164,'+(1-r)+')';c.lineWidth=.75;
      c.ellipse(boil.x,boil.y,1+4*r,.45+r,0,0,Math.PI*2);c.stroke();
    }
  }
  c.restore();return true;
}

export function drawMilkRipple(c,age){
  if(!(age>=.44 && age<1.1))return;
  const t=(age-.44)/.66;
  c.save();c.globalAlpha*=Math.sin(Math.PI*t)*.65;
  c.strokeStyle='#d6c4a3';c.lineWidth=.55;c.beginPath();
  c.ellipse(251,111,1+3.6*t,.45+.75*t,0,0,Math.PI*2);c.stroke();c.restore();
}
