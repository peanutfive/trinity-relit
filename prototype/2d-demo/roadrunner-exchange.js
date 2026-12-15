import {activeSceneLayout} from './scene-manifest.js';
import {findPath,isBlocked,isSegmentWalkable} from './world.js';

const beak='roadrunner_beak',speed=88,settle=.60;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const itemNames={ruby:'ruby',gem:'ruby','红宝石':'ruby',bandage:'bandage','绷带':'bandage','布条':'bandage',
  'credit card':'credit_card','信用卡':'credit_card'};
const orders=[
  ['give',/^(?:give|offer|feed) (?:the )?(.+?) to (?:the )?(?:roadrunner|bird)$/],
  ['give',/^(?:把|将)?(.+?)(?:给|递给|喂给)走鹃$/],
  ['take',/^(?:take|get) (?:the )?(.+?)(?: from (?:the )?(?:roadrunner|bird))?$/],
  ['take',/^(?:从走鹃(?:嘴里|喙中))?(?:拿回|取回|拿起|拿)(.+)$/],
  ['ask',/^ask (?:the )?(?:roadrunner|bird) for (?:the )?(.+)$/],
  ['ask',/^向走鹃(?:索要|要回|索回)(.+)$/],
];
function exchangeOrder(input){
  const text=String(input).trim().toLowerCase();
  for(const [verb,pattern] of orders){
    const match=pattern.exec(text);
    if(match&&Object.hasOwn(itemNames,match[1]))return {verb,id:itemNames[match[1]]};
  }
  return null;
}
function anchor(object){
  if(Array.isArray(object?.drawAt))return {x:object.drawAt[0],y:object.drawAt[1]};
  return valid(object)?{x:object.x,y:object.y}:null;
}
function birdPoint(s){return anchor(s.visual?.hotspots?.find(o=>o.kind==='companion_bird'));}
function itemPoint(s,id){
  return anchor(s.visual?.hotspots?.find(o=>o.itemId===id&&o.kind!=='beak_ruby'));
}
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

// At a ground object the traveller stays put. Sample the actual walkable
// side of the object and reserve enough time for the bill to release or lift.
function floorVisit(scene,from,at,id,pickup,start){
  const near=from.x<at.x?-1:1;
  for(const dy of [0,3,-3,6,-6])for(const side of [near,-near]){
    const stand={x:at.x+side*(pickup?11.5:9),y:at.y+(pickup?3:0)+dy};
    if(isBlocked(scene,stand.x,stand.y))continue;
    const approach=pathTo(scene,from,stand);
    if(!approach)continue;
    const arrive=start+approach.length/speed,contact=arrive+.38;
    return {id,pickup,at,stand,approach,facing:side===1?'left':'right',start,arrive,contact,end:contact+.40};
  }
  return null;
}
export function rubyExchange(before,after,command){
  if(before.room!==after.room||after.visual?.effects===false)return null;
  const order=exchangeOrder(command);
  if(!order)return null;
  const {id,verb}=order,old=before.itemLoc?.[id],next=after.itemLoc?.[id];
  let mode;
  if(verb==='give'&&['inventory','pocket'].includes(old)&&next===beak)mode='give';
  if(verb==='ask'&&old===beak&&next===after.room)mode='drop';
  if(verb==='take'&&old===beak&&next==='inventory')mode='take';
  if(verb==='ask'&&old===before.room&&next===after.room&&
    (after.counters?.runner_fetch_count??0)>(before.counters?.runner_fetch_count??0))mode='fetch';
  if(!mode)return null;
  const room=before.room,scene=activeSceneLayout(room,before),bird=birdPoint(before),end=birdPoint(after)??bird;
  const player=before.visual?.player;
  if(!scene||!valid(bird)||!valid(player))return null;
  const delivery=mode==='drop'||mode==='fetch',ground=delivery?itemPoint(after,id):null;
  if(delivery&&!valid(ground))return null;
  const displaced=Object.keys(before.itemLoc).find(k=>k!==id&&before.itemLoc[k]===beak&&after.itemLoc[k]===room);
  const origin=mode==='fetch'?itemPoint(before,id):null,prefix=[];
  let current=bird,ready=0;
  const stops=[];
  if(displaced)stops.push({at:itemPoint(after,displaced),id:displaced,pickup:false});
  if(mode==='fetch')stops.push({at:origin,id,pickup:true});
  for(const stop of stops){
    if(!valid(stop.at))return null;
    const visit=floorVisit(scene,current,stop.at,stop.id,stop.pickup,ready);
    if(!visit)return null;
    prefix.push(visit);current=visit.stand;ready=visit.end;
  }
  const target=ground??player,nearSide=current.x<target.x?-1:1;
  for(const spot of meetingSpots(player,target,[nearSide,-nearSide],Boolean(ground))){
    // The downturned bill and crouched player's palm each reach about
    // eleven pixels beyond their feet. Place them in contact on real ground.
    const {side,stand,offsetX,offsetY}=spot;
    if(isBlocked(scene,stand.x,stand.y))continue;
    const feet={x:player.x+offsetX,y:player.y+offsetY};
    if((offsetX||offsetY)&&!isSegmentWalkable(scene,player,feet))continue;
    const hand={x:feet.x+side*11,y:feet.y-3};
    const approach=pathTo(scene,current,stand);
    if(!approach)continue;
    const retreat=pathTo(scene,stand,end);
    if(!retreat)continue;
    const arrive=ready+approach.length/speed,contact=arrive+.42,leave=contact+settle;
    return {kind:'exchange',mode,id,room,approach,retreat,stand,hand,ground,offsetX,offsetY,
      prefix,ready,origin,displaced,
      facing:side===1?'left':'right',heroFace:side===1?'right':'left',
      arrive,contact,leave,duration:leave+retreat.length/speed+.09};
  }
  return null;
}
function setCargo(bird,id){
  bird.carrying=id==='ruby';bird.beakItem=id??null;
}
function released(stand,ground,facing,t,id){
  const f=clamp(t/.34),side=facing==='left'?-1:1;
  return {itemId:id,x:mix(stand.x+side*9,ground.x,f),y:mix(stand.y-12.5,ground.y,f*f),
    groundY:ground.y,depthY:Math.max(stand.y,ground.y)+.2};
}
function exchangeFrame(m,bird,props,hiddenItems,hero,done){
  return {bird,props,hiddenItems,hero,done,duration:m.duration,
    ruby:props.find(p=>p.itemId==='ruby')??null,hideGroundRuby:hiddenItems.includes('ruby')};
}
export function sampleExchange(m,elapsed){
  const t=Math.max(0,elapsed),done=t>=m.duration;
  const drop=m.mode==='drop'||m.mode==='fetch',give=m.mode==='give',dt=t-m.contact;
  const beforeContact=dt<0;
  const carrying=give?!beforeContact:beforeContact;
  const facing=m.facing;
  const hidden=drop&&!done?[m.id]:[];
  const props=[];
  let bird;
  const visit=m.prefix.find(step=>t<step.end);
  if(visit){
    const passed=t>=visit.contact;
    bird=t<visit.arrive?atDistance(visit.approach,(t-visit.start)*speed,visit.facing):
      {...visit.stand,facing:visit.facing,pose:'offer',bend:(visit.pickup?1:.3)*smooth((t-visit.arrive)/.24)};
    setCargo(bird,(visit.pickup===passed)?visit.id:null);
    if(!visit.pickup){
      hidden.push(visit.id);
      if(passed)props.push(released(visit.stand,visit.at,visit.facing,t-visit.contact,visit.id));
    }
    if(m.origin&&!(visit.pickup&&passed))
      props.push({itemId:m.id,...m.origin,groundY:m.origin.y,depthY:m.origin.y+.2});
    return exchangeFrame(m,bird,props,hidden,null,false);
  }
  if(t<m.arrive)bird=atDistance(m.approach,(t-m.ready)*speed,facing);
  else if(t<m.leave){
    const dip=smooth((t-m.arrive)/.25)*(1-smooth((t-m.contact-.18)/.27));
    bird={...m.stand,facing,pose:'offer',bend:drop ? .32*dip : dip};
  }else if(t<m.leave+m.retreat.length/speed)bird=atDistance(m.retreat,(t-m.leave)*speed,facing);
  else bird={...m.retreat.path.at(-1),pose:'idle',facing:'right'};
  setCargo(bird,carrying?m.id:null);
  let hero=null;
  if(drop&&!beforeContact&&!done){
    props.push(released(m.stand,m.ground,facing,dt,m.id));
  }else if(!drop&&t>=m.arrive&&t<m.leave){
    const reach=smooth((t-m.arrive)/.25)*(1-smooth((dt-.16)/.33));
    hero={face:m.heroFace,action:'pickup',actionProgress:.5*reach};
    if(((give&&beforeContact)||(!give&&!beforeContact))&&reach>.26)
      props.push({itemId:m.id,...m.hand,depthY:m.hand.y+3.5});
  }
  if(!drop&&!done&&(m.offsetX||m.offsetY)){
    const adjust=smooth((t-m.ready)/Math.min(.23,m.arrive-m.ready+.15))*(1-smooth((t-m.leave)/Math.min(.23,m.duration-m.leave)));
    hero={face:m.heroFace,...hero,offsetX:m.offsetX*adjust,offsetY:m.offsetY*adjust};
  }
  return exchangeFrame(m,bird,props,hidden,hero,done);
}
