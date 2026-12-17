import {towerWatch} from './tower-watch.js';

export function towerCue(text){
  if(/(?:平台上|棚屋里)突然亮如白昼|All at once the (?:platform|shack) is filled with light/.test(text))return 'beam';
  if(/吉普车驶上南边的公路|a jeep appears on the south road/.test(text))return 'jeep';
  return null;
}

function light(ctx,x,y,r,color){
  const halo=ctx.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,color);halo.addColorStop(1,'#ffedd600');
  ctx.fillStyle=halo;ctx.fillRect(x-r,y-r,2*r,2*r);
}

function drawBeam(ctx,indoors,t){
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.globalAlpha=.25+.75*t;
  if(indoors){
    // Light can only enter through the western door, then spill onto the floor.
    ctx.fillStyle='#f5f6ff89';
    ctx.beginPath();ctx.moveTo(26,97);ctx.lineTo(65,82);ctx.lineTo(65,153);ctx.lineTo(26,188);ctx.fill();
    const beam=ctx.createLinearGradient(33,153,360,267);
    beam.addColorStop(0,'#ffe7c094');beam.addColorStop(1,'#c6def900');
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(26,188);ctx.lineTo(65,153);ctx.lineTo(420,220+25*t);
    ctx.lineTo(260,327);ctx.fill();
    light(ctx,50,142,121,'#eaefffbc');
    light(ctx,181,197,185,'#ffedca34');
  }else{
    light(ctx,68,79,65,'#fbf9f6a0');
    light(ctx,68,79,7,'#ffffff');
    // Several overlapping shafts give the beam a soft edge without a
    // full-frame blur on mobile. The light settles below the roofline.
    ctx.save();
    ctx.translate(68,79);ctx.rotate(.055+.17*t);
    const beam=ctx.createLinearGradient(0,0,372,0);
    beam.addColorStop(0,'#fffffe39');beam.addColorStop(.45,'#fff3d41d');beam.addColorStop(1,'#d1ddf100');
    ctx.fillStyle=beam;
    for(let i=0;i<9;i++){
      const spread=17+i*8;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(372,-spread);ctx.lineTo(372,spread);ctx.fill();
    }
    ctx.restore();
    light(ctx,254,139,183,'#f6f6ed41');
  }
  ctx.restore();
}

function drawSouthRoad(ctx,t){
  // The road lies below the west end of the rail; keep the jeep off the deck.
  const point=u=>[19+98*u-12*Math.sin(u*Math.PI),238-143*u];
  ctx.save();
  ctx.lineCap='round';
  for(let i=0;i<40;i++){
    ctx.strokeStyle='rgba(36,33,44,'+(.19*Math.sin(Math.PI*i/40))+')';
    ctx.lineWidth=5-i/10;
    ctx.beginPath();ctx.moveTo(...point(i/40));ctx.lineTo(...point((i+1)/40));ctx.stroke();
  }
  if(t===null){ctx.restore();return;}
  const [x,y]=point(.22+t*.74),scale=1.2-t*.89;
  ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.globalAlpha=Math.min(1,4*(1-t));
  ctx.fillStyle='#282b30';ctx.fillRect(-4,-2,8,4);
  ctx.fillStyle='#47453a';ctx.fillRect(-3,-4,6,3);
  ctx.globalCompositeOperation='lighter';
  light(ctx,0,-2,10,'#ffc68488');
  for(const side of [-1,1]){
    ctx.fillStyle='#fff4ce';ctx.fillRect(2.7*side-.85,-2,1.7,1.5);
  }
  ctx.restore();
}

export function drawTowerWatch(ctx,s,cue,age,effects){
  const moment=towerWatch(s);
  if(!moment)return;
  const indoors=s.room==='shack';
  if(!indoors)drawSouthRoad(ctx,cue==='jeep'?(effects?Math.min(1,age/3.8):.34):null);
  if(!moment.lit||cue==='before')return;
  const sweep=effects&&cue==='beam'?Math.min(1,age/1.1):1;
  drawBeam(ctx,indoors,sweep);
}
