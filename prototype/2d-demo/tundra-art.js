import {closestOnSegment} from './world.js';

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
  const height=6.3+stride*.45,width=9.1-stride*.3;
  c.drawImage(sheet,sx,sy,sw,sh,-width/2,.45-lift-height,width,height);
  c.restore();
}

// A second stream breaks off along the snow line. The colony runs across
// the mouth of the fissure. The stationary animal is a separate sprite.
const rimTrail=[[243,212],[260,185],[288,166],[307,149],[317,138],[300,133],[281,128],[264,112]];
const distances=[0];
for(let i=1;i<rimTrail.length;i++){
  const [x,y]=rimTrail[i],[a,b]=rimTrail[i-1];
  distances.push(distances[i-1]+Math.hypot(x-a,y-b));
}

export function cliffColony(time){
  const poses=cliffHerdPoses(time),length=distances.at(-1);
  for(let i=0;i<10;i++){
    const t=(i*length/10+time*(32+i%3*2))%length;
    const end=distances.findIndex(d=>d>t);
    const [a,b]=rimTrail[end-1],[x,y]=rimTrail[end];
    const f=(t-distances[end-1])/(distances[end]-distances[end-1]);
    const lane=3*Math.sin(i*2.4);
    poses.push({x:a+(x-a)*f+lane,y:b+(y-b)*f+lane*.6,
      scale:1-t/length*.26,facing:Math.sign(x-a),stride:Math.sin(time*17+i*1.9),
      alpha:Math.min(1,t/6,(length-t)/6)});
  }
  return poses;
}

// Hit the visible running animals, never the empty riverbed between them.
// Once clicked, approach the patch of ground, without chasing a moving sprite.
export function herdTarget(time,point,padding=0,keyboard=false){
  // F observes the moving group from the bank, so the prompt and
  // action cannot disappear between two successive animals. A pointer
  // still has to pick a visible animal, leaving bare snow walkable.
  let closest=null,min=keyboard?26:6+Math.min(6,padding);
  if(keyboard){
    for(const path of [cliffTrail,rimTrail])for(let i=1;i<path.length;i++){
      const p=closestOnSegment(point,path[i-1],path[i]);
      const d=Math.hypot(point.x-p.x,point.y-p.y);
      if(d<min&&p.y<=284){min=d;closest=p;}
    }
  }else for(const pose of cliffColony(time)){
    if(pose.alpha<.2||pose.y>284)continue;
    const d=Math.hypot(point.x-pose.x,point.y-(pose.y-3));
    if(d<min){min=d;closest=pose;}
  }
  if(!closest)return null;
  return {id:'cliff_edge:herd',kind:'tundra_herd',label:'鼠群',baked:true,
    x:Math.max(203,Math.min(313,closest.x)),y:Math.max(148,Math.min(246,closest.y)),radius:26,
    faceAt:[closest.x,closest.y],inspectionHint:'观察鼠群',
    actions:[{label:'观察鼠群',command:'examine lemmings'}]};
}

export function drawCliffTracks(c,time,occupied){
  c.save();
  for(const [x,y] of [[274,174],[280,171],[286,168],[292,164],[299,159],[303,153],[309,149],[312,143],[317,140]]){
    for(const side of [-1,1]){
      const px=x+side*1.1,py=y+side*.5;
      c.fillStyle='rgba(255,237,199,.48)';c.beginPath();c.ellipse(px,py+.5,1.15,.62,-.52,0,Math.PI*2);c.fill();
      c.fillStyle='rgba(57,35,20,.73)';c.beginPath();c.ellipse(px,py,1.1,.56,-.52,0,Math.PI*2);c.fill();
    }
  }
  if(occupied){
    // A little dislodged frost rather than a permanent marker.
    for(let i=0;i<5;i++){
      const age=(time*1.3+i*.13)%3;
      if(age>=1)continue;
      c.globalAlpha=1-age;
      c.fillStyle='#fff3d8';
      c.fillRect(319+(i-2)*age*1.7,130+7*age*age-2*Math.sin(age*Math.PI),1.1,1);
    }
  }
  c.restore();
}

export function drawCliffDetail(c,plate,mode,time){
  if(!plate||!ready())return;
  c.save();
  c.fillStyle='#14221d';c.fillRect(154,9,172,117);
  c.strokeStyle='#cfb27c';c.lineWidth=.8;c.strokeRect(156,11,168,113);
  c.beginPath();c.rect(158,13,164,109);c.clip();
  const scale=mode==='herd'?2.1:4.7;
  const cx=mode==='herd'?292:320,cy=mode==='herd'?145:130;
  const left=240-cx*scale,top=68-cy*scale;
  c.translate(left,top);c.scale(scale,scale);
  c.drawImage(plate,0,0,480,288);
  if(mode==='herd'){
    drawCliffTracks(c,time,false);
    for(const pose of cliffColony(time).sort((a,b)=>a.y-b.y))drawCliffHerdMember(c,pose);
  }else if(mode==='trapped'){
    c.save();
    c.beginPath();c.moveTo(309,128);c.lineTo(326,121);c.lineTo(322,135);c.lineTo(309,137);c.closePath();c.clip();
    renderTundraSprite(c,{kind:'tundra_lemming',x:318,y:136},null,time*2);
    c.restore();
  }
  c.restore();
}

export function drawCliffGrip(c,player,time){
  if(!ready())return;
  const side=player.face==='left'?-1:1;
  renderTundraSprite(c,{kind:'tundra_lemming',x:player.x+side*6,y:player.y-10+Math.sin(time*16)*.8},null,time*6);
}
