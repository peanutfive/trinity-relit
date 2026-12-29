// The room and the inspection view share the same painted relief. All
// coordinates are in shack units, including the four screw heads.
import {bulbOn} from './shack-bulb.js';
import {towerWatch} from './tower-watch.js';

const tau=Math.PI*2;
const panel=[284,176,311,199];
const screws=[[286,178],[309,178],[286,197],[309,197]];
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
function palette(g,...colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
const gradient=(c,x,y,u,v,...colors)=>palette(c.createLinearGradient(x,y,u,v),...colors);
function oval(c,x,y,w,h,ink){
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
}
function stroke(c,ink,width){
  c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}
function polygon(c,p,ink){
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y);
  c.closePath();c.fillStyle=ink;c.fill();
}
function streak(c,x,y,u,v,color,width=.36){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(c,color,width);
}
function speckle(c,x,y,w,h,n){
  // Fixed wear on the steel, even when the player turns the lamp on.
  let r=5179;
  const rand=()=>((r=r*16807%2147483647)/2147483647);
  for(let i=0;i<n;i++){
    c.fillStyle=i%5===0?'#3c281ab0':i%2?'#25181549':'#ffdfa730';
    c.fillRect(x+w*rand(),y+h*rand(),.18+rand()*.66,.1+rand()*.22);
  }
}
function head(c,x,y,r,angle,slot=false){
  c.save();c.translate(x,y);c.scale(r,r);
  oval(c,.24,.48,1.24,1.14,'#181516d4');
  oval(c,0,0,1.07,1.07,gradient(c,-.5,-1,.5,1,'#c4b9a3','#574e41','#201d19'));
  oval(c,0,0,.81,.81,gradient(c,-.23,-.84,.4,.66,'#ffebbb','#a79c8a','#675f55'));
  if(slot){
    c.rotate(angle);
    streak(c,-.73,.12,.73,.12,'#ffecb8',.14);
    streak(c,-.74,-.06,.74,-.06,'#251f18',.27);
  }else oval(c,0,0,.44,.43,'#453f34');
  c.restore();
}
function body(c,west,lit){
  const rim=west?'#ffe4b9':'#b2b2a3';
  // Cradle feet and worn edges. The shadow on the boards is a separate
  // pass so that an actor walking behind the assembly stays behind it.
  const iron=gradient(c,0,192,0,210,'#615747','#2d2823','#171719','#594f42','#231c19');
  for(const x of [193,230]){
    polygon(c,[[x,209],[x+3,204],[x+6,190],[x+11,188],[x+10,205],[x+13,209]],iron);
    streak(c,x+1,208,x+6,191,rim,.65);
    c.fillStyle='#211c1a';c.fillRect(x-1,207,14,2.8);
    streak(c,x,207,x+12,207,'#897761',.8);
    head(c,x+5,208.5,.84,0);
  }
  c.fillStyle=gradient(c,0,201,0,206,'#96846a','#4e4538','#241f1c');
  c.fillRect(197,201,42,4);
  c.save();c.translate(218,174);
  const sphere=palette(c.createRadialGradient(-12,-14,0,-2,-4,31),
    lit?'#f0cb91':'#cabab0','#988c7b','#797669','#514e48','#3c3937','#252528','#131417');
  oval(c,0,0,26.2,26.2,'#1b1918');oval(c,0,0,26,26,sphere);
  c.clip();
  speckle(c,-26,-26,52,52,1660);
  const rimGlow=palette(c.createRadialGradient(-19,-8,0,-21,-8,16),
    west?'#fff3d3c5':'#ffdaa059','#acb4ba20','#6584ae00');
  c.fillStyle=rimGlow;c.fillRect(-27,-27,54,54);
  c.beginPath();c.arc(0,0,25.6,Math.PI*.81,Math.PI*1.53);stroke(c,rim,west?1.04:.56);
  c.beginPath();c.arc(0,0,25.3,-.78,.98);stroke(c,'#baa38c65',.55);
  // Curved bands recede around the sides. Close-up reveals the sockets.
  for(const [axis,rad] of [[-11,23],[6,25.4],[18,18.35]]){
    const dy=axis===18?2.5:4;
    c.beginPath();c.ellipse(0,axis,rad,dy,-.14,0,Math.PI);
    stroke(c,'#171818b0',1.12);stroke(c,'#a99778aa',.34);
    for(let i=0;i<12;i++){
      const a=(i+.5)*Math.PI/12,x=rad*Math.cos(a);
      head(c,x,axis+dy*Math.sin(a)-x*.14,Math.min(1,.54+.53*Math.sin(a)),i);
    }
  }
  for(const x of [-16,-3,11,20]){
    c.beginPath();c.moveTo(-2,-26);c.bezierCurveTo(x*1.3,-23,x*1.65,20,x*.35,26);
    stroke(c,'#221f1c90',.65);stroke(c,'#ebd9ac77',.24);
  }
  for(const [x,y] of [[-19,1],[-11,-2],[-3,1],[6,0],[13,-4],[17,12],[-9,16],[-6,-15],[3,-16],[12,-17]])
    head(c,x,y,1.39,0);
  c.restore();
}

function loom(c){
  // Uneven drape: slate rubber, cloth braiding and intermittent highlights.
  const strands=[
    [211,151,245,140,234,211,282,190],[233,159,253,152,246,225,285,191],
    [200,171,244,155,224,216,282,195],[210,192,233,213,263,173,286,191],
    [226,169,241,190,255,213,282,192],[215,173,246,174,232,225,284,193],
    [222,157,258,164,227,205,282,189],[239,178,260,181,260,220,284,194],
    [201,182,213,209,253,195,282,196],[231,171,261,167,241,221,283,191]
  ];
  for(const [i,[x,y,...rest]] of strands.entries()){
    c.save();
    c.lineCap='round';c.beginPath();c.moveTo(x,y);c.bezierCurveTo(...rest);
    stroke(c,'#1e1514a1',2.24);stroke(c,i%3===0?'#473127':'#191b1c',1.4);
    c.translate(0,-.43);
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(...rest);
    stroke(c,i%3===0?'#aa7950':'#7b817e',.38);
    if(i%2===0){c.setLineDash([.3,1.42]);stroke(c,'#dbc19a77',.75);}
    c.restore();
    head(c,x,y,1.05,i);
  }
}
function enclosure(c,west,lit){
  const glow=west?'#eed5ad':lit?'#cba86f':'#aca496';
  const front=gradient(c,282,170,313,206,glow,'#786e5b','#5a5346','#504c43','#3a3732');
  polygon(c,[[278,169],[285,165],[316,166],[312,171]],gradient(c,290,164,290,171,glow,'#827965'));
  polygon(c,[[312,171],[316,166],[316,201],[312,207]],'#2a2925');
  c.fillStyle=front;c.fillRect(278,169,34.5,38);
  streak(c,278,169,312,169,'#d1be9c',.58);
  streak(c,278.35,170,278.35,205,glow,.65);
  for(const y of [176,187,198]){
    c.fillStyle='#3e3932';c.fillRect(279,y,3.4,4.5);
    head(c,280.5,y+1.5,1,1);
  }
  c.fillStyle='#211e1b';c.fillRect(283.35,175.4,28,24.8);
  c.fillStyle=gradient(c,284,176,310,199,glow,'#88806d','#655f51','#4f493f');
  c.fillRect(284,176,26.7,23);
  streak(c,284,176,310,176.2,'#fff1c9a0',.31);
  speckle(c,279,170,32,36,540);
  for(const [i,[x,y]] of screws.entries())head(c,x,y,1.44,[.3,-1.1,.98,-.47][i],true);
  streak(c,278,206,312,206,'#1f1a16',1.5);
  for(let i=0;i<6;i++)streak(c,285+i*3,202,286.6+i*3,202,'#36322a',.7);
}
export function fixtureShadow(c){
  c.save();
  for(const [x,y,w,h] of [[220,206,43,8],[263,206,47,4],[299,205,26,6]]){
    c.save();c.translate(x,y);c.scale(w,h);
    oval(c,0,0,1,1,palette(c.createRadialGradient(0,0,.02,0,0,1),'#130f0cca','#130d0b69','#23191300'));
    c.restore();
  }
  c.restore();
}

// Cache the deterministic paint, not the camera transform or hand motion.
// Skip the cache for a large view so individual slots stay crisp.
const plates=new Map();
function paint(c,west,lit){
  body(c,west,lit);loom(c);enclosure(c,west,lit);
}
export function drawShackFixture(c,s,west=towerWatch(s)?.lit??false){
  const lit=bulbOn(s);
  if(typeof document==='undefined')return paint(c,west,lit);
  const key=Number(west)*2+Number(lit);
  if(!plates.has(key)){
    const image=document.createElement('canvas');
    image.width=136*4;image.height=72*4;
    const ink=image.getContext('2d');
    ink.scale(4,4);ink.translate(-186,-141);
    paint(ink,west,lit);plates.set(key,image);
  }
  c.drawImage(plates.get(key),186,141,136,72);
}

const views={
  'examine sphere':[222,174,1.92],'examine bolts':[213,174,3.03],
  'examine cables':[250,184,2.04],'examine box':[291,186,2.34],
  'examine panel':[297,187,3.76],'turn screws':[297,187,3.76],
  'open panel':[297,187,3.76],'open box':[297,187,3.76],
};
export function fixtureView(input,rows,playerX){
  if(!Object.hasOwn(views,input))return;
  const [cx,cy,factor]=views[input];
  const height=Math.min(137,rows[1]-rows[0]-14);
  if(height<54)return;
  const width=height*1.72;
  const x=playerX<232?319:161,y=rows[0]+(rows[1]-rows[0])*.47;
  return {input,cx,cy,scale:factor*height/137,x,y,width,height};
}
export function fixtureHit(v,point){
  if(!v||Math.abs(point.x-v.x)>v.width/2||Math.abs(point.y-v.y)>v.height/2)return;
  const x=v.cx+(point.x-v.x)/v.scale,y=v.cy+(point.y-v.y)/v.scale;
  const screw=screws.some(([a,b])=>Math.hypot(x-a,y-b)<=4.2);
  if(v.input==='examine box'){
    if(screw||x>=panel[0]&&x<=panel[2]&&y>=panel[1]&&y<=panel[3])return 'panel';
    if(x>=277&&x<=317&&y>=165&&y<=207)return 'open';
  }
  if(v.input==='examine panel'){
    if(screw)return 'screws';
    if(x>=282&&x<=313&&y>=174&&y<=201)return 'pry';
  }
  if(v.input==='examine sphere'){
    if(x>=229&&x<=268&&y>=151&&y<=205)return 'cables';
    if(Math.hypot(x-218,y-174)<=26)return 'bolts';
  }
}

// A short brace against the edge, then withdrawal. The seam and screw
// heads never lift: the fingers fail to get behind the plate.
function fingertips(c,age){
  if(age>=1.4)return;
  const reach=smooth(age/.42)-smooth((age-.97)/.43);
  const tug=Math.sin(Math.PI*clamp((age-.42)/.55));
  c.save();
  c.translate(304+9*(1-reach),199+21*(1-reach)+tug*1.3);
  c.rotate(-.26+.14*tug);
  const skin=gradient(c,-7,-3,6,14,'#f2c28c','#bf7c56','#724229','#573020');
  c.shadowColor='#110d0cc9';c.shadowBlur=5;c.shadowOffsetX=2;c.shadowOffsetY=2;
  c.beginPath();c.moveTo(-5,3);c.lineTo(5,2);c.bezierCurveTo(9,5,9,12,13,18);
  c.lineTo(2,20);c.bezierCurveTo(1,15,-4,11,-5,3);c.fillStyle=skin;c.fill();
  for(let i=0;i<3;i++){
    c.save();c.translate(-4.2+i*3.05,1+i*.77+tug*.2*i);c.rotate(.08-i*.09);
    c.fillStyle=gradient(c,-1,0,1.8,0,'#ffcc95','#c78354','#945034','#623322');
    c.beginPath();c.moveTo(-.7,7);c.bezierCurveTo(-1.1,4,-2,2,-1.8,-.15);
    c.bezierCurveTo(-1.8,-2.1,1.16,-2.3,1.22,-.5);c.lineTo(2.1,6);
    c.closePath();c.fill();
    c.shadowColor='transparent';
    oval(c,-.4,-.15,.98,1.11,'#deb081');
    streak(c,-1.3,2.2,.85,2.07,'#844329',.23);
    c.restore();
  }
  c.shadowColor='transparent';
  polygon(c,[[0,13],[10,9],[13,15],[4,19]],'#beb39a');
  polygon(c,[[1,14],[11,10],[24,25],[6,28]],gradient(c,2,14,14,24,'#8b836e','#615b4a','#34332d'));
  c.restore();
}
export function drawFixtureView(c,v,s,age,plate,west=towerWatch(s)?.lit??false){
  if(!v)return;
  const {x,y,cx,cy,scale,width:w,height:h}=v;
  c.save();c.translate(x,y);
  c.shadowColor='#0c0907c4';c.shadowBlur=13;c.shadowOffsetY=5;
  c.fillStyle='#211f19';c.fillRect(-w/2-2,-h/2-2,w+4,h+4);
  c.shadowColor='transparent';
  c.strokeStyle='#c8af79';c.lineWidth=.7;c.strokeRect(-w/2-1,-h/2-1,w+2,h+2);
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();
  c.save();c.scale(scale,scale);c.translate(-cx,-cy);
  if(plate?.naturalWidth)c.drawImage(plate,0,0,480,288);
  fixtureShadow(c);
  paint(c,west,bulbOn(s));
  if(v.input==='turn screws'||v.input.startsWith('open '))fingertips(c,age);
  c.restore();
  const shade=c.createRadialGradient(0,0,h*.27,0,0,w*.52);
  shade.addColorStop(0,'#211f1a00');shade.addColorStop(1,'#17120e99');
  c.fillStyle=shade;c.fillRect(-w/2,-h/2,w,h);
  c.restore();
}
