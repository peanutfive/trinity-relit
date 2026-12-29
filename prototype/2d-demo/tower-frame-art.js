import {towerInSight} from './tower-watch.js';

// The ladder is already painted on the ground plate. The structure sits
// behind its rails, on four feet in the scrub beyond the two road shoulders.
let frame;

// Frame the real footprints, including anything the player left away
// from the box. Keep the ground in the upper, unobstructed part of the view.
export function towerGroundView(objects,windowY=null){
  const props=objects.filter(o=>o.kind==='companion_bird'||o.itemId);
  let left=166,right=205,top=154,bottom=172;
  for(const o of props){
    const [x,y]=o.drawAt||[o.x,o.y];
    const bird=o.kind==='companion_bird',pad=bird?18:10;
    left=Math.min(left,x-pad);right=Math.max(right,x+pad);
    top=Math.min(top,y-(bird?23:18));bottom=Math.max(bottom,y+3);
  }
  const defaultZoom=Math.max(1,Math.min(3.5,432/(right-left),148/(bottom-top)));
  const center=(extent,mid,focus,z)=>Math.max(extent*(1-z),Math.min(0,mid-focus*z));
  const initialY=center(288,116,(top+bottom)/2,defaultZoom);
  const [start,end]=windowY||[0,288];
  if(initialY+top*defaultZoom>=start && initialY+bottom*defaultZoom<=end)
    return {props,zoom:defaultZoom,x:center(480,240,(left+right)/2,defaultZoom),y:initialY};
  // Fit the whole spread in the part of the scene not covered by text.
  // At the extreme edges let the plate end behind the opaque dialogue.
  const zoom=Math.min(defaultZoom,Math.max(1,end-start-8)/(bottom-top));
  const y=Math.min(start,Math.max(end-288*zoom,(start+end-(top+bottom)*zoom)/2));
  return {props,zoom,x:zoom<1?(480-(left+right)*zoom)/2:center(480,240,(left+right)/2,zoom),y};
}
function segment(c,x,y,u,v,width,color){
  c.strokeStyle=color;c.lineWidth=width;
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
}

function steel(c,x,y,u,v,width,back=false){
  const length=Math.hypot(u-x,v-y);
  c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
  const h=width*.5;
  c.fillStyle='#201c20';c.fillRect(0,-h,length,width);
  c.fillStyle=back?'#493a32':'#665047';c.fillRect(0,-h+.18,length,width*.59);
  c.fillStyle=back?'#816652':'#bc8b5c';c.fillRect(0,-h,length,.42);
  c.fillStyle='#160f1366';
  for(let i=1;i<length;i+=2.2)c.fillRect(i,-h+.45,.31,width*.6);
  c.restore();
}

function joint(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.fillStyle='#241b1c';c.fillRect(-3,-2.5,6,5);
  c.fillStyle='#664c3a';c.fillRect(-2.8,-2.45,5.6,3.9);
  for(const u of [-1.8,1.8])for(const v of [-1.5,.5]){
    c.fillStyle='#261d1b';c.fillRect(u-.45,v,.95,.9);
    c.fillStyle='#d59d68';c.fillRect(u-.45,v,.75,.36);
  }
  c.restore();
}

function footing(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.fillStyle='#413027';c.fillRect(-7,-3,14,4);
  c.fillStyle='#80614b';c.fillRect(-6.8,-3,11.5,3.6);
  c.fillStyle='#d2a473';c.fillRect(-7,-4,14,1.7);
  c.fillStyle='#332725';c.fillRect(-5,-5.2,10,2);
  for(const dx of [-4,4]){
    c.fillStyle='#201e21';c.fillRect(dx,-6,1,2);
    c.fillStyle='#ebbc82';c.fillRect(dx,-6,1,.4);
  }
  c.restore();
}

// Short poles follow the strip of scrub between the west and southwest
// approaches. A slack span casts a second, softer line on the ground.
function instrumentLines(c){
  const posts=[[-8,239,22],[36,226,20],[75,216,18],[109,208,17],[133,202,14]];
  c.save();
  c.lineCap='round';
  for(let i=1;i<posts.length;i++){
    const [x,y,h]=posts[i-1],[u,v,k]=posts[i];
    for(const [offset,width,color] of [[0,1.25,'#201c21'],[-.52,.38,'#c08b57'],[3,.83,'#261b1b']]){
      c.beginPath();c.moveTo(x,y-h+offset);
      c.quadraticCurveTo((x+u)/2,(y+v-h-k)/2+offset+(u-x)*.23,u,v-k+offset);
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    segment(c,x-13,y+4,u-12,v+4,1,'#2013184d');
    segment(c,u,v,u-15,v+5,2.6,'#27172280');
    steel(c,u,v,u,v-k-1.5,2.6);
    segment(c,u-2.5,v-k+.5,u+2.5,v-k+.5,1.9,'#302522');
    segment(c,u-1.8,v-k-.7,u+1.2,v-k-.7,.85,'#e8bc84');
    segment(c,u-2,v,u+2,v,1.7,'#3e2d1f');
  }
  c.restore();
}

function buildFrame(){
  const plate=document.createElement('canvas');
  plate.width=180*3;plate.height=249*3;
  const c=plate.getContext('2d');c.scale(3,3);
  instrumentLines(c);
  for(const [x,y] of [[76,137],[149,139],[91,127],[133,128]]){
    c.save();c.translate(x,y);c.scale(1,.27);
    const g=c.createRadialGradient(-4,0,3,-4,0,23);
    g.addColorStop(0,'#1d1422e5');g.addColorStop(.42,'#2b1a1d9c');g.addColorStop(1,'#311e1900');
    c.fillStyle=g;c.fillRect(-27,-23,46,46);c.restore();
    segment(c,x,y,x-59,y+19,4,'#2a131a45');
    segment(c,x-15,y+5,x-44,y+22,1,'#24141a3d');
  }
  c.save();
  // Openings between the rungs show the rear cross-bracing.
  const mask=new Path2D();mask.rect(0,0,180,150);
  for(const x of [106.5,130.5])mask.rect(x-2.45,0,4.9,148);
  for(const [a,b] of [[31,33],[61,62],[91,91],[120,119],[144,142]]){
    mask.moveTo(109,a-1.6);mask.lineTo(128,b-1.6);
    mask.lineTo(128,b+1.6);mask.lineTo(109,a+1.6);mask.closePath();
  }
  c.clip(mask,'evenodd');
  const left=y=>82-y*.045,right=y=>141+y*.058;
  const inside=y=>99-y*.062,far=y=>132+y*.01;
  steel(c,inside(0),0,inside(127),127,2.7,true);
  steel(c,far(0),0,far(128),128,2.9,true);
  for(let y=-12;y<112;y+=32){
    const b=y+32;
    steel(c,left(y),y,right(b),b,1.45,true);
    steel(c,right(y),y,left(b),b,1.5,true);
    steel(c,left(b),b,right(b),b,2.5,true);
    steel(c,left(y),y,inside(b),b-7,1.5);
    steel(c,inside(y),y-7,left(b),b,1.7);
    steel(c,left(b),b,inside(b),b-7,2);
    steel(c,right(y),y,far(b),b-8,1.6);
    steel(c,far(y),y-8,right(b),b,1.5);
  }
  c.restore();
  for(const x of [91,133])footing(c,x,127,.68);
  steel(c,left(0),0,left(136),136,5);
  steel(c,right(0),0,right(138),138,5.3);
  for(let y=20;y<136;y+=32){
    joint(c,left(y),y,.96);joint(c,right(y),y,1);
    joint(c,inside(y),y-7,.62);
  }
  for(const [x,y] of [[76,137],[149,139]]){
    steel(c,x,y-17,x+9,y-4,1.9);steel(c,x,y-17,x-8,y-4,1.9);
    footing(c,x,y,1);
  }
  // Outboard hoist for the loose ropes.
  steel(c,57,14,83,29,2.2);steel(c,53,12,86,12,3.1);
  joint(c,59,13,.9);
  return plate;
}

// The searchlight comes from the southwest. Its beam catches the upper
// rungs, leaving the approach and the objects on the ground in shadow.
function drawLadderLight(ctx,time){
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.translate(118,26+2*Math.sin(time*1.1));
  ctx.rotate(-.49);
  const shaft=ctx.createLinearGradient(0,-27,0,27);
  shaft.addColorStop(0,'#f8eddb00');
  shaft.addColorStop(.47,'#fff2dc33');
  shaft.addColorStop(.56,'#fff4e239');
  shaft.addColorStop(1,'#ffebd400');
  ctx.fillStyle=shaft;
  ctx.beginPath();ctx.moveTo(-180,-10);ctx.lineTo(15,-27);
  ctx.lineTo(15,27);ctx.lineTo(-180,10);ctx.fill();
  const glow=ctx.createRadialGradient(0,0,0,0,0,46);
  glow.addColorStop(0,'#fffce9b3');glow.addColorStop(.39,'#ffefd568');glow.addColorStop(1,'#e8edff00');
  ctx.fillStyle=glow;ctx.fillRect(-46,-46,92,92);ctx.restore();
}

export function drawFrame(ctx,time,state){
  frame??=buildFrame();
  ctx.drawImage(frame,0,0,180,249);
  if(state && towerInSight(state))drawLadderLight(ctx,time);
  for(const [x,drop,phase,width] of [[57,104,0,2.25],[61,114,.7,1.1],[64,96,.88,1.4]]){
    const span=new Path2D();
    span.moveTo(x,13);
    for(let y=15;y<=drop;y+=2){
      const t=(y-13)/(drop-13);
      span.lineTo(x+t*(6*Math.sin(1.37*time+phase-1.1*t)-3),y);
    }
    ctx.save();
    ctx.lineWidth=width;ctx.strokeStyle='#23191b';ctx.stroke(span);
    ctx.translate(-.28,0);
    ctx.lineWidth=width*.54;ctx.strokeStyle='#856248';ctx.stroke(span);
    if(width>2){
      ctx.setLineDash([.6,1.5]);ctx.lineWidth=.86;ctx.strokeStyle='#d6a16c';ctx.stroke(span);
    }
    ctx.restore();
  }
}
