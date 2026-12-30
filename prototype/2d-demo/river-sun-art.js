// All positions are in the game's 480 × 288 coordinates. The two sun
// columns line up with the long highlights in the painted river plate.
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
function halo(c,x,y,rx,ry,color,strength){
  c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=clamp(strength);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(.29,color+'a2');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function ripples(c,x,y,w,h,time,gain){
  c.save();
  c.fillStyle='#ffe6ad';
  for(let j=1;j<68;j++){
    const p=j/68,phase=j*2.2+time*.85;
    const wave=Math.sin(phase);
    const spread=(2+Math.cos(j*2.718))*.33;
    const drift=.55*Math.sin(j*5.26)+.29*Math.cos(j*1.48)+.1*wave;
    const length=w*spread*(.47+.24*wave);
    c.globalAlpha=clamp(gain*(.47+.44*Math.cos(phase+j))*(1-p*p));
    c.fillRect(x+drift*w-length*.5,y+p*h+.65*wave,length,.4+p*.63);
  }
  c.restore();
}
export function drawSunTrail(c,spot,time){
  if(!spot)return;
  const [x,y]=spot.faceAt;
  c.save();
  if(spot.id==='sand_bar:sun'){
    // Cool only the old shafts on the water before painting the current
    // reflection. Leave dark ripples, the sandy spit and boat untouched.
    c.save();
    c.globalCompositeOperation='color';
    halo(c,354,86,86,156,'#284751',1);
    halo(c,302,54,55,87,'#294752',.95);
    c.globalCompositeOperation='darken';
    halo(c,367,103,62,119,'#2c484f',.92);
    halo(c,300,59,45,70,'#364f57',.80);
    c.restore();
    if(spot.side!==0)halo(c,348,9,156,92,'#374a52',.88);
  }
  c.globalCompositeOperation='screen';
  halo(c,x,y,77,53,'#ffc071',.22);
  halo(c,x,0,89,175,'#f09d48',.13);
  halo(c,x,y,16,29,'#ffbc5e',.38);
  ripples(c,x,y-26,24,54,time,.54);
  ripples(c,x,y-16,13,41,time,.72);
  ripples(c,x,y-9,7,26,-time,.88);
  c.restore();
}

const horizon=80;
const blend=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
function sky(c,night,dawn){
  const top=blend([28,44,61],[60,90,110],dawn);
  const haze=blend([192,83,59],[242,186,111],dawn);
  const dim=night*.78;
  const g=c.createLinearGradient(0,0,0,horizon);
  const band=(t,colors)=>g.addColorStop(t,'rgb('+colors.join(',')+')');
  band(0,blend(top,[17,26,48],dim));
  band(.35,blend(blend([111,75,83],[180,153,135],dawn),[45,44,69],dim));
  band(.75,blend(haze,[113,67,66],dim));
  band(1,blend([255,200,120],[194,104,70],dim));
  c.fillStyle=g;c.fillRect(0,0,480,horizon);
}
// A fixed set of wind-sheared banks of vapour. The camera can turn, but
// the cloud silhouettes remain anchored while a line is being read.
let cloudBank;
function hazeLayer(c){
  if(cloudBank)return cloudBank;
  const surface=c.canvas.ownerDocument.createElement('canvas');
  surface.width=480;surface.height=horizon;
  const a=surface.getContext('2d');
  for(let i=1;i<94;i++){
    const x=240+245*Math.sin(i*23.81);
    const y=10+53*(1+Math.cos(i*13.47))*.5+6*Math.sin(x/91);
    const w=27+24*Math.sin(i*5.27);
    halo(a,x,y+2,w+6,w*.11,'#ffb265',.21);
    halo(a,x,y,w+9,w*.21,'#392d46',.36);
  }
  cloudBank=surface;
  return surface;
}
function ridge(c,layer){
  c.beginPath();c.moveTo(0,horizon+1);
  for(let x=0;x<=480;x++){
    const crest=Math.sin(x*.024+layer*.8)*.4+Math.cos(x*.069-layer)*.28+
      Math.sin(x*.175)*.15+Math.sin(x*.314+layer)*.08+Math.cos(x*2.8)*.06;
    const island=clamp(Math.min(Math.abs(x-133),Math.abs(x-347))/76);
    const trees=layer===2?1.6*(1+Math.cos(x*45.8))+.92*Math.sin(2.7*x):0;
    const high=(1-.6*layer*.5)*(18+crest*17)+trees;
    c.lineTo(x,Math.round(horizon+2-high*island*island));
  }
  c.lineTo(480,horizon+1);c.closePath();
  c.fillStyle=['#69506690','#523e51b2','#24333cdc'][layer];c.fill();
}
export function solarFrame(stage,age,flipped,still=false){
  // Hold each composition while the player reads. Skipping and reduced
  // motion select the same key poses without advancing the shadow clock.
  const t=still?1:smooth(age/(stage===5?2.45:1.5));
  let progress=[.28*t,.29,.29+.17*t,.46+.04*t,.50+.5*t,t][stage];
  if(still)progress=[.23,.31,.414,.50,.91,.50][stage];
  const night=clamp(1-Math.abs(progress-.30)*4);
  const fall=progress<.5?24*(1-2*progress)**2:-(progress-.5)*46;
  const rise=progress<.5?-41*(.5-progress):28*(progress-.5)*2;
  const west={x:133,y:horizon-fall,power:1-smooth((progress-.54)*3.55),amber:true};
  const east={x:347,y:horizon-rise,power:smooth((progress-.27)*4.1)};
  if(flipped){west.x=347;east.x=133;}
  return {stage,progress,night,falling:west,rising:east};
}
function shine(c,sun){
  const {x,y,power,amber}=sun;
  if(power<=0)return;
  c.save();c.globalCompositeOperation='screen';
  halo(c,x,horizon-14,190,90,amber?'#f66929':'#ffbc57',.52*power);
  halo(c,x,y,55,53,amber?'#ff9628':'#ffbe4d',.94*power);
  c.fillStyle=amber?'#ffe3a0':'#fff6c6';
  c.beginPath();c.arc(x,y,10.6,0,Math.PI*2);c.fill();
  halo(c,x,y,24,22,'#ffe4a4',.83*power);
  c.restore();
}
function shadow(c,x,y,side,power){
  if(power<=.02)return;
  c.save();
  c.translate(x,y);c.scale(side,1);c.transform(1,-.1,-1.68,-.62,0,0);
  c.globalAlpha=.4*power;
  c.fillStyle='#130f24';
  c.beginPath();
  c.moveTo(-6,1);c.lineTo(-2,1);c.lineTo(0,-14);c.lineTo(3,1);c.lineTo(7,1);
  c.lineTo(6,-13);c.lineTo(10,-16);c.lineTo(8,-32);c.lineTo(4,-37);
  c.lineTo(5,-44);c.lineTo(-4,-44);c.lineTo(-5,-37);c.lineTo(-8,-33);
  c.lineTo(-9,-14);c.lineTo(-5,-13);c.closePath();c.fill();
  c.restore();
}
export function drawTwinSuns(c,frame,plate,time,actor,onHill=false,woods=false,flipped=false){
  if(!frame||!plate)return;
  const {progress:p,night,falling,rising}=frame;
  c.save();
  c.imageSmoothingEnabled=true;
  if(woods){
    c.save();
    if(flipped){c.translate(480,0);c.scale(-1,1);}
    c.drawImage(plate,0,plate.naturalHeight*.2,plate.naturalWidth,plate.naturalHeight*.8,0,horizon,480,288-horizon);
    c.restore();
  }else if(onHill){
    // Keep the player on the crest at sunset. The hill is the second
    // frame of the four-room woodland painting, not the river shoreline.
    const h=plate.naturalHeight/4;
    c.drawImage(plate,0,h*1.12,plate.naturalWidth,h*.68,0,horizon,480,288-horizon);
  }else c.drawImage(plate,0,40,480,251);
  // Grade the foreground separately from the high sky.
  c.fillStyle='rgba(24,19,38,'+(.39+.26*night)+')';c.fillRect(0,0,480,288);
  sky(c,night,p);
  c.drawImage(hazeLayer(c),0,0);
  c.save();c.beginPath();c.rect(0,0,480,horizon);c.clip();
  for(const sun of [falling,rising])shine(c,sun);
  c.globalAlpha=.3;c.drawImage(hazeLayer(c),0,0);c.globalAlpha=1;
  for(let i=0;i<3;i++)ridge(c,i);
  c.restore();
  if(onHill){
    const mist=c.createLinearGradient(0,horizon,0,horizon+29);
    mist.addColorStop(0,'#25343e');mist.addColorStop(.42,'#4b44418f');mist.addColorStop(1,'#65514400');
    c.fillStyle=mist;c.fillRect(0,horizon,480,29);
  }
  for(const sun of [falling,rising]){
    const {x,power,amber}=sun;
    c.save();c.globalCompositeOperation='screen';
    halo(c,x,horizon,118,33,amber?'#ff7139':'#ffc768',.54*power);
    halo(c,x,104,18,47,'#ffbd6c',.47*power);
    halo(c,x,155,172,109,amber?'#ed6524':'#ffb042',.33*power);
    if(!onHill){
      ripples(c,x,horizon+2,16,x<240?46:83,time,power);
      ripples(c,x,horizon+1,6,36,-time,power);
    }
    c.restore();
  }
  // On the stair or still aboard the dory the traveller never stands on
  // the beach. End the sightline in the distant mist instead.
  if(!actor){
    const cloud=c.createLinearGradient(0,89,0,148);
    cloud.addColorStop(0,'#39444c00');cloud.addColorStop(.62,'#3b474b');cloud.addColorStop(1,'#162428');
    c.fillStyle=cloud;c.fillRect(0,89,480,199);
    c.restore();
    return;
  }
  const hx=onHill?236:190,hy=onHill?164:169;
  for(const sun of [falling,rising])shadow(c,hx,hy,sun.x>hx?-1:1,sun.power);
  const watching=p<.375?falling:p>.56?rising:null;
  actor(hx,hy,watching?(watching.x<hx?'left':'right'):'up');
  const vignette=c.createRadialGradient(240,107,100,240,107,277);
  vignette.addColorStop(0,'#0a0f1900');vignette.addColorStop(1,'#080d1c88');
  c.fillStyle=vignette;c.fillRect(0,0,480,288);
  c.restore();
}
