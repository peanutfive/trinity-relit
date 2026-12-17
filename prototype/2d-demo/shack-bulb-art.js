import {bulbOn} from './shack-bulb.js';

export function bulbMotion(before,after,input,time){
  if(before.room!=='shack'||after.room!=='shack'||before.turns===after.turns)return null;
  if(input==='touch bulb')return {time,kind:'swing'};
  if(bulbOn(before)!==bulbOn(after))return {time,kind:'pull'};
  return null;
}

export function bulbFrame(s,motion,clock){
  if(s.room!=='shack')return null;
  const t=motion?Math.max(0,clock-motion.time):Infinity;
  const pulling=motion?.kind==='pull'&&t<.68;
  const swinging=motion?.kind==='swing'&&t<2.7;
  const pull=pulling?Math.sin(Math.PI*Math.min(1,t/.43)):0;
  const angle=swinging ? .29*Math.sin(8.2*t)*Math.exp(-1.2*t)*(1-t/2.7):0;
  return {on:bulbOn(s),pulling,swinging,angle,pull};
}

function pool(ctx,x,y,r,tint){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,tint);light.addColorStop(1,'#ed862800');
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);
}

// Use the painted fixture itself, hinged at the ceiling beam. The post
// continues behind the fitting, sampled from the same upright below it.
export function drawBulb(ctx,frame,plate){
  if(!frame||!plate?.naturalWidth)return;
  const {angle,pull,on}=frame;
  const sx=plate.naturalWidth/480,sy=plate.naturalHeight/288;
  ctx.save();
  if(angle){
    ctx.drawImage(plate,234*sx,69*sy,12*sx,25*sy,234,43,12,25);
    ctx.lineWidth=1.8;ctx.strokeStyle='#231a15';
    ctx.beginPath();ctx.moveTo(240,13);ctx.lineTo(240-34*Math.sin(angle),13+34*Math.cos(angle));ctx.stroke();
  }
  ctx.translate(240,13);ctx.rotate(angle);ctx.translate(-240,-13);
  if(angle){
    ctx.save();ctx.beginPath();ctx.moveTo(237,44);ctx.lineTo(243,44);ctx.lineTo(243,56);
    ctx.bezierCurveTo(244,59,249,67,240,68);ctx.bezierCurveTo(231,67,236,59,237,56);
    ctx.clip();ctx.drawImage(plate,0,0,480,288);ctx.restore();
  }
  const end=90+11*pull;
  ctx.lineWidth=1.3;ctx.strokeStyle='#37271a';ctx.beginPath();ctx.moveTo(242,52);
  ctx.lineTo(249,52);ctx.lineTo(251,end);ctx.stroke();
  for(let y=52;y<end;y+=2.35){
    const x=249+2*(y-52)/(end-52);
    ctx.fillStyle='#b18a4b';ctx.fillRect(x-.65,y,1.3,1.35);
    ctx.fillStyle='#ffda90';ctx.fillRect(x-.58,y,.68,.6);
  }
  ctx.fillStyle='#392412';ctx.fillRect(248.5,end-1,5,6);
  ctx.fillStyle='#bc8747';ctx.fillRect(249,end,4,4);
  ctx.fillStyle='#ffdfa0';ctx.fillRect(249,end,1,3);
  if(on){
    ctx.globalCompositeOperation='screen';
    pool(ctx,240,62,122,'#fbad534b');
    pool(ctx,240,62,28,'#ffc2689c');
    pool(ctx,240,62,7,'#fff4a3');
    ctx.fillStyle='#fff5c6';ctx.beginPath();ctx.ellipse(240,62,3.8,4.8,0,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  if(on){
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.translate(240-Math.sin(angle)*125,172);
    ctx.scale(1,.49);
    pool(ctx,0,0,160,'#ed9d473e');
    ctx.restore();
  }
}
