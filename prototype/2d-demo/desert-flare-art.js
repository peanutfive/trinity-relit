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

export function drawDesertFlare(ctx,loadImage,stage,age,effects=true,portrait=false) {
  const path=paths[stage];
  if(!path)return false;
  const sky=loadImage(desertSkyPlate);
  if(!sky?.naturalWidth)return false;
  const w=portrait?265:215,h=w*86/208,x=(480-w)/2,y=portrait?18:11;
  ctx.save();
  ctx.fillStyle='#24271f';ctx.fillRect(x-2,y-2,w+4,h+4);
  ctx.strokeStyle='#ad9874';ctx.lineWidth=.75;ctx.strokeRect(x-1,y-1,w+2,h+2);
  ctx.translate(x,y);ctx.scale(w/208,h/86);
  ctx.drawImage(sky,2*sky.naturalWidth/480,3*sky.naturalHeight/288,
    208*sky.naturalWidth/480,86*sky.naturalHeight/288,0,0,208,86);
  const life=stage===2?1.12:1.70;
  const t=effects?Math.max(.03,Math.min(1,age/life)):.70;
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
