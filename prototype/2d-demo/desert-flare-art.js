// The opening of the tower-platform painting contains an unobstructed slice
// of the predawn desert horizon, left of the rail and below the cloud cover.
export const desertSkyPlate = './assets/desert-shack-platform-v1.webp';
const paths = [null,
  [[45,74], [58,1], [105,5], [151,36]],
  [[71,74], [88,21], [108,9], [129,28]],
  [[37,55], [70,11], [127,12], [176,48]],
];

function point(path,t) {
  const u=1-t;
  return [0,1].map(axis=>u*u*u*path[0][axis]+3*u*u*t*path[1][axis]
    +3*u*t*t*path[2][axis]+t*t*t*path[3][axis]);
}

// The crater plate has a bright blue horizon. Keep the road legible under
// the same predawn sky as the tower, without tinting the text or the compass.
export function drawCraterDawn(ctx,state){
  const origin=state.counters?.desert_clock_arrival_turn;
  if(!Number.isSafeInteger(origin)||!Number.isFinite(state.turns))return;
  const dawn=Math.min(1,Math.max(0,(state.turns-origin)/124));
  ctx.save();
  ctx.globalCompositeOperation='multiply';
  const light=ctx.createLinearGradient(0,0,0,288);
  light.addColorStop(0,'#69637c');
  light.addColorStop(.13,'#a18ca1');
  light.addColorStop(.33,'#b79b9c');
  light.addColorStop(.78,'#d2b9af');
  light.addColorStop(1,'#bca4a3');
  ctx.fillStyle=light;ctx.fillRect(0,0,480,288);
  ctx.globalCompositeOperation='source-over';
  const haze=ctx.createLinearGradient(0,0,0,123);
  haze.addColorStop(0,'#22293999');
  haze.addColorStop(.29,'#c27a574a');
  haze.addColorStop(1,'#43395100');
  ctx.fillStyle=haze;ctx.fillRect(0,0,480,123);
  ctx.fillStyle='rgba(30,33,61,'+(.26-.2*dawn)+')';
  ctx.fillRect(0,0,480,288);
  ctx.restore();
}

export function skyFrame(portrait,observer,clearTop=0,scale=1){
  const y=Math.min(210,Math.max(portrait?18:11,clearTop));
  const width=Math.min(portrait?265:215,(288-y-8)*208/86);
  const halfWidth=Math.max(17,10*scale+5);
  if(observer&&observer.y-Math.max(45,36*scale+6)<y+width*86/208&&Math.abs(observer.x-240)<width/2+halfWidth){
    const w=Math.min(width,222-halfWidth);
    return {w,h:w*86/208,x:observer.x<=240?462-w:18,y};
  }
  return {w:width,h:width*86/208,x:(480-width)/2,y};
}
export function drawDesertFlare(ctx,loadImage,stage,age,effects=true,frame=skyFrame(false)) {
  const path=paths[stage];
  if(!path)return false;
  const sky=loadImage(desertSkyPlate);
  if(!sky?.naturalWidth)return false;
  const life=stage===2?1.12:1.70;
  const t=effects?Math.max(.03,Math.min(1,age/life)):.70;
  // One slow sweep across the scene. The short second flight fades sooner.
  if(effects&&age>0&&age<life){
    const [px,py]=point(path,t);
    const glow=ctx.createRadialGradient(px*2.3,py,4,px*2.3,py,285);
    glow.addColorStop(0,'#ffd690');glow.addColorStop(1,'#f1ae5a00');
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.globalAlpha=.25*Math.sin(Math.PI*t);
    ctx.fillStyle=glow;ctx.fillRect(0,0,480,288);ctx.restore();
  }
  const {w,h,x,y}=frame;
  ctx.save();
  ctx.fillStyle='#24271f';ctx.fillRect(x-2,y-2,w+4,h+4);
  ctx.strokeStyle='#ad9874';ctx.lineWidth=.75;ctx.strokeRect(x-1,y-1,w+2,h+2);
  ctx.translate(x,y);ctx.scale(w/208,h/86);
  ctx.drawImage(sky,2*sky.naturalWidth/480,3*sky.naturalHeight/288,
    208*sky.naturalWidth/480,86*sky.naturalHeight/288,0,0,208,86);
  const alpha=effects?Math.max(0,Math.min(1,(life+.38-age)/.38)):1;
  if(alpha>0){
    const tail=Math.max(0,t-.32);
    ctx.lineCap='round';
    for(let i=0;i<10;i++){
      const a=point(path,tail+(t-tail)*i/10),b=point(path,tail+(t-tail)*(i+1)/10);
      ctx.globalAlpha=alpha*(.12+.065*i);ctx.strokeStyle=i<6?'#d9ab7d':'#ffeabe';
      ctx.lineWidth=.55+.075*i;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
    const [px,py]=point(path,t),g=ctx.createRadialGradient(px,py,0,px,py,5);
    g.addColorStop(0,'#fff2c4');g.addColorStop(.32,'#f4bc77');g.addColorStop(1,'rgba(236,172,103,0)');
    ctx.globalAlpha=alpha*.78;ctx.fillStyle=g;ctx.fillRect(px-5,py-5,10,10);
    ctx.globalAlpha=alpha;ctx.fillStyle='#fff8dd';ctx.beginPath();ctx.arc(px,py,1.03,0,Math.PI*2);ctx.fill();
    if(stage===2&&t>.53){
      ctx.fillStyle='#e8b277';ctx.fillRect(px-2,py+2,.9,.9);ctx.fillRect(px-4,py+3.8,.7,.7);
    }
  }
  ctx.restore();
  return true;
}
