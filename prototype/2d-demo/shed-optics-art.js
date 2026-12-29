export const shelterPlate='./assets/shelter-interior-v2.webp';
const smooth=n=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
export function lensPage(text=''){
  if(/cranes its neck|走鹃伸长脖子/.test(text))return 'bird';
  if(/steel key|wooden box|长木箱|钢钥匙/.test(text))return 'case';
  if(/inside of the shelter|technician|microphone|tension in his grasp|every face|技术员|麦克风/.test(text))return 'room';
  return null;
}
// Keep the object and the companion together when only routine messages
// follow. An arrival, a flare or an unfamiliar cue retains its own page.
export function shelterChoicePages(lines){
  const start=lines.findIndex(line=>line.includes('钢钥匙'));
  if(start<0)return lines;
  const first=start===1&&lines[0]==='[透过双筒望远镜看去]'?0:start;
  const tail=lines.slice(start+1);
  if(tail.some(line=>!/^(\[你得了|走鹃伸长脖子|石龙子在你的口袋里|口袋里的石龙子|你感觉到石龙子在口袋里)/.test(line)))return lines;
  const close=lines.slice(first).join('　');
  return close.length<=105?[...lines.slice(0,first),close]:lines;
}
export function shelterBirdPose(age){
  const lift=smooth(age/.42)*(1-.35*smooth((age-1.1)/.42));
  return {pose:'gesture',facing:'right',headTilt:-.37*lift,lean:lift};
}
// Measured on the original 1280×768 plate. The small bow and shaft sit
// on the open padlock, not on the traveller's own chest at the tower.
const keyPose={x:820,y:413,angle:.48,shaft:17,ringY:24,rx:6,ry:7};
function key(c){
  c.save();c.translate(keyPose.x,keyPose.y);c.rotate(keyPose.angle);
  c.lineCap='round';
  for(const [width,color] of [[6,'#351e13'],[3.4,'#a5afb0'],[1,'#fff1ce']]){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.moveTo(0,0);c.lineTo(0,keyPose.shaft);c.stroke();
    c.beginPath();c.ellipse(0,keyPose.ringY,keyPose.rx,keyPose.ry,0,0,Math.PI*2);c.stroke();
    c.translate(-.55,0);
  }
  c.restore();
}
const lensX=178,lensY=69;
function shelterCamera(close,age){
  const zoom=close?smooth(age/.52):0;
  const scale=(.61+.64*zoom)*480/1280;
  const focusX=(226+89*zoom)*1280/480;
  const focusY=(112+33*zoom)*768/288;
  return {scale,x:lensX-focusX*scale,y:lensY-focusY*scale};
}

export function shelterKeyHit(point,age){
  const camera=shelterCamera(true,age),s=camera.scale;
  const dx=point.x-(camera.x+keyPose.x*s),dy=point.y-(camera.y+keyPose.y*s);
  const cos=Math.cos(keyPose.angle),sin=Math.sin(keyPose.angle);
  const x=dx*cos+dy*sin,y=dy*cos-dx*sin;
  // The dark outline has a radius of three plate pixels. Allow three more
  // logical screen pixels for a finger, including the hole inside the bow.
  const margin=3*s+3;
  const shaftY=Math.max(0,Math.min(y,keyPose.shaft*s));
  if(Math.hypot(x,y-shaftY)<=margin)return true;
  return (x/(keyPose.rx*s+margin))**2+
    ((y-keyPose.ringY*s)/(keyPose.ry*s+margin))**2<=1;
}
export function drawShelterGlass(c,plate,page,age,refocus,showKey,inside){
  if(!plate?.naturalWidth||!['room','case'].includes(page))return;
  const close=page==='case';
  const camera=shelterCamera(close,age);
  // Leave the gap between lenses over the companion on the shed corner.
  const cx=lensX,cy=lensY,r=63,spread=48;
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
  c.translate(camera.x,camera.y);c.scale(camera.scale,camera.scale);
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
