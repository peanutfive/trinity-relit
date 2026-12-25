// Presentation-only Wabe props. The engine owns the selected symbol and items.
import {dialPoint,marks,markDirection} from './dial-inspection.js';
import { vertexShadowView, vertexGnomonView } from './islet-shadow.js';
import {meadowWobble} from './wabe-exploration.js';
const atlas = new Image();
atlas.src = new URL('./assets/wabe-props.png', import.meta.url).href;
const regions = {
  dial:[35,16,860,552], pointer:[981,50,450,490],
  splinter:[35,588,725,411], ring:[800,548,712,434],
};
let ringMotion = null, mountMotion = null;
const TAU = Math.PI*2;
function engrave(ctx,i,x,y,flipped,stroke=false){
  ctx.save();ctx.translate(x,y);
  if(flipped)ctx.scale(-1,1);
  if(stroke)ctx.strokeText(marks[i],0,0);
  ctx.fillText(marks[i],0,0);ctx.restore();
}
function stamp(ctx,key,x,y,w,h) {
  if(!atlas.complete||!atlas.naturalWidth)return false;
  const [sx,sy,sw,sh]=regions[key];
  ctx.drawImage(atlas,sx,sy,sw,sh,x-w/2,y-h,w,h);
  return true;
}
let meadowGust=-Infinity;
export function animateMeadowGust(time){meadowGust=time;}
export function resetWabeArt(){ringMotion=null;mountMotion=null;meadowGust=-Infinity;}
export function animateVertexMount(before,after,time){
  if(before.room!=='vertex'||after.room!=='vertex'){mountMotion=null;return;}
  const was=vertexGnomonView(before),now=vertexGnomonView(after);
  if(was.controls!==now.controls)mountMotion={since:time,rising:now.controls};
}
function drawLever(ctx,raised,height){
  if(height<=0)return;
  const tip=raised?[180,122]:[171,146];
  const x=192+(tip[0]-192)*height,y=150+(tip[1]-150)*height;
  ctx.save();
  ctx.fillStyle='#594a31';ctx.beginPath();ctx.ellipse(192,151,5,2.7,0,0,TAU);ctx.fill();
  ctx.lineCap='round';ctx.lineWidth=2.6;ctx.strokeStyle='#443923';
  ctx.beginPath();ctx.moveTo(192,150);ctx.lineTo(x,y);ctx.stroke();
  ctx.lineWidth=.9;ctx.strokeStyle='#be9a5b';ctx.stroke();
  ctx.fillStyle='#50301b';ctx.beginPath();ctx.ellipse(x,y,4,3,-.3,0,TAU);ctx.fill();
  ctx.strokeStyle='#ddb76b';ctx.stroke();
  ctx.fillStyle='#ffdd95';ctx.beginPath();ctx.ellipse(x-1,y-1,1.6,.75,-.3,0,TAU);ctx.fill();
  ctx.restore();
}
function ringAngle(symbol,time) {
  const target=-(symbol-1)*TAU/7;
  if(!ringMotion)ringMotion={symbol,from:target,to:target,since:time};
  const progress=Math.min(1,Math.max(0,(time-ringMotion.since)/.45));
  const angle=ringMotion.from+(ringMotion.to-ringMotion.from)*(1-Math.pow(1-progress,3));
  if(symbol!==ringMotion.symbol){
    let next=target;while(next>angle+.01)next-=TAU;
    ringMotion={symbol,from:angle,to:next,since:time};return angle;
  }
  return angle;
}
export function renderWabeSprite(ctx,object,state,time,effects=true) {
  if(state.chapter!=='wabe' && !(['ranch','desert'].includes(state.chapter) && object.kind==='splinter'))return false;
  const {kind,x,y}=object;
  if(kind==='sundial_lever')return true;
  // These immovable features are part of the painted background.
  if(kind==='stairs'||kind==='log')return true;
  // Small dial details are painted together in the same perspective as its rim.
  if(['vertex:fixed-gnomon','vertex:dial-gnomon','vertex:hole'].includes(object.id))return true;
  if(kind==='sundial'){
    const vertex=state.room==='vertex';
    if(!stamp(ctx,'dial',vertex?245:x,vertex?173:y+9,vertex?116:44,vertex?76:30))return false;
    if(!vertex){
      const lean=effects&&state.room==='meadow'?meadowWobble(time-meadowGust):0;
      ctx.save();ctx.translate(x,y);ctx.rotate(lean);
      stamp(ctx,'pointer',0,0,24,20);ctx.restore();
    }
    return true;
  }
  if(kind==='ring'&&state.room==='vertex'){
    if(!atlas.complete||!atlas.naturalWidth)return false;
    const shadow=vertexShadowView(state);
    const gnomon=vertexGnomonView(state);
    const progress=mountMotion?Math.min(1,Math.max(0,(time-mountMotion.since)/.65)):1;
    const height=progress<1?(mountMotion.rising?progress:1-progress):Number(gnomon.controls);
    const cx=245,cy=132,hand=markDirection(state.flipped);
    const index=gnomon.controls?shadow.symbol:state.sundialSymbol;
    const angle=hand*(effects?-ringAngle(index,time):(index-1)*TAU/7);
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,.66);ctx.rotate(angle);
    ctx.drawImage(atlas,...regions.ring,-56,-56,112,112);ctx.restore();
    drawLever(ctx,shadow.leverUp,height);
    // Only this ridged grip turns the ring directly. The rest is for reading.
    ctx.save();ctx.translate(294,132);
    ctx.fillStyle='#5b4226';ctx.strokeStyle='#e6bb77';ctx.lineWidth=1;
    ctx.beginPath();ctx.roundRect(-5,-7,10,14,3);ctx.fill();ctx.stroke();
    for(let y=-4;y<=4;y+=2){
      ctx.fillStyle=y===-4?'#fff2b6':'#c69759';
      ctx.fillRect(-4,y,7,1);
    }
    ctx.restore();
    if(progress<1){
      ctx.save();ctx.strokeStyle='#ffedaa';ctx.globalAlpha=.85*Math.sin(progress*Math.PI);
      ctx.lineWidth=1.8;ctx.shadowColor='#f7dc83';ctx.shadowBlur=3;
      const arc=-Math.PI+progress*TAU;ctx.beginPath();ctx.ellipse(cx,cy,52,32,0,arc,arc+.7);ctx.stroke();ctx.restore();
    }
    if(gnomon.controls){
      const shadowAngle = -Math.PI/2 + hand*shadow.dialIndex*TAU/7;
      const tipX=cx+Math.cos(shadowAngle)*39, tipY=cy+Math.sin(shadowAngle)*23;
      ctx.save();ctx.fillStyle='rgba(33,32,39,.68)';
      ctx.beginPath();ctx.moveTo(cx-3,cy+3);ctx.lineTo(tipX,tipY);
      ctx.lineTo(cx+3,cy+4);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.save();ctx.font='9px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<7;i++){
      const a=-Math.PI/2+hand*i*TAU/7;
      const gx=cx+Math.cos(a)*38,gy=cy+Math.sin(a)*22;
      ctx.fillStyle=gnomon.controls && i+1===shadow.symbol?'#ffd890':'#d6ba85';
      ctx.lineWidth=1.5;ctx.strokeStyle='#514126';engrave(ctx,i,gx,gy,state.flipped,true);
    }
    ctx.restore();
    if(gnomon.controls){
      ctx.save();ctx.translate(cx,cy);ctx.scale(1,.66);ctx.rotate(angle);
      ctx.beginPath();ctx.moveTo(-2.8,-48);ctx.lineTo(0,-40);ctx.lineTo(2.8,-48);ctx.closePath();
      ctx.fillStyle='#f4ce80';ctx.fill();ctx.strokeStyle='#59452a';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
    }
    ctx.save();ctx.fillStyle='#a39064';ctx.font='3.5px Georgia,serif';ctx.textAlign='center';
    ctx.translate(cx,173);
    if(state.flipped)ctx.scale(-1,1);
    ctx.fillText('TEMPUS EDAX RERUM',0,0);ctx.restore();
    if(gnomon.controls)stamp(ctx,'pointer',cx,cy+13,40,34);
    else {
      ctx.save();
      ctx.fillStyle='#ac9369';ctx.beginPath();ctx.ellipse(cx,cy,5.1,2.8,0,0,TAU);ctx.fill();
      ctx.fillStyle='#30291f';ctx.beginPath();ctx.ellipse(cx,cy-.5,4,2,0,0,TAU);ctx.fill();
      ctx.strokeStyle='#8e7956';ctx.lineWidth=.6;ctx.beginPath();
      ctx.ellipse(cx,cy,3,1,0,0,Math.PI);ctx.stroke();ctx.restore();
    }
    if(gnomon.onDial){
      ctx.save();ctx.translate(cx+18,cy+15);ctx.rotate(-.3);
      stamp(ctx,'pointer',0,0,23,9);ctx.restore();
    }
    return true;
  }
  if(kind==='splinter'){
    if(!atlas.complete||!atlas.naturalWidth)return false;
    ctx.save();ctx.shadowColor='#c1d996';ctx.shadowBlur=2+Math.sin(time*2)*.5;
    const width=object.visualOptions?.onShelf?12:23;
    stamp(ctx,'splinter',x,y,width,width*16/23);ctx.restore();return true;
  }
  return false;
}
export function wabeArtStatus(){return atlas.complete&&atlas.naturalWidth?'loaded':'loading';}
// Look straight down on the same stone and brass. Engravings stay still;
// only the brass index moves. The tapering dark line is the actual shadow.
const reflectionFraming={
  2:[.28,.39,150],3:[.34,.315,210],4:[.5,.445,132],
  5:[.412,.5,120],6:[.48,.5,116],7:[.725,.5,130],
};
export function drawDialInspection(c,box,view,time,effects,landmark){
  if(!atlas.complete||!atlas.naturalWidth)return;
  c.save();
  c.fillStyle='rgba(10,20,16,.53)';c.fillRect(0,0,480,288);
  c.translate(box.x,box.y);c.scale(box.radius/100,box.radius/100);
  function disc(x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  }
  c.shadowColor='#120d09cc';c.shadowBlur=9;
  disc(0,0,99,'#34291d','#f3d58b',1.5);c.shadowBlur=0;
  c.save();c.clip();
  c.drawImage(atlas,275,124,378,189,-60,-60,120,120);
  c.drawImage(atlas,...regions.ring,-100,-103,200,206);
  c.restore();
  const patina=c.createRadialGradient(-26,-39,4,0,0,99);
  patina.addColorStop(0,'#ffeaac38');patina.addColorStop(.75,'#31221928');patina.addColorStop(1,'#170f0ae0');
  disc(0,0,98,patina,'#44331e',2);
  // The original sprite is in perspective. Cover its foreshortened
  // recesses with one engraved bezel in the overhead projection.
  const bezel=c.createLinearGradient(-48,-69,71,81);
  ['#50391e','#bd9655','#70522a','#40341e','#b38343'].forEach((tone,i)=>bezel.addColorStop(i/4,tone));
  disc(0,0,76,null,bezel,36);
  for(let i=0;i<7;i++){
    c.save();c.rotate((i+.5)*TAU/7);
    c.lineWidth=.7;c.strokeStyle='#ead1988c';
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(0,-90);c.quadraticCurveTo(side*6,-77,side*16,-70);
      c.quadraticCurveTo(side*6,-68,0,-61);c.stroke();
    }
    disc(0,-75,3,'#4b3823','#ebc483');c.restore();
  }
  disc(0,0,94,null,'#d3b17a',.85);
  disc(0,0,59,null,'#594021',3);
  disc(0,0,58,null,'#e7c688',1);
  if(landmark){
    c.save();
    disc(0,0,56,null,null);c.clip();
    // Centre the falls, ribs, mesa, beds, reeds or riverbank, keeping
    // each landmark clear of the pin in the middle of the glass.
    const [fx,fy,height]=reflectionFraming[view.symbol]||[.5,.5,112];
    const width=landmark.naturalWidth/landmark.naturalHeight*height;
    const t=effects?Math.min(1,Math.max(0,(time-(view.since??0)-.1)/.58)):1;
    c.globalAlpha=.93*t*(2-t);
    c.drawImage(landmark,-width*fx,-height*fy,width,height);
    if(t>0 && t<1){
      c.strokeStyle='#ffedc1';c.lineWidth=1.2;
      c.globalAlpha=.55*Math.sin(t*Math.PI);
      disc(0,0,56*t,null,c.strokeStyle);
    }
    c.globalAlpha=1;
    const edge=c.createRadialGradient(0,0,29,0,0,56);
    edge.addColorStop(0,'#f8e5a711');edge.addColorStop(1,'#d6b373e8');
    disc(0,0,56,edge,null);
    c.restore();
  }
  for(let i=0;i<56;i++){
    c.rotate(TAU/56);
    c.fillStyle='#6e4b2e';c.fillRect(-.4,-56,.8,i%4?3:6);
  }
  const tip=dialPoint(view.dialIndex,64,view.flipped);
  c.save();c.rotate(Math.atan2(tip.y,tip.x));
  c.fillStyle='#181b24dd';c.beginPath();c.moveTo(-3,-5);c.lineTo(64,0);c.lineTo(-3,6);c.closePath();c.fill();
  if(landmark){c.lineWidth=.8;c.strokeStyle='#f8e3aa';c.stroke();}
  c.restore();
  disc(0,0,9,'#403226','#fece74');
  disc(0,0,6,'#8d5323','#2a241a');
  disc(-1,-1,3,'#e4b665','#ffeabe');
  c.font='bold 18px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<7;i++){
    const {x,y}=dialPoint(i,77,view.flipped),selected=view.selection===i+1;
    disc(x,y,16,'#352211','#b78844',1.4);
    disc(x,y,14,selected?'#f1d086':'#233129eb',selected?'#fff4bd':'#d5ad6f',1);
    if(landmark && view.symbol===i+1){
      c.save();c.shadowColor='#f9dd81';c.shadowBlur=5;
      disc(x,y,16,null,'#ffe6a0',2);
      c.restore();
    }
    if(selected)disc(x,y,18,null,'#fff2bd',1.6);
    c.fillStyle=selected?'#332117':'#ffdfa3';engrave(c,i,x,y,view.flipped);
  }
  c.rotate(markDirection(view.flipped)*(effects?-ringAngle(view.symbol,time):(view.symbol-1)*TAU/7));
  c.beginPath();c.moveTo(-6,-99);c.lineTo(0,-88);c.lineTo(6,-99);c.closePath();
  c.fillStyle='#ffe995';c.fill();c.lineWidth=1;c.strokeStyle='#513718';c.stroke();
  c.restore();
}

// The light belongs to the ground in front of the door, behind the player.
// Keep the same handedness as the corresponding brass engraving.
export function drawThresholdLight(c,foot,symbol,flipped,time){
  c.save();
  c.translate(foot.x,foot.y);
  const glow=c.createLinearGradient(0,-2,0,24);
  glow.addColorStop(0,'#fff7cdca');glow.addColorStop(.46,'#ffe3a875');glow.addColorStop(1,'#f5db9400');
  c.fillStyle=glow;
  c.beginPath();c.moveTo(-6,-2);c.lineTo(6,-2);c.lineTo(20,24);c.lineTo(-20,24);c.closePath();c.fill();
  c.translate(0,10);c.scale(1,.61);
  c.beginPath();c.arc(0,0,10,0,TAU);
  c.fillStyle='#322816a8';c.fill();c.strokeStyle='#ffecb9';c.lineWidth=.7;c.stroke();
  c.font='bold 14px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#ffe3a3';c.shadowColor='#fff4c8';c.shadowBlur=1.5+.7*Math.sin(time*2);
  engrave(c,symbol-1,0,.4,flipped);
  c.restore();
}
