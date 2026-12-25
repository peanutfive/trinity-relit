import {drawFacet} from './garden-trail.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
// Aiming into the lake chooses a walkable approach, never a location on
// deep water. Missiles and doors drawn in front retain their own hits.
export const lakeSurface={kind:'polygon',priority:-1,backdrop:true,points:[
  [277,80],[480,80],[480,288],[243,288],[243,269],[201,269],[201,224],[244,224],[244,217],[256,160],[268,105],
]};
export function lakeBank(object,feet){
  if(object.id!=='long_water:water')return object;
  const y=Math.max(123,Math.min(247,feet.y));
  const x=Math.round(202+Math.max(0,215-y)*.21);
  return {...object,x,y,faceAt:[x+45,y],focusPoint:[x+45,y-13]};
}

// Inspection and the timed reveal can describe the same motion on the
// same turn. Keep the first occurrence in each language, including both mode.
export function lakePages(text){
  const seen=new Set();
  return text.split(/\n+/).filter(line=>{
    if(!/^(?:导弹并非完全静止。|The missile isn't completely motionless\.)/.test(line))return true;
    if(seen.has(line))return false;
    seen.add(line);return true;
  }).join('\n\n');
}

const sequences={4:'lake_ravens',5:'lake_swans',6:'lake_log'};

export function lakeSequence(before,after){
  if(!['long_water','wading'].includes(after.room) || after.dead)return null;
  const phase=after.counters?.long_water_phase;
  if(!(phase>(before.counters?.long_water_phase??0)))return null;
  return sequences[phase]??null;
}

// The renderer and hit target both settle at the same position. Nothing drifts
// towards the player between turns, even if a page is left open indefinitely.
export function missileAt(room,phase){
  const shore=room==='long_water';
  const progress=clamp((phase-2)/5);
  return {x:mix(shore?280:335,shore?296:254,progress),
    y:mix(shore?72:67,shore?120:201,progress)};
}
function oval(c,x,y,w,h,color,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
function line(c,colour,width,...points){
  c.beginPath();c.moveTo(...points[0]);
  for(const point of points.slice(1))c.lineTo(...point);
  c.lineWidth=width;c.strokeStyle=colour;c.stroke();
}
function wake(c,x,y,w,time){
  c.save();c.translate(x,y);
  oval(c,0,0,w,1.5,'#1e2f39ab');
  const alpha=c.globalAlpha;
  for(let i=0;i<3;i++){
    const p=(time*.8+i/3)%1;
    c.strokeStyle='#e5e6c9';c.globalAlpha*=.78*(1-p);
    c.lineWidth=.64;c.beginPath();c.ellipse(5*p,.65,w+9*p,1.3+2*p,0,-1.4,1.4);c.stroke();
    c.globalAlpha=alpha;
  }
  c.restore();
}
// A wake stays at the waterline rather than following the actor's foot swing.
export function wadingWake(c,x,y,time,moving){
  c.save();c.translate(x,y-6);
  oval(c,1,1,7,1.6,'#20363e70');
  for(let i=0;i<3;i++){
    const p=(time*(moving?1.65:.57)+i/3)%1;
    c.save();c.globalAlpha*=(moving?.92:.64)*(1-p);
    c.strokeStyle=i%2?'#eddfb1':'#daf3ed';c.lineWidth=i===1?.85:.48;
    c.beginPath();c.ellipse(0,0,4+p*(moving?14:9),.85+p*2.7,0,-.38,Math.PI+.4);c.stroke();c.restore();
  }
  c.restore();
}
function raven(c,elapsed){
  const up=Math.sin(elapsed*12);
  c.fillStyle='#1d2125';c.beginPath();c.moveTo(-5,0);
  c.lineTo(-2,-1);c.quadraticCurveTo(-3,-4,-9,up*6-1);
  c.lineTo(-6,up*5+1);c.lineTo(-2,1);c.lineTo(0,2.7);c.lineTo(1,1);
  c.quadraticCurveTo(6,1+up*3,8,-1+up*6);c.quadraticCurveTo(4,-4+up*4,0,-1);
  c.closePath();c.fill();
  line(c,'#696b68',.44,[0,-1],[3,-2+up*2],[7,-1+up*5]);
}
function lakeWash(c,x,y,w,h,stops){
  const g=c.createLinearGradient?.(x,y,x+w,y+h);
  if(!g?.addColorStop)return stops[1][1];
  for(const [offset,colour] of stops)g.addColorStop(offset,colour);
  return g;
}
function silhouette(c,colour,trace){
  c.beginPath();trace();c.closePath();c.fillStyle=colour;c.fill();
}
function plumage(c,x,y,length,rise,width,colour){
  c.beginPath();c.moveTo(x,y);
  c.bezierCurveTo(x+length*.36,y+width*.83,x+length*.75,y+rise+width*.6,x+length,y+rise);
  c.bezierCurveTo(x+length*.66,y+rise+width,x+length*.20,y+width*1.25,x,y);
  c.fillStyle=colour;c.fill();
}
function waterBird(c,x,y,swan,time){
  c.save();c.translate(x,y);
  const bob=Math.sin(time*4.3)*.29;
  wake(c,0,0,swan?8:5.4,time);
  // Little broken reflections repeat the breast and bill in the moving water.
  const shimmer=Math.sin(time*4)*.48;
  oval(c,-1.3+shimmer,1.2,swan?5.7:3.4,.54,swan?'#bbbcad62':'#593e2b70');
  oval(c,1-shimmer,2.35,swan?3.2:1.8,.34,swan?'#d3cba34e':'#bfaf8859');
  c.translate(0,bob);c.lineCap='round';
  const w=swan?8:5.2;
  const flank=lakeWash(c,0,-5,1,5.4,swan?
    [[0,'#e3ddc5'],[.30,'#dedbc7'],[.56,'#c8c8b6'],[.82,'#8d9b95'],[1,'#5a7474']]:
    [[0,'#a59c7e'],[.30,'#c7bd9d'],[.58,'#aba699'],[.83,'#747c70'],[1,'#46534d']]);
  silhouette(c,flank,()=>{
    c.moveTo(-w*.92,-1.9);c.bezierCurveTo(-w*1.04,-4.9,-w*.56,-5.5,-w*.24,-4.6);
    c.bezierCurveTo(w*.16,-5.45,w*.64,-3.65,w*1.13,-5.15);
    c.bezierCurveTo(w*1.03,-3.45,w*.92,-2.2,w*.72,-1.45);
    c.bezierCurveTo(w*.34,.6,-w*.71,.7,-w*.92,-1.9);
  });
  if(swan){
    const ivory=lakeWash(c,-7,-12,2,10,[[0,'#faf0d3'],[.5,'#e4dfca'],[.72,'#d9d8c1'],[1,'#a3aca0']]);
    // Two edges of an S-shaped neck taper to the head and widen into the breast.
    silhouette(c,ivory,()=>{
      c.moveTo(-3.2,-3.2);c.bezierCurveTo(-5.6,-3.6,-6.5,-5.9,-6.05,-7.7);
      c.bezierCurveTo(-5.6,-9.6,-4.7,-11.7,-6.2,-12.6);
      c.bezierCurveTo(-7.6,-13.6,-9.2,-12.9,-9.7,-11.85);
      c.lineTo(-8.3,-11.2);c.bezierCurveTo(-7.4,-12.1,-6.6,-11.6,-7.0,-10.25);
      c.bezierCurveTo(-8.7,-6.5,-8.3,-2.1,-5.2,-1.15);
    });
    plumage(c,-6.7,-8.9,-.3,4.6,.4,'#9eaba6');
    plumage(c,-7.4,-10.4,-.44,3.7,.33,'#fff1ce');
    oval(c,-8.9,-11.95,1.1,.81,'#e7ddbd',-.31);
    oval(c,-9.46,-11.85,.61,.49,'#393b36',-.37);
    silhouette(c,'#bc7546',()=>{c.moveTo(-9.57,-11.95);c.lineTo(-10.2,-11.5);c.lineTo(-11.3,-10.6);c.lineTo(-10.05,-10.8);c.lineTo(-9.3,-11.35);});
    oval(c,-9.04,-12.12,.22,.2,'#242e29');oval(c,-9.07,-12.2,.08,.08,'#fce0a1');
    const wing=lakeWash(c,0,-7,1,5,[[0,'#eee9d4'],[.36,'#d7d7c3'],[.78,'#aebbb2'],[1,'#84958f']]);
    silhouette(c,wing,()=>{
      c.moveTo(-4.8,-3.2);c.bezierCurveTo(-3.1,-5.5,-1.7,-5.8,-.5,-5.5);
      c.bezierCurveTo(.1,-6.4,2.5,-6.1,3,-5.8);
      c.lineTo(5.1,-6.2);c.lineTo(4.55,-5.5);c.lineTo(7.55,-5.9);c.lineTo(6.5,-4.65);
      c.lineTo(8,-4.75);c.bezierCurveTo(5.65,-2.4,.5,-1.1,-3.6,-2.0);
    });
    for(let i=0;i<7;i++){
      const xx=-3.7+i*1.06,yy=-4.15-.62*Math.sin(i*.49);
      plumage(c,xx,yy,2.5+i*.18,-.49-i*.075,.52,i%2?'#e6e2ce':'#f3ecd5');
      plumage(c,xx+.1,yy+.84,2.4,-.56,.28,'#acb6ac');
    }
    // Short coverts overlap the long, folded flight feathers. Offset each
    // scallop so that they catch sunlight in groups, not in parallel stripes.
    for(let j=0;j<13;j++){
      const row=j<6?0:1,k=j%6,xx=-4.1+k*1.15+row*.44;
      const yy=-4.45+row*.72-.38*Math.sin(k*.73);
      c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+.34,yy+.71,xx+1.48,yy+.10);
      c.lineWidth=.24;c.strokeStyle=row?'#899b978c':'#88968b9e';c.stroke();
      line(c,'#faf0d8ba',.21,[xx+.17,yy-.06],[xx+.64,yy+.15],[xx+1.16,yy-.01]);
    }
    for(let j=0;j<4;j++){
      const xx=-.1+j*1.16,yy=-3.5+j*.16;
      line(c,'#86958cd9',.30,[xx,yy],[xx+1.74,yy-.29],[xx+3.31,yy-.96]);
      line(c,'#f4e8cecc',.24,[xx+.3,yy-.24],[xx+1.78,yy-.53],[xx+2.84,yy-.93]);
    }
    for(let j=0;j<11;j++){
      const xx=-6.8+(j*1.31)%5,yy=-2.28+(j*.67)%1.47;
      line(c,j%3?'#adbaab9c':'#e8e1c1ba',.21,[xx,yy],[xx+.67,yy+.17],[xx+1.18,yy+.09]);
    }
    plumage(c,-4.6,-2.6,6.1,.65,.36,'#dedac0');
  }else{
    // Chestnut breast, curved light collar and the folded wing's narrow speculum.
    silhouette(c,lakeWash(c,-4,-5,2,4,[[0,'#ad7853'],[.5,'#83543e'],[1,'#534036']]),()=>{
      c.moveTo(-4.8,-2.05);c.bezierCurveTo(-6.1,-3.12,-5.65,-5.1,-3.8,-5.18);
      c.bezierCurveTo(-1.5,-4.9,-1.36,-2.46,-1.2,-.35);c.quadraticCurveTo(-3.6,-.5,-4.8,-2.05);
    });
    oval(c,-4.0,-5.3,1.27,1.14,'#d8d5b5',-.35);
    oval(c,-4.16,-6.02,1.68,1.52,lakeWash(c,-5,-7,2.2,2.4,[[0,'#8baf8a'],[.36,'#4a776b'],[.58,'#305c50'],[1,'#263d3a']]),-.32);
    oval(c,-4.93,-6.38,.3,.26,'#212e29');oval(c,-5.0,-6.46,.09,.08,'#e6d9b5');
    silhouette(c,'#c6a25a',()=>{c.moveTo(-5.37,-6.08);c.lineTo(-6.1,-5.75);c.lineTo(-7.65,-5.72);c.lineTo(-7.25,-5.25);c.lineTo(-5.3,-5.5);});
    const folded=lakeWash(c,0,-4.85,2,2.9,[[0,'#9f9277'],[.48,'#716e60'],[1,'#454d49']]);
    oval(c,.95,-3.48,3.7,1.28,folded,-.14);
    for(let i=0;i<5;i++)plumage(c,-1.9+i*.79,-3.73,2,-.42-.07*i,.33,i%2?'#baac8b':'#8f8b76');
    plumage(c,.1,-2.8,3.9,-.63,.48,'#40566b');plumage(c,1.4,-2.35,2.7,-.6,.24,'#d2c3a4');
    for(let j=0;j<17;j++){
      const xx=-1.88+(j*1.47)%5.04,yy=-4.05+(j*.79)%1.54;
      line(c,j%2?'#c2b394be':'#4c514ac4',.23,[xx,yy],[xx+.54,yy+.06],[xx+1.04,yy-.17]);
    }
    for(let j=0;j<5;j++){
      const xx=-4.3+(j*.83)%2,yy=-3.12+(j*.37)%.99;
      line(c,'#cca17a9f',.23,[xx,yy],[xx+.46,yy+.14]);
    }
    line(c,'#648079',.29,[-5.01,-6.58],[-4.34,-6.95],[-3.71,-6.85]);
    line(c,'#4a4d43',.43,[4.1,-3.7],[5.15,-4.4],[5.55,-5.26]);
  }
  line(c,swan?'#98a398aa':'#59635cba',.37,[-w*.52,.0],[-w*.13,.28],[w*.48,-.1]);
  c.restore();
}

function castaway(c,x,y,t,i){
  c.save();c.translate(x,y);c.lineCap='round';
  if(i===2)c.scale(-1,1);
  const crouch=[.2,.95,0,.65][i%4], twitch=Math.sin(t*3.8+i)*.42;
  const fur=['#9a5f3c','#796650','#aa7648','#79614b'][i%4];
  const tail=lakeWash(c,2,-8,3,8,[[0,'#c1966c'],[.25,fur],[.54,'#8d6950'],[.83,'#675443'],[1,'#4e4339']]);
  silhouette(c,tail,()=>{
    c.moveTo(.8,-.8);c.bezierCurveTo(3.1,-1.7,4.15,-3.5,3.55,-4.7);
    c.bezierCurveTo(1.3,-6.4,2.05,-8.7+twitch,4.05,-8.2+twitch);
    c.bezierCurveTo(5.7,-8.4+twitch,6.5,-6.65,6.1,-5.7);
    c.lineTo(6.55,-6.05);c.bezierCurveTo(6.95,-3.5,4.05,-.05,1.3,-.3);
  });
  for(let j=0;j<6;j++){
    const k=j*.28;
    plumage(c,3.1+k,-7.1-k*.50+twitch,1.75-k*.12,.8+k*.6,.24,j%2?'#ccab868c':'#795539');
    plumage(c,5.7-k,-5.7+k*.2,-1.3,-.3+2.2*k,.26,'#ba967283');
  }
  for(let j=0;j<15;j++){
    const xx=3.18+(j*.83)%2.78,yy=-7.27+(j*.55)%3.54;
    c.beginPath();c.moveTo(xx-.29,yy-.47+twitch*.3);
    c.quadraticCurveTo(xx+.64,yy+.09,xx+.22,yy+1.03);
    c.strokeStyle=j%4===0?'#4c473ad1':j%3?'#c2a283d9':'#e0b790bd';
    c.lineWidth=j%4===1?.28:.19;c.stroke();
  }
  const coat=lakeWash(c,-2,-5.3,2.7,4.9,[[0,'#bb926c'],[.34,fur],[.80,'#765641'],[1,'#564639']]);
  oval(c,.2,-2.42+crouch*.32,1.95,2.67-crouch*.25,coat,-.36);
  oval(c,.74,-1.57,1.63,1.40,fur,-.3);
  plumage(c,-1.45,-3.8+crouch*.3,.16,2.72,.68,'#d2b28d');
  for(let j=0;j<12;j++){
    const xx=-.87+(j*.83)%2.56,yy=-4.26+(j*.64)%3.12+crouch*.28;
    line(c,j%3?'#ceb08a99':'#533e2fc7',.22,[xx,yy],[xx+.36,yy+.39],[xx+.45,yy+.8]);
  }
  c.save();c.translate(0,crouch+twitch*.21);
  oval(c,-1.73,-4.92,1.58,1.38,coat,.28);
  oval(c,-2.73,-4.52,1.11,.69,'#b29270',.14);
  oval(c,-1.30,-6.17,.60,1.09,fur,.19);oval(c,-1.35,-6.33,.30,.62,'#6e5140',.18);
  oval(c,-2.33,-5.19,.41,.39,'#312b27');oval(c,-2.45,-5.33,.12,.10,'#dfcfb3');
  plumage(c,-2.88,-5.51,1.02,-.18,.22,'#ddbd94');
  line(c,'#e0c29b',.24,[-2.9,-4.22],[-2.35,-4.18],[-1.85,-4.5]);
  oval(c,-3.64,-4.58,.28,.21,'#41362c');
  line(c,'#d9c19d',.18,[-2.72,-4.55],[-4.05,-4.72]);c.restore();
  line(c,'#986f4d',.64,[-1.15,-3.18],[-1.75,-2.13],[-2.52,-2.42]);
  line(c,'#5a4636',.53,[.64,-.64],[-.43,-.13],[-1.51,-.16]);
  c.restore();
}
function raft(c,x,y,t,prop){
  c.save();c.translate(x,y);
  wake(c,0,1,23,t);
  oval(c,1.1,1.5,19,1.35,'#533d305c');oval(c,-8,2.36,8.1,.45,'#9c815c52');
  c.translate(0,Math.sin(t*4)*.5);c.lineCap='round';
  const bark=lakeWash(c,0,-5.1,.6,5.9,[[0,'#ac9372'],[.16,'#a48b6c'],[.32,'#806f56'],[.60,'#77634c'],[.78,'#5b5144'],[1,'#454942']]);
  silhouette(c,bark,()=>{
    c.moveTo(-21.6,-4.25);c.lineTo(-17.3,-4.85);c.lineTo(-13.2,-4.60);c.lineTo(-10.5,-5.18);
    c.lineTo(-5.4,-4.85);c.lineTo(-2.7,-5.32);c.lineTo(.1,-4.75);c.lineTo(6.3,-4.86);
    c.lineTo(9,-4.30);c.lineTo(12.7,-4.51);c.lineTo(19.8,-3.83);c.lineTo(21.7,-4.16);
    c.lineTo(20.95,-2.9);c.lineTo(22.2,-2.4);c.lineTo(20.71,-1.43);c.lineTo(21.65,-.95);
    c.quadraticCurveTo(19.9,.28,17.5,.22);c.bezierCurveTo(7.4,-.3,-7.8,1.3,-21.4,.73);
  });
  for(let j=0;j<26;j++){
    const xx=-19+(j*7.19)%36,yy=-4.06+(j*1.81)%3.66,len=1.2+(j*2.71)%5.9;
    line(c,j%3?'#504c4099':'#c0a17b9c',j%3?.33:.48,[xx,yy],[xx+len*.32,yy-.23],[xx+len*.66,yy+.18],[Math.min(20,xx+len),yy-.03]);
  }
  // Broken branch and knot interrupt the long grain; the left wet end takes
  // the low daylight while the bark beneath it reflects the lake's blue-green.
  line(c,'#685946',1.03,[5,-4.15],[5.68,-5.57],[6.95,-6.08]);line(c,'#b29977',.43,[5.5,-5.15],[6.88,-6.06]);
  oval(c,-11,-2.23,1.55,.62,'#70604a',-.1);oval(c,-11,-2.3,.94,.32,'#4d4639',-.1);
  oval(c,-21.1,-1.80,1.83,2.65,'#655b49',-.16);oval(c,-21.28,-1.94,1.46,2.34,'#ad9572',-.16);
  oval(c,-21.29,-1.82,1.01,1.67,'#8b765b',-.15);oval(c,-21.46,-1.88,.65,1.16,'#c0a581',-.12);
  line(c,'#6e5d4c',.27,[-22.1,-2.79],[-21.59,-2.1],[-21.47,-1.58]);
  line(c,'#a2b2a383',.43,[-20,.39],[-16,.64],[-12,.44]);line(c,'#bdc4ac7d',.43,[7,.3],[12,.04],[16,.18]);
  for(let i=0;i<4;i++)castaway(c,-5+i*7,-4,t,i);
  c.save();c.translate(-10,-4);c.scale(-.77,.77);
  prop('roadrunner',0,0,{ruby:true,step:0});
  drawFacet(c,13,-9,.6+.4*Math.cos(t*8));c.restore();
  waterBird(c,26,-3,false,t);waterBird(c,23,2,false,t+.8);
  c.restore();
}

export function drawLakePassage(c,event,prop){
  const {type,anchors:{door},elapsed,duration}=event,t=elapsed/duration;
  c.save();
  // Each animal passes behind the near jamb rather than sitting atop the door.
  c.beginPath();c.rect(door.x-1,0,510,288);c.clip();
  c.globalAlpha*=smooth(t/.09);
  if(type==='lake_ravens'){
    for(let i=0;i<8;i++){
      const p=clamp((t-i*.032)/.74);
      if(!p||p===1)continue;
      const theta=p*6.3+i*.08;
      const x=door.x+mix(78+70*Math.cos(theta),-10,smooth((p-.67)/.33));
      const y=door.y-24-(1-p)*(69+27*Math.sin(theta)+i*2.8);
      c.save();c.translate(x,y);c.rotate(.33*Math.sin(theta));raven(c,elapsed+i*.36);c.restore();
    }
  }else if(type==='lake_swans'){
    for(let i=0;i<6;i++){
      const p=clamp((t-i*.052)/.73);
      if(!p||p===1)continue;
      const x=door.x+mix(157,-25,p),y=door.y-4+((i%2)*2-1)*(1-p)*17;
      waterBird(c,x,y,i===0||i===3,elapsed+.69*i);
    }
  }else{
    const p=clamp((t-.03)/.94);
    raft(c,door.x+mix(133,-38,p),door.y-5+Math.sin(p*Math.PI)*5,elapsed,prop);
  }
  c.restore();
  const flash=smooth((t-.6)/.22)*(1-smooth((t-.84)/.16));
  oval(c,door.x,door.y-16,4,15,'rgba(255,251,209,'+(.52*flash)+')');
}

export function drawThresholdBird(c,door,t,prop){
  const p=smooth((t-.065)/.43);
  if(p>=1)return;
  c.save();c.beginPath();c.rect(0,0,door.x+2,288);c.clip();
  c.globalAlpha*=.05+.95*smooth(t/.14);
  const x=door.x-112+p*136,y=door.y-12-18*Math.sin(Math.PI*p);
  c.translate(x,y);c.rotate(.09*Math.sin(39*t));
  prop('roadrunner',0,0,{flying:true,ruby:true});
  drawFacet(c,16.8,-13.5,.6+.4*Math.sin(t*37));c.restore();
}
