export const HONEY_DIP_SECONDS=1.25;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{const n=clamp(t);return n*n*(3-2*n);};

// The fingertip crosses the pictured surface once. The recoil is quicker
// than the approach; a previously washed hand repeats only the gesture.
export function honeyDipPose(age,coated,still=false){
  if(!(age>=0 && age<HONEY_DIP_SECONDS))return null;
  const t=still ? .49 : age;
  const lower=ease(t/.48),pull=ease((t-.54)/.23);
  return {x:94+8*(1-lower)+12*pull,y:35+26*lower-29*pull,
    gold:coated&&t<.49,ripple:clamp((t-.43)/.52)};
}
function oval(c,x,y,rx,ry,rotate,color){
  c.beginPath();c.ellipse(x,y,rx,ry,rotate,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function paintHand(c,pose){
  const sleeve=c.createLinearGradient(30,-24,36,-9);
  sleeve.addColorStop(0,'#a38d69');sleeve.addColorStop(.45,'#897555');sleeve.addColorStop(1,'#514d3e');
  c.fillStyle=sleeve;c.beginPath();c.moveTo(25,-18);c.lineTo(83,-37);
  c.lineTo(83,-15);c.lineTo(28,-6);c.quadraticCurveTo(24,-11,25,-18);c.closePath();c.fill();
  c.save();c.clip();c.lineWidth=.4;
  for(let i=0;i<90;i++){
    const x=23+(i*37)%64,y=-36+(i*19)%32;
    c.strokeStyle=i%3?'rgba(49,41,31,.26)':'rgba(231,207,159,.36)';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+3,y-1);c.stroke();
  }
  c.lineWidth=.8;c.strokeStyle='#6a5e49';c.beginPath();c.moveTo(29,-13);c.quadraticCurveTo(42,-13,58,-21);c.stroke();c.restore();
  c.fillStyle='#bdab8a';c.beginPath();c.moveTo(24,-17);c.lineTo(28,-19);c.lineTo(31,-6);c.lineTo(26,-5);c.closePath();c.fill();

  const skin=c.createLinearGradient(6,-17,12,0);
  skin.addColorStop(0,'#e0b18a');skin.addColorStop(.4,'#ca9976');skin.addColorStop(1,'#906448');
  c.fillStyle=skin;c.beginPath();
  c.moveTo(26,-17);c.lineTo(18,-15);c.quadraticCurveTo(11,-17,6,-13);
  c.lineTo(.6,-8);c.lineTo(-2,0);c.quadraticCurveTo(-2,2.2,-.2,1.4);c.lineTo(3.5,-5.1);
  c.lineTo(1.7,1.1);c.quadraticCurveTo(2,3.3,3.7,2.1);c.lineTo(7,-4);
  c.lineTo(5.8,.5);c.quadraticCurveTo(6.8,2.1,8.2,.8);c.lineTo(12,-4.8);
  c.quadraticCurveTo(15,-6,17,-6);c.lineTo(25,-5.6);c.lineTo(28,-6.4);c.closePath();c.fill();
  c.lineWidth=.55;c.strokeStyle='#a57859';c.beginPath();c.moveTo(12,-5.3);c.quadraticCurveTo(14,-9,17,-9.8);c.stroke();
  for(const [x,y] of [[5,-8],[8.3,-8.5],[11,-9.5],[21,-11],[1.7,-2.4]]){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+1,y-.4,x+1.8,y+.5);c.stroke();
  }
  oval(c,-.75,-.15,.65,1,-.2,'#d9ab8d');
  if(pose.gold){
    oval(c,2.7,.2,1.2,2,.4,'#b67d28');oval(c,.1,-1.1,.8,1.4,.55,'#d4a140');
    oval(c,2.5,-.4,.55,.75,0,'#f3d789');
  }
}
export function drawHoneyDip(c,age,coated,propImage,still=false){
  const pose=honeyDipPose(age,coated,still);
  if(!pose)return false;
  const plate=propImage('./assets/cottage-v2.webp');
  if(!plate)return false;
  c.save();c.translate(166,20);c.fillStyle='#19241e';c.fillRect(-2,-2,152,78);
  c.strokeStyle='#c5ae79';c.lineWidth=.8;c.strokeRect(-1,-1,150,76);
  c.beginPath();c.rect(0,0,148,74);c.clip();
  const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
  c.drawImage(plate,201*sx,83*sy,77*sx,38.5*sy,0,0,148,74);
  c.save();c.beginPath();c.rect(0,0,148,59.1);c.clip();
  c.translate(pose.x,pose.y);paintHand(c,pose);c.restore();
  if(pose.ripple>0 && pose.ripple<1){
    c.lineWidth=.7;c.strokeStyle='rgba(217,196,151,'+Math.sin(Math.PI*pose.ripple)*.9+')';
    c.beginPath();c.ellipse(96,59,2+6*pose.ripple,.5+2*pose.ripple,0,0,Math.PI*2);c.stroke();
  }
  c.restore();return true;
}
