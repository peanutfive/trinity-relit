// Keep the strands in floor perspective. The free end and the loose
// block pull against the same knot, then fall back into place.
function strand(ctx,path){
  for(const [width,tone] of [[3.1,'#2f1c11'],[2.35,'#976338'],[1.2,'#c69457']]){
    ctx.lineWidth=width;ctx.strokeStyle=tone;ctx.stroke(path);
  }
  ctx.setLineDash([.58,1.15]);
  ctx.strokeStyle='#724218';ctx.lineWidth=1.85;ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.save();ctx.translate(-.28,-.66);
  ctx.strokeStyle='#f8cb887d';ctx.lineWidth=.53;ctx.stroke(path);
  ctx.restore();
}

function pulley(ctx,x,y,angle,scale){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
  const steel=ctx.createLinearGradient(-3,-5,1,6);
  for(const [t,c] of [[0,'#e1ca9e'],[.18,'#938a78'],[.49,'#414246'],[.68,'#8a7461'],[1,'#322720']])
    steel.addColorStop(t,c);
  ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(-9,0,3,2,0,0,Math.PI*2);
  ctx.strokeStyle='#b2a183';ctx.stroke();
  for(const [dx,dy,r,fill] of [[.7,1.4,6.3,'#201d1b'],[0,0,6,steel],[0,0,4.6,'#302925'],
    [0,0,3.8,steel],[0,0,1.8,'#241c16'],[-.25,-.4,.86,'#debc81']]){
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(dx,dy,r,.88*r,0,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle=steel;ctx.fillRect(-8,-1.5,6,3);
  ctx.restore();
}

export function ropeMotion(s,input,clock){
  if(s.room!=='shack')return null;
  if(input==='pull rope'||input==='take hardware')return {metal:input==='take hardware',start:clock};
  return null;
}

export function drawTangle(ctx,motion,clock){
  const time=motion?clock-motion.start:Infinity;
  const shift=time>=0&&time<.82?Math.sin(Math.PI*time/.82)**2:0;
  const loose=motion?.metal?0:shift,block=motion?.metal?shift:0;
  ctx.save();
  ctx.save();ctx.translate(131,155);ctx.scale(36,9);
  const shade=ctx.createRadialGradient(0,0,.26,0,0,1);
  shade.addColorStop(0,'#190e09d9');shade.addColorStop(1,'#170d0600');
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
  ctx.lineJoin='round';ctx.lineCap='butt';
  pulley(ctx,141,147,.33,.79);
  for(const [x,y,a,b,r] of [[121,152,17,5,.09],[124,151,14,5,-.16],[119,150,13,4,.12],[125,148,12,4,.04],[119,148,10,4,-.19]]){
    const loop=new Path2D();
    loop.ellipse(x,y,a,b,r,0,Math.PI*2);strand(ctx,loop);
  }
  const wrap=new Path2D();
  wrap.moveTo(121,144);wrap.bezierCurveTo(117,153,127,158,144,154);
  wrap.bezierCurveTo(153,151,142,143,136,149);strand(ctx,wrap);
  pulley(ctx,150+block*2,151-block*3,-.5+block*.42,1);
  const tail=new Path2D();
  tail.moveTo(145+block*2,154-block*2);tail.bezierCurveTo(132,163,135,144,127,148);
  tail.bezierCurveTo(117,150,120,157,113,157);
  tail.quadraticCurveTo(109,156,107-loose*3,162-loose*3);strand(ctx,tail);
  ctx.restore();
}
