import {towerInSight} from './tower-watch.js';
import {landingLight} from './tower-landing.js';

// The lines hang beyond the lip of the landing. Keep the anchors fixed;
// the loose lower spans lag behind the wind at the top of the tower.
const runs=[
  {x:86,lean:-11,phase:0,width:2.2,shadow:'#231f22',body:'#47414a',edge:'#ab8974'},
  {x:101,lean:-14,phase:.72,width:4.9,shadow:'#30201b',body:'#77513b',edge:'#cea56e'},
  {x:111,lean:-12,phase:1.28,width:1.7,shadow:'#241f28',body:'#47404b',edge:'#a2887e'}
];

export function cableAt(run,y,time){
  const u=y/288,wind=6*Math.sin(time*1.37-u*1.6+run.phase)+1.6*Math.sin(time*2.41+run.phase);
  return run.x+run.lean*u+Math.sin(Math.PI*.78*u)*wind;
}

function drawSpan(ctx,run,time){
  const stroke=new Path2D();
  stroke.moveTo(run.x,0);
  for(let y=6;y<=288;y+=6)stroke.lineTo(cableAt(run,y,time),y);
  ctx.lineWidth=run.width;ctx.strokeStyle=run.shadow;ctx.stroke(stroke);
  ctx.save();ctx.translate(-run.width*.11,0);
  ctx.lineWidth=run.width*.68;ctx.strokeStyle=run.body;ctx.stroke(stroke);
  if(run.width>4){
    for(let y=1;y<288;y+=3.5){
      const x=cableAt(run,y,time);
      ctx.beginPath();ctx.moveTo(x-1.7,y+1.2);ctx.quadraticCurveTo(x,y+.6,x+1.5,y-1.4);
      ctx.lineWidth=.95;ctx.strokeStyle='#2a1814bd';ctx.stroke();
      ctx.beginPath();ctx.moveTo(x-1.6,y+1.9);ctx.lineTo(x+.5,y+.6);
      ctx.lineWidth=.72;ctx.strokeStyle=run.edge;ctx.stroke();
    }
  }
  ctx.translate(-run.width*.26,0);
  ctx.lineWidth=.5;ctx.strokeStyle=run.edge;ctx.stroke(stroke);ctx.restore();
}

export function drawLanding(ctx,state,time){
  ctx.save();
  if(landingLight(state)){
    ctx.globalCompositeOperation='screen';
    const glow=ctx.createRadialGradient(173,85,0,173,85,48);
    glow.addColorStop(0,'#fffefa');glow.addColorStop(.11,'#fff5e199');glow.addColorStop(1,'#ffe2cb00');
    ctx.fillStyle=glow;ctx.fillRect(125,37,96,96);
    const haze=ctx.createLinearGradient(173,85,352,151);
    haze.addColorStop(0,'#fff7e32c');haze.addColorStop(.4,'#ffe3be11');haze.addColorStop(1,'#ffefdc00');
    ctx.fillStyle=haze;
    for(let i=0;i<9;i++){
      ctx.beginPath();ctx.moveTo(173,85);ctx.lineTo(389,141-i*5);
      ctx.lineTo(350,186+i*6);ctx.fill();
    }
    if(towerInSight(state)){
      const light=ctx.createRadialGradient(225,179,0,225,179,78);
      light.addColorStop(0,'#fff7e45e');light.addColorStop(1,'#fff7e400');
      ctx.fillStyle=light;ctx.fillRect(147,101,156,156);
    }
    ctx.globalCompositeOperation='source-over';
  }
  for(const run of runs)drawSpan(ctx,run,time);
  ctx.restore();
}
