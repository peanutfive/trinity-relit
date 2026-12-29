import {propImage} from './art.js';
import {paperProps,wireCurls} from './workbench-detail.js';
import {ITEMS} from './exploration-items.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const poly=(c,color,points)=>{
  c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1))c.lineTo(...p);
  c.closePath();c.fill();
};
function shade(c,y,height,tones){
  const g=c.createLinearGradient(0,y,0,y+height);
  tones.forEach((tone,i)=>g.addColorStop(i/(tones.length-1),tone));
  return g;
}
function rod(c,x,y,w,h){
  c.fillStyle=shade(c,y,h,['#a67447','#774422','#533019','#342017']);
  c.fillRect(x,y,w,h);
  c.fillStyle='#efbe7d80';c.fillRect(x,y,w,.4);
  c.fillStyle='#26170f90';c.fillRect(x,y+h-.6,w,.6);
}
function drawTimber(c,plate){
  c.save();
  const shadeFloor=c.createRadialGradient(300,92,3,300,92,36);
  shadeFloor.addColorStop(0,'#1c120dd4');shadeFloor.addColorStop(1,'#24140800');
  c.translate(300,92);c.scale(1.27,.36);c.translate(-300,-92);
  c.fillStyle=shadeFloor;c.fillRect(263,56,74,72);c.restore();
  poly(c,'#2e1b1190',[[275,82],[324,82],[337,99],[279,102]]);
  for(const x of [278,318])rod(c,x,74,4,16);
  rod(c,278,84,43,3);
  for(const x of [273,322]){
    c.fillStyle='#24130e99';c.beginPath();c.ellipse(x+2,99,4,1.1,0,0,Math.PI*2);c.fill();
    rod(c,x,76,4.6,23);c.fillStyle='#1c100996';c.fillRect(x+3.3,78,1.3,21);
    c.fillStyle='#dc996145';c.fillRect(x+.45,79,.5,19);
  }
  rod(c,276,90,47,2.1);
  rod(c,273,77,54,5);
  poly(c,shade(c,62,15,['#563a21','#a77748','#80512f']),[[275,62],[325,62],[329,76],[271,76]]);
  rod(c,271,76,58,2.9);
  if(plate?.complete&&plate.naturalWidth){
    const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
    c.save();c.globalAlpha=.38;c.globalCompositeOperation='soft-light';
    for(const [x,y,w,h] of [[271,76,58,3],[274,79,52,3],[276,90,47,2],[273,82,4,17],[322,82,4,17]])
      c.drawImage(plate,180*sx,186*sy,85*sx,12*sy,x,y,w,h);
    c.restore();
  }
  for(const x of [275,279,321,325]){
    c.fillStyle='#2c180f';c.beginPath();c.arc(x,80,.55,0,7);c.fill();
    c.fillStyle='#f1c28480';c.fillRect(x-.3,79.6,.45,.3);
  }
}
function paintBench(c,plate){
  drawTimber(c,plate);
  const paper=shade(c,62,14,['#97683b','#c1955f','#cea36e']);
  const sheets=[[[277,63],[300,64],[298,75],[273,74]],[[303,62],[323,64],[327,75],[301,76]],[[288,64],[313,63],[314,75],[285,76]]];
  for(const sheet of sheets){
    poly(c,'#492812b0',sheet.map(([x,y])=>[x+.4,y+.6]));
    poly(c,paper,sheet);
    c.beginPath();c.moveTo(...sheet[0]);c.lineTo(...sheet[3]);c.lineTo(...sheet[2]);
    c.strokeStyle='#f4cd8eab';c.lineWidth=.4;c.stroke();
  }
  // Sparse fibres on kraft paper; avoid a repeating pattern that could
  // be mistaken for an inscription when the player looks closely.
  let seed=215;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<620;i++){
    const x=277+random()*46,y=64.6+random()*9.1;
    c.fillStyle=i%3?'#713f2121':'#ffe1a435';
    c.fillRect(x,y,.13+random()*.75,.13+random()*.19);
  }
  const strands=[
    [[-3,.4],[-1.4,-.3],[.9,-.1],[2.6,-1.4]],
    [[-3,-.3],[-1.6,1.2],[1.4,1],[2.3,-.5],[1,-1.4],[-.5,-.6],[1.5,1.9]],
    [[-2.7,-1.1],[.4,.6],[.7,-.6],[2.5,.7]],
    [[-3.6,-.2],[.4,-.9],[2.9,.8]],
  ];
  wireCurls.forEach(([x,y,angle],i)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.lineCap='round';c.lineJoin='round';
    const points=strands[i];
    for(const [dy,w,color] of [[.38,.68,'#4e30187a'],[0,.46,'#3b3530'],[-.1,.15,'#bcb49d']]){
      c.beginPath();c.moveTo(points[0][0],points[0][1]+dy);
      for(const [u,v] of points.slice(1))c.lineTo(u,v+dy);
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    c.restore();
  });
  for(const [x,y] of [[289,71],[315,67],[304,65],[279,71],[285,67],[295,70]]){
    poly(c,'#754424',[[x,y],[x+.9,y-.6],[x+1.5,y+.1],[x+.6,y+.5]]);
    c.fillStyle='#eac089';c.fillRect(x+.6,y-.5,.7,.24);
  }
}
let timber,source;
export function drawWorkbench(c,elapsed=null){
  const plate=propImage('./assets/ranch-inner-room-v1.webp');
  if(!timber||source!==plate){
    timber=document.createElement('canvas');timber.width=680;timber.height=408;
    const ctx=timber.getContext('2d');ctx.scale(8,8);ctx.translate(-259,-56);
    paintBench(ctx,plate);source=plate;
  }
  c.drawImage(timber,259,56,85,51);
  const lift=elapsed===null?0:Math.sin(Math.PI*clamp(elapsed/.59));
  const tip=74.5-lift*7;
  poly(c,'#432517a0',[[292,74],[307,72],[311,76],[297,77]]);
  poly(c,'#61371c',[[291,tip],[309,75.5],[295,76.5]]);
  c.beginPath();c.moveTo(291,tip);
  c.quadraticCurveTo(292,72-lift*3,293.2,71);
  c.lineTo(308,71);c.lineTo(311,76);c.quadraticCurveTo(298,76,291,tip);
  c.fillStyle=shade(c,71-lift*4,5+lift*4,['#c59a60','#d9ad71','#ebc689','#ae7243']);c.fill();
  c.beginPath();c.moveTo(291,tip);c.quadraticCurveTo(298,76,311,76);
  c.strokeStyle='#ffe5b2';c.lineWidth=.23;c.stroke();
}
export function paintTable(c,state,paint,elapsed=null){
  drawWorkbench(c,elapsed);
  paperProps(state).forEach(({id,x,y,scale})=>{
    c.save();c.translate(x,y);
    c.fillStyle='#311b1490';c.beginPath();c.ellipse(0,0,5,1.2,0,0,Math.PI*2);c.fill();
    c.scale(scale,scale);
    const object=id==='cage'?{kind:'cottage_cage',visualOptions:{onWall:true,art:{x:0,y:-7,width:17,height:16}}}:
      {kind:id,itemId:id,label:ITEMS[id].cn,visualOptions:{onShelf:true}};
    paint(c,{...object,x:0,y:0},state,0);
    c.restore();
  });
}
export function drawPaperDetail(c,state,paint,view){
  const plate=propImage('./assets/ranch-inner-room-v1.webp');
  if(!plate?.naturalWidth)return;
  c.save();c.fillStyle='rgba(18,17,13,.56)';c.fillRect(0,0,480,288);
  const {left,top,width,height,x,y,zoom}=view;
  c.save();c.shadowColor='#0d0a07cd';c.shadowBlur=12;
  c.fillStyle='#272019';c.fillRect(left-3,top-3,width+6,height+6);
  c.restore();
  c.strokeStyle='#d9b777';c.lineWidth=1;c.strokeRect(left-.5,top-.5,width+1,height+1);
  c.beginPath();c.rect(left,top,width,height);c.clip();
  c.save();c.translate(x,y);c.scale(zoom,zoom);
  c.drawImage(plate,0,0,480,288);paintTable(c,state,paint);
  c.restore();
  const rim=c.createRadialGradient(240,top+height/2,height*.25,240,top+height/2,width*.56);
  rim.addColorStop(0,'#21140800');rim.addColorStop(1,'#21140878');
  c.fillStyle=rim;c.fillRect(left,top,width,height);
  c.restore();
}
export function drawScrewdriver(c,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.fillStyle='#331e16';c.fillRect(-6.3,-.8,13,1.6);
  c.fillStyle='#bcb4a2';c.fillRect(-.5,-.5,7.1,.95);
  c.fillStyle='#fbefd5';c.fillRect(.3,-.54,5.8,.38);
  c.fillStyle=shade(c,-2,4,['#632d1b','#f0a451','#af4920','#742610','#42180e']);
  c.beginPath();c.moveTo(-7,-1);c.lineTo(-6,-2);c.lineTo(-1,-1.7);c.lineTo(.3,-1);
  c.lineTo(.3,1);c.lineTo(-1,1.7);c.lineTo(-6,2);c.lineTo(-7,1);c.closePath();c.fill();
  c.fillStyle='#eac486';c.fillRect(-1.2,-1.45,.7,2.9);c.restore();
}
export function paperRollMotion(before,after){
  if(after.visual.effects===false||before.itemLoc?.screwdriver||after.itemLoc?.screwdriver!=='assembly_room'||
      before.flags?.includes('assembly_paper_lifted')||!after.flags?.includes('assembly_paper_lifted'))return null;
  const end=after.visual.hotspots?.find(o=>o.itemId==='screwdriver');
  return end?{kind:'paper_roll',duration:1.2,from:before.room,to:after.room,start:after.visual.player,end}:null;
}
export function paperRollPose(m,t){
  const elapsed=t*m.duration;
  if(elapsed<.1)return null;
  const fall=clamp((elapsed-.29)/.39),bounce=clamp((elapsed-.68)/.52);
  const leave=clamp((elapsed-.1)/.19),roll=1-(1-bounce)**2;
  const foot=m.start.x+(m.end.x>=m.start.x?3:-3);
  const x=mix(mix(300,foot,fall),m.end.x,roll);
  const surface=mix(73,78,leave),ground=mix(m.start.y,m.end.y,roll);
  const hop=5*Math.abs(Math.sin(2*Math.PI*bounce))*(1-bounce);
  return {x,y:mix(surface,ground-2,fall*fall)-hop,ground,angle:-.48+(fall+roll)*Math.PI};
}
export function drawPaperRoll(c,m,t){
  const p=paperRollPose(m,t);
  if(!p)return;
  c.save();c.fillStyle='#1f130c70';c.beginPath();c.ellipse(p.x,p.ground,5,1.2,0,0,Math.PI*2);c.fill();c.restore();
  drawScrewdriver(c,p.x,p.y,p.angle);
}
