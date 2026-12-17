import {shedView} from './shed-clock.js';

const box=(c,color,...bounds)=>{c.fillStyle=color;c.fillRect(...bounds);};
function dot(c,color,x,y,r,h=r){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill();
}
function pool(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'rgba(255,182,95,0)');
  box(c,g,x-r,y-r,2*r,2*r);
}

// Geometry is in the plate's coordinate space, also used by the inset.
export function drawShedEntrance(c,s,t){
  const {pose,man,drivers}=shedView(s);
  c.save();
  pool(c,405,124,12,'rgba(255,188,107,.46)');
  const door=c.createLinearGradient(402,0,408,0);
  door.addColorStop(0,'#8d5635');door.addColorStop(.26,'#d5a361');
  door.addColorStop(.76,'#ffdfa0');door.addColorStop(1,'#c8864d');
  box(c,door,402.1,117.8,5.8,10.2);
  box(c,'#5b4439',401,116.9,8,1.1);
  box(c,'#704735',402.8,119,1.1,8.8);
  box(c,'#ffcf85',401.7,127.7,6.5,.5);
  const spill=c.createLinearGradient(0,128,0,142);
  spill.addColorStop(0,'rgba(255,200,120,.72)');spill.addColorStop(1,'rgba(255,187,117,0)');
  c.fillStyle=spill;c.beginPath();c.moveTo(402,128);c.lineTo(408,128);c.lineTo(418,142);
  c.lineTo(393,142);c.fill();
  if(man){
    // A distant, anonymous backlit figure. Its presence advances only on turns.
    const x=405.8;
    dot(c,'#55403691',x,129.2,1.25,1.8);
    box(c,'#382c2b',x-.94,124,.74,4);
    box(c,'#463331',x+.3,124,.74,4);
    box(c,'#40312e',x-1.12,121.35,2.28,3.8);
    dot(c,'#33292a',x-.06,120.65,.85,1.06);
    box(c,'#302729',x-1.25,119.96,2.56,.35);
    box(c,'#372929',x-.79,119.3,1.47,.82);
    box(c,'#c48653',x+.93,121.7,.2,2);
    if(pose===3)for(let i=0;i<4;i++){
      const k=(i*.25+t*.39)%1;
      dot(c,'rgba(255,232,203,'+(.38*(1-k))+')',404-2*k,121-3*k,.34+.55*k);
    }
  }
  if(drivers)for(const [x,y] of [[319,118],[353,119]]){
    dot(c,'#483a37',x,y+.6,1.9,.92);
    dot(c,'#a47858',x,y-.55,.83,1.08);
    dot(c,'#343131',x,y-1.18,1.14,.59);
    box(c,'#b3916d',x-1,y-1.55,1.45,.21);
  }
  c.restore();
}

export const jeepPassingPage=text=>/jeep roars past|吉普车轰鸣着驶过/i.test(text);

// The jeep veers onto the road, then disappears behind the edge of the
// corrugated wall. Dust stays on the shoulder after the wheels pass.
export function drawPassingJeep(c,age){
  if(!(age>=0&&age<3.3))return;
  const position=u=>[322-184*u*u,130+11*u-2*u*u];
  c.save();c.beginPath();c.rect(166,106,190,43);c.clip();
  for(let i=0;i<36;i++){
    const a=age-i*.063;
    if(a<0||a>1)continue;
    const [x,y]=position(i*.063/2.3);
    dot(c,'rgba(214,167,120,'+(.27*(1-a))+')',x+10+6*a,y-1-a*(i%4),2+7*a,1+3*a);
  }
  const u=Math.min(1,age/2.3),[x,y]=position(u);
  c.translate(x,y);c.scale(.68+.36*u,.68+.36*u);
  dot(c,'#422f2b8c',1,0,18,1.8);
  for(const wx of [-10,11]){
    dot(c,'#29252a',wx,-3.4,3.55);
    dot(c,'#6f5d50',wx,-3.4,1.92);
    dot(c,'#342f2e',wx+Math.sin(47*u*u),-3.4+Math.cos(47*u*u),.54);
  }
  c.translate(0,.21*Math.sin(u*42));
  box(c,'#554b3b',-16,-8,32,4);
  box(c,'#493f37',4,-11,12,5);box(c,'#302931',16,-10,2.2,6.5);
  box(c,'#87715a',-16,-8,10,.9);box(c,'#9d8260',4,-11,12,.8);
  box(c,'#413938',-6,-15,1,8);box(c,'#c3976c',-5,-15,.5,7);
  box(c,'#504537',-2,-11,4,4);dot(c,'#39302e',0,-12,1.7);
  box(c,'#513c30',-17,-5,5,.8);pool(c,-15.5,-7,4,'#ffca8182');
  dot(c,'#f6ce91',-15.5,-7,1);
  c.restore();
}

const crops=new Map([
  ['examine shed',[98,87,82,54]],['look under shed',[103,142,74,46]],['listen to shed',[121,95,56,36]],
  ['look behind shed',[366,98,82,48]],['examine shelter',[372,98,77,48]],
  ['examine entrance',[387,109,38,26]],['look inside shelter',[391,112,28,20]],
  ['listen to shelter',[381,108,48,30]],['examine jeeps',[302,100,80,44]],
  ['examine soldiers',[335,109,43,27]],['listen to jeeps',[302,100,80,44]],
]);
export function drawShedDetail(c,s,plate,input,t,above){
  const crop=crops.get(input);
  if(!crop||!plate?.naturalWidth)return;
  const [sx,sy,sw,sh]=crop,scale=Math.min(138/sw,79/sh);
  const w=sw*scale,h=sh*scale,x=240-w/2,y=above?186:14;
  c.save();
  box(c,'#211b1a',x-2,y-2,w+4,h+4);
  c.strokeStyle='#d3b786';c.lineWidth=.7;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(scale,scale);c.translate(-sx,-sy);
  c.drawImage(plate,0,0,480,288);
  drawShedEntrance(c,s,t);
  c.restore();
}
