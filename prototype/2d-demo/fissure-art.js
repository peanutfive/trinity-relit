import {litFissure,drawFissureLight} from './skink-capture-art.js';
import {drawLizard,skinkArt} from './underground-skink-art.js';

const clamp=x=>Math.max(0,Math.min(1,x));
function light(c,x,y,r,color){
  const glow=c.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,color);glow.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r);
}

// Place the split on the actual foreground lip. The footprint and the
// animal's last stride share this single anchor.
export function drawFissure(c,lit,t,beam){
  c.save();c.translate(litFissure.x,litFissure.y);
  if(beam)light(c,0,-8,24,'#ffe6a785');
  c.beginPath();
  c.moveTo(-11,-14);c.lineTo(-5,-11);c.lineTo(-4,-8);
  c.lineTo(-1,-9);c.lineTo(-1,-5);c.lineTo(-4,-1);c.lineTo(-1,8);
  c.lineTo(2,2);c.lineTo(1,-1);c.lineTo(4,-5);c.lineTo(1,-10);
  c.lineTo(-3,-9);c.lineTo(-5,-12);c.closePath();
  c.strokeStyle=lit?'#d9edb780':beam?'#ffedbdcc':'#cca66f9a';c.lineWidth=.9;c.stroke();
  c.fillStyle='#100f0e';c.fill();
  c.beginPath();c.moveTo(2,-4);c.lineTo(7,-10);c.lineTo(11,-9);c.lineTo(15,-12);
  c.strokeStyle='#1c1915';c.lineWidth=.86;c.stroke();
  if(lit)light(c,-.5,-5,19,'#c5ffa4a8');
  c.restore();
  if(lit)drawFissureLight(c,t);
}

// This is spill on the stone at the bend. It never acts as a local light
// source and cannot reveal anything in the unlit west room.
export function drawBendLight(c,t){
  c.save();c.translate(457,133);c.scale(1,.38);
  light(c,3,0,38,'#ffce7975');
  c.scale(1,2.6);
  c.beginPath();c.moveTo(-13,3);c.lineTo(-8,-27);c.lineTo(0,-35);
  c.lineTo(9,-28);c.lineTo(15,0);c.closePath();c.clip();
  light(c,4,-10,34,'#ffca6575');
  for(let i=0;i<8;i++){
    c.fillStyle='#fff3bdaf';
    c.fillRect(7*Math.cos(i*8+t*.7),-((i*7+t*5)%25),.6,.65);
  }
  c.restore();
}

function escapeDetail(c,mode,age,bg,animal,still){
  const recoil=mode==='recoil';
  const t=still?1.62:age;
  // A stationary shot into the eastern arch. The light in the next
  // chamber is what makes the animal reverse, not an invisible wall.
  c.drawImage(bg,bg.naturalWidth*.848,bg.naturalHeight*.366,bg.naturalWidth*.15,bg.naturalHeight*.153,0,0,168,84);
  c.fillStyle='#07151c69';c.fillRect(0,0,168,84);
  if(recoil)light(c,114,53,73,'#ffd689d8');
  if(!animal||t>2.7)return;
  const returning=recoil&&t>=1.6;
  const progress=clamp((t-.88)/.72);
  const x=returning?112-clamp((t-1.72)/.8)*150:-38+progress*150;
  const y=75-(x+38)*.076;
  c.fillStyle='#140e0b8f';c.beginPath();c.ellipse(x,y+6,22,2,.02,0,Math.PI*2);c.fill();
  drawLizard(c,animal,{x,y,right:!returning,tilt:.05,visible:recoil?1:1-clamp((t-1.44)/.28),
    stride:still?0:Math.sin(t*34)},56);
}

export function drawFissureDetail(c,mode,age,resolve,still){
  const bg=resolve('./assets/ug-entry-v2.webp');
  if(!bg)return;
  c.save();c.translate(156,16);
  c.fillStyle='#19251e';c.fillRect(-3,-3,174,90);
  c.strokeStyle='#cdb27c';c.lineWidth=.8;c.strokeRect(-1.4,-1.4,170.8,86.8);
  c.beginPath();c.rect(0,0,168,84);c.clip();
  if(mode==='escape'||mode==='recoil'){
    escapeDetail(c,mode,age,bg,resolve(skinkArt),still);
    c.restore();return;
  }
  c.drawImage(bg,0,bg.naturalHeight*.45,bg.naturalWidth*.34,bg.naturalHeight*.38,0,0,168,100);
  c.fillStyle='#1519135c';c.fillRect(0,0,168,84);
  const inserting=mode==='fall'||mode==='wedge';
  const t=still?2:age;
  const drop=mode==='fall'?clamp(t/.56):clamp((t-.62)/.6);
  const depth=mode==='lit'?1:inserting?drop*drop:0;
  const rock=c.createLinearGradient(0,10,0,77);
  rock.addColorStop(0,'#0d0c09');rock.addColorStop(1,'#020507');
  c.beginPath();c.moveTo(-3,16);c.lineTo(26,26);c.lineTo(41,24);c.lineTo(62,36);
  c.lineTo(79,27);c.lineTo(101,29);c.lineTo(134,9);c.lineTo(171,6);
  c.lineTo(170,25);c.lineTo(144,30);c.lineTo(119,56);c.lineTo(113,83);
  c.lineTo(89,94);c.lineTo(78,69);c.lineTo(70,55);c.lineTo(49,56);
  c.lineTo(35,41);c.lineTo(18,40);c.closePath();
  c.strokeStyle='#9f815561';c.lineWidth=1.3;c.stroke();c.fillStyle=rock;c.fill();
  c.save();c.clip();
  // Offset a second face of the same rock behind the lip. Catch a
  // narrow shelf in the light so the wood and feet have contact shadows.
  c.globalAlpha=.46;
  c.drawImage(bg,bg.naturalWidth*.29,bg.naturalHeight*.63,bg.naturalWidth*.39,bg.naturalHeight*.34,0,0,168,88);
  c.globalAlpha=1;
  const shade=c.createRadialGradient(86,32,0,86,32,68);
  shade.addColorStop(0,'#070806ed');shade.addColorStop(1,'#100f0b38');
  c.fillStyle=shade;c.fillRect(0,0,168,84);c.restore();
  if(inserting||mode==='lit'){
    const wood=resolve('./assets/wabe-props.png');
    const twist=inserting&&t<.62?Math.sin(t*24)*.18:0;
    const x=86+13*depth,y=24+44*depth;
    light(c,x,y,46+depth*25,'#c4fe9ccd');
    if(depth>.55){
      c.save();
      c.beginPath();c.moveTo(87,86);c.lineTo(91,73);c.lineTo(86,64);
      c.lineTo(95,60);c.lineTo(91,53);c.lineTo(110,51);c.lineTo(121,53);
      c.lineTo(130,42);c.lineTo(146,38);c.lineTo(155,87);c.closePath();c.clip();
      c.drawImage(bg,bg.naturalWidth*.37,bg.naturalHeight*.52,bg.naturalWidth*.18,bg.naturalHeight*.25,84,36,74,55);
      c.restore();
      light(c,100,66,27,'#b4e498ab');
      c.fillStyle='#121607bf';
      for(const [sx,sy,w] of [[105,51,17],[100,73,12]]){
        c.beginPath();c.ellipse(sx,sy,w,2,0,0,Math.PI*2);c.fill();
      }
    }
    if(wood){
      c.save();c.translate(x,y);c.rotate(.79+twist-depth*1.1);c.scale(1-depth*.56,1-depth*.56);
      c.drawImage(wood,35,588,725,411,-32,-15,64,32);c.restore();
    }
    if(depth>.55){
      const animal=mode!=='lit'&&resolve(skinkArt);
      if(animal)drawLizard(c,animal,{x:102,y:45,visible:clamp((depth-.55)*3),right:true,
        tilt:.13,stride:still?0:Math.sin(13*t)},52);
    }
  }else{
    // At the failed reach, a sleeve shadows the near edge. Nothing
    // inside the blind bend is visible until the wood falls in.
    const reach=mode==='reach'?Math.sin(clamp(t/1.25)*Math.PI):0;
    light(c,35,18,67,'#ffd79848');
    if(reach>0)light(c,38+40*reach,8+23*reach,40,'#060501ea');
  }
  c.restore();
}
