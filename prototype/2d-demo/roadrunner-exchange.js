import {activeSceneLayout} from './scene-manifest.js';
import {findPath,isBlocked,isSegmentWalkable} from './world.js';

const beak='roadrunner_beak',speed=88,settle=.60;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function anchor(object){
  if(Array.isArray(object?.drawAt))return {x:object.drawAt[0],y:object.drawAt[1]};
  return valid(object)?{x:object.x,y:object.y}:null;
}
function birdPoint(s){return anchor(s.visual?.hotspots?.find(o=>o.kind==='companion_bird'));}
function pathTo(scene,a,b){
  const path=findPath(scene,a,b).map(([x,y])=>({x,y}));
  if(!path.length)return null;
  const distances=[0];
  for(let i=1;i<path.length;i++)distances.push(distances[i-1]+distance(path[i-1],path[i]));
  return {path,distances,length:distances.at(-1)};
}
function atDistance(leg,dist,facing){
  const d=clamp(dist/Math.max(.001,leg.length))*leg.length;
  const i=leg.distances.findIndex((n,index)=>index>0&&n>=d&&n>leg.distances[index-1]);
  if(i<0)return {...leg.path.at(-1),facing,pose:'idle'};
  const a=leg.path[i-1],b=leg.path[i];
  const f=(d-leg.distances[i-1])/(leg.distances[i]-leg.distances[i-1]);
  return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),stride:d,pose:'run',
    facing:Math.abs(a.x-b.x)<.6?facing:b.x>a.x?'right':'left'};
}
function* meetingSpots(player,target,sides,drop){
  // On a broad path both actors keep their feet. On a narrow shoulder the
  // traveller may need to sidestep to make room for the bird's long bill.
  if(drop){
    for(const dy of [0,-3,3,-6,6])for(const side of sides)
      yield {side,stand:{x:target.x+side*9,y:target.y+dy},offsetX:0,offsetY:0};
    return;
  }
  for(const span of [22.5,20.5,18.5]){
    for(const offsetY of [0,3,-3,6,-6]){
      for(const shift of [0,3,6,9,10])for(const side of sides){
        const offsetX=-side*shift;
        yield {side,offsetX,offsetY,stand:{x:player.x+offsetX+side*span,y:player.y+offsetY}};
      }
    }
  }
}
export function rubyExchange(before,after,command){
  if(before.room!==after.room||after.visual?.effects===false)return null;
  const old=before.itemLoc?.ruby,next=after.itemLoc?.ruby;
  let mode;
  if(command==='give ruby to roadrunner'&&['inventory','pocket'].includes(old)&&next===beak)mode='give';
  if(command==='ask roadrunner for ruby'&&old===beak&&next===after.room)mode='drop';
  if(command==='take ruby from roadrunner'&&old===beak&&next==='inventory')mode='take';
  if(!mode)return null;
  const room=before.room,scene=activeSceneLayout(room,before),bird=birdPoint(before),end=birdPoint(after)??bird;
  const player=before.visual?.player;
  if(!scene||!valid(bird)||!valid(player))return null;
  const ground=mode==='drop'?anchor(after.visual?.hotspots?.find(o=>o.itemId==='ruby'&&o.kind!=='beak_ruby')):null;
  if(mode==='drop'&&!valid(ground))return null;
  const target=ground??player,nearSide=bird.x<target.x?-1:1;
  for(const spot of meetingSpots(player,target,[nearSide,-nearSide],Boolean(ground))){
    // The downturned bill and crouched player's palm each reach about
    // eleven pixels beyond their feet. Place them in contact on real ground.
    const {side,stand,offsetX,offsetY}=spot;
    if(isBlocked(scene,stand.x,stand.y))continue;
    const feet={x:player.x+offsetX,y:player.y+offsetY};
    if((offsetX||offsetY)&&!isSegmentWalkable(scene,player,feet))continue;
    const hand={x:feet.x+side*11,y:feet.y-3};
    const approach=pathTo(scene,bird,stand);
    if(!approach)continue;
    const retreat=pathTo(scene,stand,end);
    if(!retreat)continue;
    const arrive=approach.length/speed,contact=arrive+.42,leave=contact+settle;
    return {kind:'exchange',mode,room,approach,retreat,stand,hand,ground,offsetX,offsetY,
      facing:side===1?'left':'right',heroFace:side===1?'right':'left',
      arrive,contact,leave,duration:leave+retreat.length/speed+.09};
  }
  return null;
}
export function sampleExchange(m,elapsed){
  const t=Math.max(0,elapsed),done=t>=m.duration;
  const drop=m.mode==='drop',give=m.mode==='give',dt=t-m.contact;
  const beforeContact=dt<0;
  const carrying=give?!beforeContact:beforeContact;
  const facing=m.facing;
  let bird;
  if(t<m.arrive)bird=atDistance(m.approach,t*speed,facing);
  else if(t<m.leave){
    const dip=smooth((t-m.arrive)/.25)*(1-smooth((t-m.contact-.18)/.27));
    bird={...m.stand,facing,pose:'offer',bend:drop ? .32*dip : dip};
  }else if(t<m.leave+m.retreat.length/speed)bird=atDistance(m.retreat,(t-m.leave)*speed,facing);
  else bird={...m.retreat.path.at(-1),pose:'idle',facing:'right'};
  bird.carrying=carrying;
  let ruby=null,hero=null;
  if(drop&&!beforeContact&&!done){
    const f=clamp(dt/.34);
    // At release the upright bird's bill still carries the gem twelve
    // pixels above its toes. Gravity brings it to the recorded loose item.
    const sign=facing==='left'?-1:1;
    ruby={x:mix(m.stand.x+sign*9,m.ground.x,f),y:mix(m.stand.y-12.5,m.ground.y,f*f),
      groundY:m.ground.y,depthY:Math.max(m.stand.y,m.ground.y)+.2};
  }else if(!drop&&t>=m.arrive&&t<m.leave){
    const reach=smooth((t-m.arrive)/.25)*(1-smooth((dt-.16)/.33));
    hero={face:m.heroFace,action:'pickup',actionProgress:.5*reach};
    if(((give&&beforeContact)||(!give&&!beforeContact))&&reach>.26)
      ruby={...m.hand,depthY:m.hand.y+3.5};
  }
  if(!drop&&!done&&(m.offsetX||m.offsetY)){
    const adjust=smooth(t/Math.min(.23,m.arrive+.15))*(1-smooth((t-m.leave)/Math.min(.23,m.duration-m.leave)));
    hero={face:m.heroFace,...hero,offsetX:m.offsetX*adjust,offsetY:m.offsetY*adjust};
  }
  return {bird,ruby,hero,done,duration:m.duration,hideGroundRuby:drop&&!done};
}
