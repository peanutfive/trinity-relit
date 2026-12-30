// The roots sit on the moss above the eastern path. Approach the plant
// from the gravel; neither the off-road roots nor the moving bee block it.
export const trapRoot={x:284,y:133};
// Atlas pixels share the same grounded rosette across all nine poses.
export const flytrapAtlas='./assets/north-bog-flytrap-v1.webp';
const width=222,height=247,scale=.142;
const base={x:110,y:213};
export const trapLanding={x:trapRoot.x-2.55,y:trapRoot.y-16.2};
export function flytrapTarget(flipped=false){
  return {id:'north_bog:flytrap',kind:'bog_flytrap',label:'捕蝇草',baked:true,
    x:flipped?196:284,y:153,radius:19,pointerShape:{kind:'ellipse',x:flipped?198:282,y:116,rx:13,ry:15,priority:2},
    actions:[{label:'观察',command:'examine flytrap'}]};
}
const ease=t=>{const p=Math.max(0,Math.min(t,1));return p*p*(3-2*p);};
export function trapMotion(before,after){
  if(!after.here)return null;
  if(!before.beeCaught && after.beeCaught)return 'capture';
  if(!before.here)return null;
  if(before.open && !after.open)return 'snap';
  if(!before.open && after.open)return 'reopen';
  return null;
}
export function flytrapPose(open,kind,age,from,flipped=false){
  if(kind==='reopen')return {aperture:ease(age/.86),bee:null};
  if(kind==='snap')return {aperture:1-ease(age/.16),bee:null};
  if(kind!=='capture' || age>=1.38)return {aperture:open?1:0,bee:null};
  const approach=ease(age/.77),land=ease((age-.83)/.37);
  const wingHeight=4*Math.sin(age*15)*(1-land)*approach;
  const x=flipped?480-trapLanding.x:trapLanding.x;
  const bee={x:from.x+(x-from.x)*approach+1.4*Math.sin(age*11)*approach*(1-land),
    y:from.y+(trapLanding.y-13-from.y)*approach-9*Math.sin(Math.PI*approach)+wingHeight+13*land};
  return {aperture:1-ease((age-1.22)/.16),bee:age<1.32?bee:null};
}
export function drawNorthBogFlytrap(c,aperture,propImage,flipped=false){
  const img=propImage(flytrapAtlas);
  if(!img)return false;
  const frame=Math.round(Math.max(0,Math.min(1,aperture))*8);
  c.save();
  if(flipped){c.translate(480,0);c.scale(-1,1);}
  c.translate(trapRoot.x,trapRoot.y);
  const shade=c.createRadialGradient(0,0,0,0,0,11);
  shade.addColorStop(0,'rgba(39,41,19,.59)');shade.addColorStop(1,'rgba(39,41,19,0)');
  c.save();c.scale(1,.33);c.fillStyle=shade;c.fillRect(-11,-11,22,22);c.restore();
  c.drawImage(img,frame*width,0,width,height,-base.x*scale,-base.y*scale,width*scale,height*scale);
  c.restore();return true;
}
