// Both poses share the collar, the anchor in the concrete, and the floor
// contact. The light tilts around the axis of the painted roof lamp.
const clamp=x=>Math.max(0,Math.min(1,x));
export function crossingBeam(text){
  if(/beam sweeps southwest|探照灯光向西南/.test(text))return -1;
  if(/beam sweeps northeast|探照灯光向东北/.test(text))return 1;
  return 0;
}
// At the far end of the road, the pool of light narrows into the distance.
export function drawCrossingBeam(c,direction,age){
  if(!direction||age<0||age>2.6)return;
  const p=age/2.6,u=direction===1?p:1-p;
  c.save();c.globalCompositeOperation='screen';
  c.globalAlpha=.82*Math.min(1,p*6,(1-p)*6);
  c.translate(12+411*u,235-137*u);c.rotate(-.32);c.scale(1.2-u*.69,.41-u*.23);
  const g=c.createRadialGradient(0,0,0,0,0,72);
  g.addColorStop(0,'#fff9df9e');g.addColorStop(.55,'#ffe5bb55');g.addColorStop(1,'#ffddae00');
  c.fillStyle=g;c.fillRect(-72,-72,144,144);
  const haze=c.createLinearGradient(-420,0,0,0);
  haze.addColorStop(0,'#fff4d000');haze.addColorStop(.88,'#feeab430');haze.addColorStop(1,'#fff8cd00');
  c.fillStyle=haze;c.beginPath();c.moveTo(-420,-129);c.lineTo(11,-34);c.lineTo(8,32);c.lineTo(-420,-106);c.fill();
  c.restore();
}
export function drawBlockhouse(c,resolve,wake,t){
  const up=wake>=.21;
  const dog=resolve(up?'./assets/shepherd-alert-v1.png':'./assets/shepherd-lying-v1.png');
  c.save();c.translate(162,75);
  const turn=clamp((wake-.32)/1.52);
  c.rotate(-.208+.71*turn*turn*(3-2*turn));
  const cone=c.createLinearGradient(0,0,364,0);
  cone.addColorStop(0,'#fff5c9a4');cone.addColorStop(.19,'#fff2c84d');cone.addColorStop(1,'#fcf1d32d');
  c.globalCompositeOperation='screen';
  // Nested cones blend into the dawn haze, widening with distance.
  c.save();c.globalAlpha=.085;c.fillStyle=cone;
  for(let i=0;i<13;i++){
    const r=17+2.3*i;
    c.beginPath();c.moveTo(-1,-6);c.lineTo(381,-r);c.lineTo(381,r);c.lineTo(1,7);c.closePath();
    c.fill();
  }
  c.restore();c.save();c.clip();
  for(let i=1;i<48;i++){
    c.fillStyle='rgba(255,220,172,'+(.15+.1*Math.sin(t+i))+')';
    c.fillRect((i*77+t*2)%350,18*Math.cos(i*14+t*.4),.78,.6);
  }
  c.restore();
  const halo=c.createRadialGradient(0,0,2,0,0,26);
  halo.addColorStop(0,'#fff9e3');halo.addColorStop(.25,'#ffeebe87');halo.addColorStop(1,'#fcefc600');
  c.fillStyle=halo;c.fillRect(-26,-26,52,52);
  c.fillStyle='#fffbe1';c.beginPath();c.ellipse(0,0,4.9,7.3,0,0,Math.PI*2);c.fill();
  c.restore();
  if(!dog?.naturalWidth)return;
  c.save();
  c.fillStyle='#281d1a6e';c.beginPath();c.ellipse(143,165,up?14:17,2.4,-.045,0,Math.PI*2);c.fill();
  c.strokeStyle='#3e3636';c.lineWidth=.66;c.beginPath();c.moveTo(114,152);
  c.quadraticCurveTo(118,up?156:167,up?153:150,up?151:160);c.stroke();
  c.fillStyle='#3d3030';c.fillRect(113.3,151,1.5,1.5);
  const width=up?42:32;
  c.drawImage(dog,144-width/2,165-width/2,width,width/2);
  c.restore();
}

export function perchedPose(elapsed,age){
  if(age>=.21){
    const t=clamp((age-.21)/.32);
    return {x:153+4*t,y:154-9*t,pose:t<1?'flutter':'idle',facing:'left'};
  }
  if(elapsed<0)return {x:180,y:174,facing:'left'};
  const hop=clamp(elapsed/.62);
  if(hop<1)return {x:180-27*hop,y:174-20*hop,lift:Math.sin(Math.PI*hop)*14,pose:'flutter',facing:'left'};
  return {x:153,y:154,pose:'offer',bend:Number.isFinite(elapsed)?Math.max(0,Math.sin((elapsed-.62)*6)):0,facing:'left'};
}
