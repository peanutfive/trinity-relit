// Original RGBA atlas, sampled directly. Time is the paused visual clock;
// these tiny idle motions never move or grant the shared lemming item.
const makeImage=()=>{
  if(typeof Image!=='function')return null;
  const image=new Image();image.src=new URL('./assets/tundra-props-v1.png',import.meta.url).href;return image;
};
const sheet=makeImage(),ready=()=>Boolean(sheet?.complete&&sheet.naturalWidth);
export const TUNDRA_LEMMING_FRAMES=Object.freeze([
  {pose:'rest',source:[12,174,490,405],foot:[262,550]},
  {pose:'sniff',source:[560,174,491,405],foot:[814,550]},
  {pose:'turn',source:[1120,174,472,405],foot:[1360,550]},
  {pose:'groom',source:[1660,174,483,405],foot:[1900,550]},
]);
export const TUNDRA_LEMMING_SCALE=8/470;
export function tundraLemmingMotion(time=0){
  const phase=(Number.isFinite(time)?Math.max(0,time):0)%12;
  const frame=phase<6?0:phase<8?1:phase<10?2:3;
  return{phase,frame,pose:TUNDRA_LEMMING_FRAMES[frame].pose};
}
export function renderTundraSprite(c,object,state={},time=0){
  if(object.kind==='dead_lemming')return drawStillLemming(c,object.x,object.y);
  if(!['tundra_lemming','lemming'].includes(object.kind))return false;
  if(!ready())return false;
  const raw=object.visualOptions?.drawAt||object,p=Array.isArray(raw)?{x:raw[0],y:raw[1]}:raw;
  const frame=TUNDRA_LEMMING_FRAMES[tundraLemmingMotion(time).frame],s=TUNDRA_LEMMING_SCALE;
  const[sx,sy,sw,sh]=frame.source;
  c.save();c.imageSmoothingEnabled=true;c.fillStyle='rgba(24,36,36,.20)';
  c.beginPath();c.ellipse(p.x,p.y,3.1,1.0,0,0,Math.PI*2);c.fill();
  c.drawImage(sheet,sx,sy,sw,sh,p.x+(sx-frame.foot[0])*s,p.y+(sy-frame.foot[1])*s,sw*s,sh*s);
  c.restore();return true;
}
// Resting sideways, the same animal keeps its scale and never plays a live idle frame.
export function drawStillLemming(c,x,y,width=8){
  if(!ready())return false;
  const [sx,sy,sw,sh]=TUNDRA_LEMMING_FRAMES[0].source;
  c.save();c.translate(x,y);c.rotate(-.24);
  c.filter='saturate(.65) brightness(.84)';
  c.drawImage(sheet,sx,sy,sw,sh,-width/2,-width*.42,width,width*.43);
  c.restore();return true;
}
export const tundraArtStatus=()=>ready()?'loaded':'loading';

// The herd follows the exposed river bed to the notch between the far rocks.
// Its members are scenery; the catchable animal has its own position and state.
const cliffTrail=[[243,302],[263,247],[246,212],[217,187],[203,164],[222,135],[246,118],[265,106]];
const trailDistances=[0];
for(let i=1;i<cliffTrail.length;i++){
  trailDistances.push(trailDistances[i-1]+Math.hypot(
    cliffTrail[i][0]-cliffTrail[i-1][0],cliffTrail[i][1]-cliffTrail[i-1][1]));
}

export function cliffHerdPoses(time){
  const distance=trailDistances.at(-1),poses=[];
  for(let i=0;i<16;i++){
    const lane=Math.sin(i*2.41),speed=30+(i%4)*2.3;
    const travel=(i*67+Math.max(0,time)*speed)%distance;
    const end=trailDistances.findIndex(length=>length>travel);
    const t=(travel-trailDistances[end-1])/(trailDistances[end]-trailDistances[end-1]);
    const [x0,y0]=cliffTrail[end-1],[x1,y1]=cliffTrail[end];
    const depth=1-travel/distance;
    const x=x0+(x1-x0)*t+lane*(5+depth*14);
    const y=y0+(y1-y0)*t;
    const stride=Math.sin(time*(16+i%3)+i*1.9);
    poses.push({x,y,scale:.60+depth*.48,facing:x1>=x0?1:-1,stride,alpha:Math.min(1,(distance-travel)/4)});
  }
  return poses;
}

export function drawCliffHerdMember(c,pose){
  if(!ready())return;
  const {x,y,scale,facing,stride,alpha}=pose;
  const [sx,sy,sw,sh]=TUNDRA_LEMMING_FRAMES[0].source;
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.globalAlpha*=alpha;
  c.fillStyle='rgba(30,25,20,.28)';
  c.beginPath();c.ellipse(0,0,3.2,.9,0,0,Math.PI*2);c.fill();
  c.scale(-facing,1);
  const lift=Math.max(0,stride)*.85;
  const height=5.1+stride*.45,width=7.4-stride*.3;
  c.drawImage(sheet,sx,sy,sw,sh,-width/2,.45-lift-height,width,height);
  c.restore();
}
