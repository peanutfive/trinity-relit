// The view between the landing uprights is painted in the same predawn
// light as both flights. Follow three groups of vehicles across that ground.
export const landingPlate='./assets/desert-ladder-landing-v1.webp';
const columns=[
  [30,99,93,149,6],
  [139,97,83,151,6],
  [23,128,105,151,5],
];

export function headlightsPage(text){
  return /A faint rumble|Headlights|LOTS of them|沙漠那头传来|车灯/.test(text);
}

export function headlightsBounds(portrait,playerX){
  const w=portrait?210:180;
  return {w,h:w*86/148,x:playerX>240?14:480-w-14,y:10};
}

export function drawHeadlights(ctx,loadImage,age,effects,portrait,playerX){
  const img=loadImage(landingPlate);
  if(!img?.naturalWidth)return false;
  const {w,h,x,y}=headlightsBounds(portrait,playerX);
  ctx.save();
  ctx.fillStyle='#23251f';ctx.fillRect(x-2,y-2,w+4,h+4);
  ctx.strokeStyle='#ad9874';ctx.lineWidth=.75;ctx.strokeRect(x-1,y-1,w+2,h+2);
  ctx.translate(x,y);ctx.scale(w/148,h/86);
  ctx.beginPath();ctx.rect(0,0,148,86);ctx.clip();
  ctx.translate(0,-65);
  ctx.drawImage(img,0,0,480,288);
  ctx.fillStyle='#10192e55';ctx.fillRect(0,65,148,86);
  for(const [a,b,c,d,count] of columns){
    for(let i=0;i<count;i++){
      const t=.52-.093*i+(effects ? .18*Math.min(1,age/4) : .14);
      const px=a+(c-a)*t+2*Math.sin(6*t),py=b+(d-b)*t+1.2*Math.sin(i*5);
      const size=.57+t*.63;
      ctx.save();
      ctx.translate(px,py);
      ctx.scale(size,size);
      ctx.fillStyle='#211e26';ctx.fillRect(-2.4,-2.1,4.8,3.1);
      ctx.globalCompositeOperation='lighter';
      const halo=ctx.createRadialGradient(0,0,0,0,0,4);
      halo.addColorStop(0,'#ffc88091');halo.addColorStop(1,'#ff9c3400');
      ctx.fillStyle=halo;ctx.fillRect(-4,-4,8,8);
      ctx.fillStyle='#fff7db';
      for(const side of [-1,1])ctx.fillRect(side*1.25-.62,-.58,1.24,1.16);
      ctx.rotate(Math.atan2(d-b,c-a));
      const beam=ctx.createLinearGradient(0,0,7,0);
      beam.addColorStop(0,'#ffdc9244');beam.addColorStop(1,'#ffc46600');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(11,-3);
      ctx.lineTo(11,3);ctx.lineTo(0,1);ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}
