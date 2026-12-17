export const shelterPlate='./assets/shelter-interior-v2.webp';
const smooth=n=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
export function lensPage(text=''){
  if(/cranes its neck|走鹃伸长脖子/.test(text))return 'bird';
  if(/steel key|wooden box|长木箱|钢钥匙/.test(text))return 'case';
  if(/inside of the shelter|technician|microphone|tension in his grasp|every face|技术员|麦克风/.test(text))return 'room';
  return null;
}
export function shelterBirdPose(age){
  const lift=smooth(age/.42)*(1-.35*smooth((age-1.1)/.42));
  return {pose:'gesture',facing:'right',headTilt:-.37*lift,lean:lift};
}
// Measured on the original 1280×768 plate. The small bow and shaft sit
// on the open padlock, not on the traveller's own chest at the tower.
function key(c){
  c.save();c.translate(820,413);c.rotate(.48);
  c.lineCap='round';
  for(const [width,color] of [[6,'#351e13'],[3.4,'#a5afb0'],[1,'#fff1ce']]){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.moveTo(0,0);c.lineTo(0,17);c.stroke();
    c.beginPath();c.ellipse(0,24,6,7,0,0,Math.PI*2);c.stroke();
    c.translate(-.55,0);
  }
  c.restore();
}
export function drawShelterGlass(c,plate,page,age,refocus,showKey,inside){
  if(!plate?.naturalWidth||!['room','case'].includes(page))return;
  const close=page==='case';
  const zoom=close?smooth(age/.52):0;
  const scale=(.61+.64*zoom)*480/1280;
  const x=226+(315-226)*zoom,y=112+(145-112)*zoom;
  // Leave the gap between lenses over the companion on the shed corner.
  const cx=178,cy=69,r=63,spread=48;
  c.save();
  c.fillStyle='rgba(15,15,19,.62)';c.fillRect(0,0,480,288);
  // Trace the outside arcs only. A complete ring around either lens
  // would bisect the box where the two fields of view overlap.
  const a=Math.acos(spread/r);
  c.beginPath();
  c.arc(cx-spread,cy,r,a,2*Math.PI-a);
  c.arc(cx+spread,cy,r,Math.PI+a,3*Math.PI-a);c.closePath();
  c.strokeStyle='#161718';c.lineWidth=9;c.stroke();
  c.strokeStyle='#c3a067';c.lineWidth=1.7;c.stroke();c.clip();
  c.save();
  c.translate(cx,cy);c.scale(scale,scale);c.translate(-x*1280/480,-y*768/288);
  c.drawImage(plate,0,0,1280,768);
  if(showKey)key(c);
  if(inside)inside(c);
  c.restore();
  if(refocus&&!close&&age<.42){
    c.fillStyle='rgba(232,197,142,'+.44*(1-smooth(age/.42))+')';c.fillRect(0,0,480,288);
  }
  const shade=c.createRadialGradient(cx,cy,28,cx,cy,117);
  shade.addColorStop(0,'#10172000');shade.addColorStop(.74,'#120d1010');shade.addColorStop(1,'#120d10ab');
  c.fillStyle=shade;c.fillRect(0,0,480,288);c.restore();
}

export function drawKeyContact(c,plate,progress,drawBird,resolve){
  if(progress<.4||progress>=.62)return;
  const t=(progress-.4)/.22;
  const approach=smooth(t/.4),retreat=smooth((t-.55)/.45);
  // The ring at (809,434) moves with the bill after contact.
  const dx=-169*(1-approach)-145*retreat,dy=18*(1-approach)+24*retreat;
  drawShelterGlass(c,plate,'case',Infinity,false,false,ctx=>{
    ctx.save();ctx.translate(-145*retreat,24*retreat);key(ctx);ctx.restore();
    const scale=6.6;
    drawBird(ctx,{x:809+dx-9*scale,y:434+dy+12.5*scale,scale,pose:'gesture',
      facing:'right',gape:1-smooth((t-.32)/.12)},0,false,resolve);
  });
}
