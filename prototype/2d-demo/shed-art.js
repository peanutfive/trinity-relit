import {lookoutSeat,lookoutTrench,drawLookout,drawRunner,coverPose} from './shed-sentries.js';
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

// The small doorway and the close view share a single silhouette. Draw in
// tenths of a scene unit so limbs, cuffs and the cast shadow stay aligned.
function doorwayFigure(c,pose){
  c.save();c.translate(405.8,128);c.scale(.1,.1);
  const path=(color,...p)=>{
    c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fill();
  };
  const umbra=c.createLinearGradient(0,0,0,60);
  umbra.addColorStop(0,'#3c2825ad');umbra.addColorStop(1,'#492d2200');
  path(umbra,-10,-1,-3,0,0,14,5,0,10,0,25,57,-9,57);
  dot(c,'#4a3029ab',0,-1,16,2.2);
  path('#302831',-9,-36,8,-36,11,-3,6,-2,0,-26,-4,-2,-10,-2);
  path('#56423e',1,-33,8,-31,10,-4,7,-5);
  path('#271f24',-10,-5,-4,-5,-4,0,-15,0,-15,-2);
  path('#30252a',6,-5,10,-4,12,0,2,0);
  path('#422f29',-5,-69,3,-69,5,-64,11,-60,8,-46,11,-30,-11,-32,-9,-47,-11,-60,-5,-64);
  path('#715048',-6,-64,2,-61,5,-40,-6,-53,-3,-54);
  path('#382c2b',-4,-64,1,-62,1,-53);
  path('#563e35',-5,-66,-8,-70,-7,-78,5,-78,5,-68,0,-64);
  path('#c28a5a',-7,-75,-10,-71,-7,-71,-5,-66,-7,-67);
  c.save();c.translate(-1,-76);c.rotate(pose===1?.29:-.05);
  dot(c,'#28232a',0,0,12.5,1.6);
  path('#39292a',-7,0,-6,-6,5,-7,7,0);
  box(c,'#a26742',-6,-6.5,10,.65);
  c.restore();
  c.lineCap='round';c.lineJoin='round';
  const arm=(color,w,x,y,a,b,d,f)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineTo(d,f);c.stroke();
  };
  arm('#302629',5,-9,-58,-13,-46,pose===2?-2:-12,pose===2?-51:-37);
  const hand=[ [8,-38],[-6,-76],[-8,-49],[-8,-68] ][pose];
  arm('#f5c374',6,10,-58,13,-47,...hand);
  arm('#4a3632',5.6,9,-58,12,-47,...hand);
  dot(c,'#8f6048',...hand,2.3,2.6);
  if(pose===2)dot(c,'#f4c894',-4,-49,1);
  if(pose===3)arm('#31252b',1.6,-7,-68,-16,-67,-17,-70);
  c.restore();
}

// Heads rise in succession at the first call, turn towards the sound,
// hold briefly, then settle. The game clock never advances for the gesture.
export function sentryReaction(age,index){
  const t=age-index*.13;
  if(!(t>0 && t<2.35))return 0;
  const f=Math.min(1,t/.22,(2.35-t)/.72);
  return f*f*(3-2*f);
}

function trench(c,occupied,age,t,cover){
  dot(c,'#533c36a8',436,133,17,1.2);
  dot(c,'#3a3030b8',436,132.9,14,.85);
  if(occupied)for(const [index,[x,y]] of [[426,132],[434,131.5],[444,132.1]].entries()){
    const rise=sentryReaction(age,index);
    const motion=Number.isFinite(cover)&&coverPose(index,cover);
    if(motion?.phase==='seat'){
      if(index===1)drawLookout(c,lookoutSeat,t,0);
      continue;
    }
    if(motion?.phase==='run'){drawRunner(c,motion);continue;}
    if(index===1){drawLookout(c,lookoutTrench,t,rise);continue;}
    c.save();c.translate(-.48*rise,-1.46*rise);
    dot(c,'#454032',x,y+1,2.15,.95);
    dot(c,'#795743',x-.2,y-.14,.94,1.28);
    dot(c,'#353434',x,y-.97,1.32,1.05);
    dot(c,'#726951',x+.38,y-1.44,.82,.52);
    dot(c,'#2f2928',x-.25-.35*rise,y-.67,1.58,.28);
    c.restore();
  }
  for(let i=0;i<27;i++){
    const x=419+i*1.29,y=133.93+.28*Math.cos(i*5);
    dot(c,'#56443eaa',x,y+.46,1.94,.58);
    dot(c,['#87685b','#795d51','#896c5c'][i%3],x,y,1.7,.69);
    dot(c,'#b59077aa',x+.19,y-.45,.9,.24);
  }
}

// Geometry is in the plate's coordinate space, also used by the inset.
// A distant tap can mean several seconds of walking. Frame only the chosen
// detail, so the figure and the shelter behind it remain distinguishable.
export function drawShedApproach(c,target){
  if(!target?.faceAt || target.kind!=='desert_landmark')return;
  const [x,y]=target.faceAt;
  const width=target.pointerShape?.rx ?? 14;
  c.save();
  c.translate(x,y);
  c.beginPath();
  for(const side of [-1,1]){
    c.moveTo(side*(width-2),-4);
    c.lineTo(side*width,-4);
    c.lineTo(side*width,4);
    c.lineTo(side*(width-2),4);
  }
  c.lineWidth=1.6;c.strokeStyle='#36211ccb';c.stroke();
  c.lineWidth=.8;c.strokeStyle='#ffdf92';c.stroke();
  c.restore();
}

export function drawShedEntrance(c,s,t,turn=s.turns,age=Infinity,cover=Infinity){
  const {pose,man,drivers}=shedView(s,turn);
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
    doorwayFigure(c,pose);
    if(pose===3)for(let i=0;i<4;i++){
      const k=(i*.25+t*.39)%1;
      dot(c,'rgba(255,232,203,'+(.38*(1-k))+')',404-2*k,121-3*k,.34+.55*k);
    }
  }
  if(drivers)for(const [index,[x,y]] of [[319,118],[353,119]].entries()){
    const rise=sentryReaction(age,index);
    if(index){drawLookout(c,lookoutSeat,t,rise);continue;}
    c.save();c.translate(-.52*rise,-.86*rise);
    dot(c,'#483a37',x,y+.6,1.9,.92);
    dot(c,'#a47858',x,y-.55,.83,1.08);
    dot(c,'#343131',x,y-1.18,1.14,.59);
    box(c,'#b3916d',x-1-.25*rise,y-1.55,1.45,.21);
    c.restore();
  }
  trench(c,!drivers,age,t,cover);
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
  ['examine thin man',[392,112,27,19]],['listen to thin man',[392,112,27,19]],
  ['talk to thin man',[389,109,35,25]],['talk to soldiers',[302,100,80,44]],
  ['examine shed',[98,87,82,54]],['look under shed',[103,142,74,46]],['listen to shed',[121,95,56,36]],
  ['look behind shed',[366,98,82,48]],['examine shelter',[372,98,77,48]],
  ['examine entrance',[387,109,38,26]],['look inside shelter',[391,112,28,20]],
  ['listen to shelter',[381,108,48,30]],['examine jeeps',[302,100,80,44]],
  ['examine soldiers',[335,109,43,27]],['listen to jeeps',[302,100,80,44]],
]);
function frame(view,input,above){
  if(input?.endsWith('thin man')&&!view.man)return;
  const crop=!view.drivers&&input?.endsWith('soldiers')?[413,118,46,28]:crops.get(input);
  if(!crop)return;
  const [sx,sy,sw,sh]=crop,scale=Math.min(138/sw,79/sh);
  const w=sw*scale,h=sh*scale;
  return {sx,sy,scale,w,h,x:240-w/2,y:above?186:14};
}
// Use the same crop to draw and pick. Only a passive observation can
// follow a click inside the frame, never walking into the guards' sights.
export function shedDetailAction(s,input,point,above){
  const view=shedView(s);
  const vehicle=input==='examine jeeps'&&view.drivers;
  if(!vehicle&&!['examine shelter','look behind shed'].includes(input))return;
  const {sx,sy,scale,w,h,x,y}=frame(view,input,above);
  if(point.x<x||point.y<y||point.x>x+w||point.y>y+h)return;
  const u=sx+(point.x-x)/scale,v=sy+(point.y-y)/scale;
  if(vehicle){
    if([[319,118],[lookoutSeat.x,lookoutSeat.y]].some(([a,b])=>Math.abs(a-u)<10&&Math.abs(b-v)<8))
      return 'examine-soldiers';
  }else if(u>=395&&u<=415&&v>=114&&v<=136)return 'look-inside-shelter';
}
export function drawShedDetail(c,s,plate,input,t,above,turn=s.turns,age=Infinity){
  const layout=frame(shedView(s,turn),input,above);
  if(!layout||!plate?.naturalWidth)return;
  const {sx,sy,scale,w,h,x,y}=layout;
  c.save();
  box(c,'#211b1a',x-2,y-2,w+4,h+4);
  c.strokeStyle='#d3b786';c.lineWidth=.7;c.strokeRect(x-1,y-1,w+2,h+2);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  c.translate(x,y);c.scale(scale,scale);c.translate(-sx,-sy);
  c.drawImage(plate,0,0,480,288);
  drawShedEntrance(c,s,t,turn,age);
  c.restore();
}
