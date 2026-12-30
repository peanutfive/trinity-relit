import {CEMETERY_ITEM_ART} from './cemetery-assets.js';
import {JAPAN_PROPS} from './japan-art-layout.js';

const clamp=n=>Math.max(0,Math.min(1,n));
const lerp=(a,b,u)=>a+(b-a)*u;
const art={
  spade:{path:'./assets/japan-props-v1.png',rect:JAPAN_PROPS.spade.source,width:16,height:20,angle:.84},
  bandage:{path:CEMETERY_ITEM_ART,width:16,height:14,angle:0},
  splinter:{path:'./assets/wabe-props.png',rect:[35,588,725,411],width:19,height:10,angle:-.16},
};

// Aim on the near side of the visible threshold, even when approaching
// from the narrow path to its right. Finish on the exact saved ground spot.
export function parcelFrame(aim,cast,player,now){
  const id=(aim||cast).id,p=aim?player:cast.player;
  const t=aim?0:now-cast.at;
  const heavy=id==='spade',soft=id==='bandage';
  const windup=heavy?.29:.19,hit=windup+(heavy?.31:.37);
  const fall=soft?.57:.43;
  if(t<0||t>=hit+(cast?.sill?fall:.2))return;
  const inside=(aim||cast).inside;
  const gate=inside?{x:cast?.sill?426:431,y:130,floor:170}:{x:363,y:136,floor:151};
  const side=p.x>gate.x?-1:1;
  const lift=clamp(t/windup),reach=lift*(2-lift),relax=1-clamp((t-windup)/.28);
  const pose=relax?{face:side<0?'left':'right',action:'inspect',actionProgress:(.4+.29*reach)*relax,
    offsetX:side*2*reach*relax,moving:false,blend:0}:null;
  const u=clamp((t-windup)/(hit-windup));
  const spin=side*(heavy?1.4:soft?1.8:2.5);
  if(t<hit)return {id,pose,x:lerp(p.x+side*(10+4*reach),gate.x,u),
    y:lerp(p.y-32-6*reach,gate.y,u)-(heavy?31:43)*u*(1-u),
    angle:side*(-.34-.16*reach)+spin*u,shadow:u?lerp(p.y,gate.floor,u):null};
  if(!cast.sill){
    const v=(t-hit)/.2;
    return {id,inside,x:gate.x+side*4*v,y:gate.y-3*v,through:true,scale:1-.6*v,
      opacity:1-v*v,angle:spin-.5*side};
  }
  const v=clamp((t-hit)/fall),s=v*(2-v);
  const impact=soft?1:.76;
  const bounce=Math.sin(Math.PI*clamp((v-impact)/.24))*(heavy?1.7:3);
  return {id,x:lerp(gate.x,cast.sill.x,s),y:lerp(gate.y,cast.sill.y-4,clamp(v/impact)**2)-bounce,
    angle:lerp(spin-.5*side,art[id].angle,s),shadow:lerp(gate.floor,cast.sill.y,s)};
}

export function drawParcel(c,{id,x,y,shadow,angle,scale=1,through,inside,opacity,trace},image){
  const sprite=art[id],sheet=image(sprite.path);
  if(!sheet?.naturalWidth)return;
  const width=sheet.naturalWidth/3;
  const rect=sprite.rect||[width,0,width,sheet.naturalHeight];
  c.save();
  if(shadow){
    c.fillStyle='#29171059';c.beginPath();
    c.ellipse(x,shadow,sprite.width*.58,1.6,0,0,Math.PI*2);c.fill();
  }
  if(through){
    c.beginPath();
    if(inside)c.rect(417,98,25,55);
    else c.rect(354,118,18,34);
    c.clip();c.globalAlpha*=opacity;
  }
  c.translate(x,y);c.scale(scale,scale);c.rotate(angle??sprite.angle);
  if(id==='splinter'){
    if(trace){
      // The moss still sheds light when left on the path. A scaled pool of
      // light survives the close-up, unlike a device-pixel shadow alone.
      c.save();c.scale(1,.58);
      const halo=c.createRadialGradient(0,0,1,0,0,17);
      halo.addColorStop(0,'#e0ff94aa');halo.addColorStop(.55,'#b6ee6966');halo.addColorStop(1,'#99df5200');
      c.fillStyle=halo;c.fillRect(-17,-17,34,34);c.restore();
    }
    c.shadowColor='#b5f48c';c.shadowBlur=6;
  }
  c.drawImage(sheet,...rect,-sprite.width/2,-sprite.height/2,sprite.width,sprite.height);
  c.restore();
}
