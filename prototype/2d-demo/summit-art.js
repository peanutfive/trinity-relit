import {summitView} from './summit-view.js';

const tau=Math.PI*2;
function gradient(c,x,y,a,b,...colors){
  const g=c.createLinearGradient(x,y,a,b);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
function polygon(c,fill,...points){
  c.fillStyle=fill;c.beginPath();
  for(const p of points)c.lineTo(...p);
  c.closePath();c.fill();
}
function glow(c,x,y,r,colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}

// The distant hills use one fixed distribution of trees. Time moves only
// the light and the cast shadow, never the shapes used to orient the player.
function landscape(atlas,v){
  let seed=1377;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const layer=document.createElement('canvas');
  layer.width=900;layer.height=300;
  const c=layer.getContext('2d');
  c.scale(3,3);c.translate(-60,0);
  const [sx,sy]=v.sun;
  c.fillStyle=gradient(c,0,0,0,45,'#608197','#a7b9b5','#ffde99','#f4b377');
  c.fillRect(60,0,300,100);
  for(let i=0;i<86;i++){
    const x=72+rnd()*244,y=6+rnd()*23;
    for(let j=0;j<8;j++){
      c.fillStyle=rnd()<.4?'#fffaef2e':'#e5d0b422';
      c.fillRect(x+rnd()*14,y+rnd()*1.7,1+rnd()*6,.3+rnd()*.45);
    }
  }
  glow(c,sx,sy,53,['#ffffe6','#ffe99cbd','#ffbf563a','#fff6c600']);
  const canopy=[
    ['#98988a','#a69f84','#ffe1a7'],['#75857b','#899681','#efd395'],
    ['#486365','#617663','#d8bf75'],['#2c4c49','#49604b','#b09d54'],
    ['#183438','#344b32','#91894a'],['#112a2a','#2d4326','#af9445'],
  ];
  canopy.forEach(([dark,mid,gold],i)=>{
    const r=.86+.32*i;
    if(i===2){
      // A sheer edge breaks the skyline above the lower wooded slopes.
      polygon(c,gradient(c,0,13,0,52,'#242d36','#3c4849','#788075'),
        [211,53],[253,12],[257,13],[273,54]);
      polygon(c,sx>253?'#cfb587':'#1d2a34',[253,12],[257,13],[273,54],[263,52]);
      for(let j=0;j<210;j++){
        const y=rnd()*34,x=253-y*.98+rnd()*y*1.19;
        c.fillStyle=rnd()<.5?'#0d1c2f42':'#f1dfcb25';
        c.fillRect(x,13+y,.24+rnd()*.33,rnd()*3);
      }
      polygon(c,'#ffe6aa',[253,12],[217,47],[252.9,12.8],[257,13]);
    }
    for(let x=60;x<361;x+=r*.64){
      const y=34+i*8+3.5*Math.sin(x*.042+i*2.2)+1.6*Math.cos(x*.091-i)+rnd()*2.4;
      c.fillStyle=dark;c.fillRect(x-r,y,2*r,100-y);
      c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      for(let k=0;k<15;k++){
        const h=rnd()*2,px=x+(rnd()-.5)*r*1.8;
        c.fillStyle=k<6?mid:rnd()<.21?gold:dark;
        c.fillRect(px,y+r*(h-.85),.22+rnd()*.7,.22+rnd()*.8);
      }
    }
    if(i<4){
      c.fillStyle=gradient(c,0,30+i*8,0,46+i*8,'#ffdc9300','#ffe1a059');
      c.fillRect(60,30+i*8,300,18);
    }
  });
  // Lift the grain of the painted tree crowns into the nearer ridges.
  c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.36;
  const w=atlas.naturalWidth,h=atlas.naturalHeight;
  for(let i=0;i<10;i++)
    c.drawImage(atlas,.025*w,.25*h,w*.17,h*.075,58+i*30,47+Math.sin(i)*4,31,42);
  c.restore();
  const [x,y]=v.shadow;
  polygon(c,gradient(c,241,45,x,y,'#0b213448','#0a1938bd'),
    [226,47],[265,47],[x,y+3]);
  for(let i=0;i<2400;i++){
    const a=100+rnd()*211,b=33+rnd()*36;
    c.fillStyle=rnd()<.72?'#282e372e':'#ffc26e4f';
    c.fillRect(a,b,.24+rnd()*.44,.47);
  }
  glow(c,sx,sy,16,['#fffce5','#fff9c9d9','#ffe19369','#ffca5600']);
  c.fillStyle='#fffde2';c.beginPath();c.arc(sx,sy,4.4,0,tau);c.fill();
  // The existing canopy frames the gap. Leave the trail to the bog clear.
  c.globalCompositeOperation='destination-in';
  c.fillStyle=gradient(c,0,65,0,85,'#fff','#ffffffcf','#fff0');
  c.fillRect(60,0,300,100);
  // A continuous feather lets the painted boughs show through.
  const opening=c.createLinearGradient(82,0,333,0);
  for(const [at,color] of [[0,'#fff0'],[.09,'#ffffff70'],[.21,'#fff'],[.87,'#fff'],[.95,'#ffffff85'],[1,'#fff0']])
    opening.addColorStop(at,color);
  c.fillStyle=opening;c.fillRect(60,0,300,100);
  c.globalCompositeOperation='destination-out';
  c.fillStyle='#0009';
  for(const edge of [-1,1]){
    for(let j=0;j<68;j++){
      const y=rnd()*74,x=(edge<0?98:323)+edge*(Math.sin(y*.16)*4+rnd()*12-6);
      c.beginPath();c.ellipse(x,y,1+rnd()*2,3+rnd()*6,edge*(.54+rnd()*.34),0,tau);c.fill();
    }
  }
  return {atlas,light:v.light,layer};
}

let last;
export function drawSummitSky(c,atlas,s,cap){
  const v=summitView(s);
  if(last?.atlas!==atlas||last.light!==v.light)last=landscape(atlas,v);
  c.drawImage(last.layer,60,0,300,100);
  if(cap){
    for(const [x,y,r] of [[184,63,3],[162,67,4],[159,74,6],[142,74,5],[115,80,6],[123,83,8],[135,91,13],[111,87,10],[147,85,8],[129,93,6]]){
      glow(c,x,y-1,r*.78,['#142112d8','#1e35157a','#0a241100']);
      // The lower stems disappear in the canopy.
      c.drawImage(cap,0,0,cap.naturalWidth,cap.naturalHeight*.75,x-r/2,y-r*.8,r,r*.75);
      for(let i=0;i<16;i++){
        const u=x+Math.sin(i*7.1)*r*.46,w=y-r*(.06+.11*Math.cos(i*13.7));
        c.fillStyle=['#19302b','#637137','#384929','#202f22'][i%4];
        c.beginPath();c.ellipse(u,w,.072*r,.131*r,i*1.53,0,tau);c.fill();
      }
    }
  }
  if(v.tip){
    const [x,y]=v.tip;
    const g=gradient(c,x,y,268,288,'#10182dcf','#2426378a','#25304814');
    polygon(c,g,[x,y],[204,289],[327,289]);
  }
}
