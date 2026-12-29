import {drawExchangeItem} from './roadrunner-art.js';
import {dogDrop} from './blockhouse-story.js';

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
// When the keeper calls, the searchlight finds the traveller, but the
// sleeper never lunges. Keep the ordinary alarm's sweep independent.
export function lampAim(wake,recall){
  const start=Math.atan2(104-75,405-162),range=Math.hypot(405-162,104-75);
  const step=recall?clamp((recall.elapsed-.18)/1.1):clamp((wake-.32)/1.52);
  const sweep=step*step*(3-2*step);
  const angle=recall?Math.atan2(recall.y-17-75,recall.x-162):.502;
  const length=recall?Math.hypot(recall.x-162,recall.y-17-75)+15:range+132;
  return {sweep,angle:start+(angle-start)*sweep,length:range+(length-range)*sweep};
}
export function drawBlockhouse(c,resolve,wake,t,yawn=null,present=true,recall=null){
  const up=wake>=.21;
  const dog=present&&(yawn||resolve(up?'./assets/shepherd-alert-v1.png':'./assets/shepherd-lying-v1.png'));
  c.save();c.translate(162,75);
  const {angle,length,sweep}=lampAim(wake,recall);
  c.rotate(angle);
  const cone=c.createLinearGradient(0,0,length,0);
  cone.addColorStop(0,'#fff5c9a4');cone.addColorStop(.19,'#fff2c84d');
  cone.addColorStop(.945,'#fcf1d32d');cone.addColorStop(1,'#fcf1d300');
  c.globalCompositeOperation='screen';
  // Nested cones blend into the dawn haze, widening with distance.
  c.save();c.globalAlpha=.085;c.fillStyle=cone;
  for(let i=0;i<13;i++){
    const r=4+.86*i+sweep*(13+1.44*i);
    c.beginPath();c.moveTo(-1,-6);c.lineTo(length,-r);c.lineTo(length,r);c.lineTo(1,7);c.closePath();
    c.fill();
  }
  c.restore();c.save();c.clip();
  for(let i=1;i<48;i++){
    c.fillStyle='rgba(255,220,172,'+(.15+.1*Math.sin(t+i))+')';
    c.fillRect((i*77+t*2)%length,12*Math.cos(i*14+t*.4),.78,.6);
  }
  c.restore();
  const halo=c.createRadialGradient(0,0,2,0,0,26);
  halo.addColorStop(0,'#fff9e3');halo.addColorStop(.25,'#ffeebe87');halo.addColorStop(1,'#fcefc600');
  c.fillStyle=halo;c.fillRect(-26,-26,52,52);
  c.fillStyle='#fffbe1';c.beginPath();c.ellipse(0,0,4.9,7.3,0,0,Math.PI*2);c.fill();
  if(recall&&sweep>.78){
    c.globalAlpha=(sweep-.78)/.22;
    const pool=c.createRadialGradient(length-15,0,3,length-15,0,34);
    pool.addColorStop(0,'#fff6d9b0');pool.addColorStop(1,'#ffe6a500');
    c.fillStyle=pool;c.fillRect(length-50,-35,70,70);
  }
  c.restore();
  if(!dog?.naturalWidth)return;
  c.save();
  c.save();c.translate(143,up?164.7:163.6);c.rotate(-.045);c.scale(up?15:18,up?2.1:2.8);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#251618c0');shade.addColorStop(.63,'#29181a8c');shade.addColorStop(1,'#29181a00');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
  // Space the links along the tether, taking up the slack as the dog rises.
  const at=u=>[114+8*u+(up?31:28)*u*u,152+(up?8:30)*u-(up?9:22)*u*u];
  let [px,py]=at(0),link=0;
  for(let i=1;i<=128;i++){
    const [x,y]=at(i/128);
    if(Math.hypot(x-px,y-py)<1.04)continue;
    const angle=Math.atan2(y-py,x-px);
    c.beginPath();c.ellipse((x+px)/2,(y+py)/2,.83,link++%2?.36:.14,angle,0,2*Math.PI);
    c.strokeStyle='#302729';c.lineWidth=.36;c.stroke();
    c.strokeStyle='#ae9081';c.lineWidth=.095;c.stroke();
    px=x;py=y;
  }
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

// The traveller rounds the corner in one beat. Keep the last glimpse of
// the bird on the sleeper only while they are actually separated.
export function wallGlimpse(before,s){
  if(before?.room!=='desert_blockhouse'||s.room!=='tower_southern_desert'||
    s.turns!==before.turns+1 || !(s.counters?.runner_leaves_dog>s.turns))return null;
  return before.visual?.hotspots?.find(o=>o.kind==='companion_bird')??null;
}

export function drawWallGlimpse(c,resolve,plate,bird,drawBird,elapsed){
  if(!plate?.naturalWidth || !resolve('./assets/shepherd-lying-v1.png')?.naturalWidth)return;
  c.save();
  c.fillStyle='#1c231e';c.fillRect(26,99,140,90);
  c.strokeStyle='#e1c181';c.lineWidth=.8;c.strokeRect(27.5,100.5,137,87);
  c.beginPath();c.rect(29,102,134,84);c.clip();
  c.translate(96,144);c.scale(2.5,2.5);c.translate(-147,-151);
  c.drawImage(plate,0,0,480,288);
  const t=elapsed??0;
  drawBlockhouse(c,resolve,-1,t);
  drawBird(c,{...perchedPose(elapsed===null?Infinity:.62+t,-1),...bird.visualOptions},t,elapsed===null,resolve);
  c.restore();
}

const inspections=new Map([
  ['examine dog',[139,151.5,6.5]],['touch dog',[147,151.5,6.5]],
  ['talk to dog',[149,151.5,6.5]],
  ['listen to dog',[142,151.5,6.5]],['examine roadrunner',[151,149.5,7.3]],
  ['examine blockhouse',[121,120,1.92]],['examine searchlight',[174,77,4.4]],
  ['examine road',[303,167,1.85]],
]);
const smooth=u=>clamp(u)**2*(3-2*clamp(u));
// A perched bird does not run down to the player's feet. Transfer the item
// to its bill exactly once, at the raised-head pose used by drawRoadrunner.
function offerFrame(match,elapsed){
  const [,itemId,target]=match,toBird=target==='roadrunner';
  const reach=elapsed===null?1:smooth(elapsed/.56);
  const back=elapsed===null?1:smooth((elapsed-.64)/.46);
  const side=toBird?-1:1,point=toBird?{x:144,y:141.5}:dogDrop;
  const dx=side*(1-reach)*19,dy=(1-reach)*(toBird?13:-4);
  const x=point.x+dx,y=point.y+dy;
  const width=itemId==='ruby'?3.5:toBird?7.2:5;
  return {
    toBird,transferred:reach===1,
    prop:{itemId,x,y,width,groundY:toBird?undefined:point.y},
    hand:back===1?null:{x:x+side*(width*.32+33*back),y:y-1.5+11*back,side},
  };
}
function drawOffer(c,frame,resolve){
  const {hand,prop,toBird,transferred}=frame;
  if(hand){
    const image=resolve('./assets/shepherd-hand-v1.png');
    if(image?.naturalWidth){
      c.save();c.translate(hand.x,hand.y);c.scale(hand.side,1);
      const k=(toBird?32:26)/512;
      c.drawImage(image,-11*k,-44*k,512*k,288*k);c.restore();
    }
  }
  if(!toBird||!transferred)drawExchangeItem(c,prop,resolve);
}
// Draw a single first-person view from the same world anchors as the wide shot.
export function drawBlockhouseInspection(c,resolve,plate,command,bird,drawBird,elapsed,topPanel,disturbed=false){
  const match=/^give (ruby|bandage) to (dog|roadrunner)$/.exec(command);
  const offer=match&&offerFrame(match,elapsed);
  const focus=offer?(offer.toBird?[153,149.5,6.5]:[147,151.5,6.5]):inspections.get(command);
  if(!focus||!plate?.naturalWidth||!resolve('./assets/shepherd-lying-v1.png')?.naturalWidth)return false;
  const [x,y,z]=disturbed?[146,150,6.15]:focus,cy=topPanel?190:111,t=elapsed??0;
  const contact=command==='touch dog';
  // Allow the hand to draw back before the muzzle rises. With motion
  // disabled the whole beat is represented by the raised head.
  const age=t-(contact?.94:.27);
  const raised=disturbed&&(elapsed===null||(age>=0&&age<1.15));
  const yawn=raised&&resolve('./assets/shepherd-yawn-v1.png');
  const left=Math.max(480-480*z,Math.min(0,240-x*z));
  const top=Math.max(288-288*z,Math.min(0,cy-y*z));
  c.save();c.imageSmoothingEnabled=true;
  c.translate(left,top);c.scale(z,z);
  c.drawImage(plate,0,0,480,288);
  drawBlockhouse(c,resolve,-1,t,yawn);
  if(bird){
    const pose=perchedPose(elapsed===null?Infinity:.62+t,-1);
    if(yawn){pose.x=152.7;pose.y=152.1;pose.bend=0;}
    const actor={...pose,...bird.visualOptions};
    if(offer?.toBird){
      actor.bend=0;
      if(!offer.transferred){actor.carrying=false;actor.beakItem=null;}
    }
    drawBird(c,actor,t,elapsed===null,resolve);
  }
  if(offer)drawOffer(c,offer,resolve);
  if(contact&&!(disturbed&&elapsed===null)){
    const hand=resolve('./assets/shepherd-hand-v1.png');
    if(hand?.naturalWidth){
      const gap=elapsed===null?0:20*(1-smooth(t/.42))+(disturbed?29:6)*smooth((t-.68)/.23);
      const k=26/512;
      c.drawImage(hand,159.4+gap-11*k,160.25+gap*.42-44*k,512*k,288*k);
    }
  }
  c.restore();
  const shade=c.createRadialGradient(240,cy,95,240,cy,285);
  shade.addColorStop(0,'#1f142000');shade.addColorStop(1,'#1f142085');
  c.save();c.fillStyle=shade;c.fillRect(0,0,480,288);c.restore();
  return true;
}
