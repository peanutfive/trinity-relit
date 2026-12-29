import {activeSceneLayout} from './scene-manifest.js';
import {findPath,isBlocked,isSegmentWalkable} from './world.js';
import {parseGesture} from './ranch-bird-offer.js';
import {TOWER_BOX} from './roadrunner-layout.js';
import {TOWER_RUBY_BOX,wallBirdArea} from './roadrunner-story.js';
import {basinItemPlacements} from './ranch-basin-art.js';
import {shackRouteCharacterScale} from './shack-route-layout.js';

const beak='roadrunner_beak',speed=88,settle=.60;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
const itemNames={'steel key':'key_padlock',key:'key_padlock','钥匙':'key_padlock','钢钥匙':'key_padlock',ruby:'ruby',gem:'ruby','红宝石':'ruby',bandage:'bandage','绷带':'bandage','布条':'bandage',
  'credit card':'credit_card','信用卡':'credit_card'};
const orders=[
  ['order',/^(?:(?:(?:roadrunner|bird), *|tell (?:the )?roadrunner to )(?:take|get) (?:the )?|走鹃[，,] *(?:拿|叼取))(.+)$/],
  ['give',/^(?:give|offer|feed) (?:the )?(.+?) to (?:the )?(?:roadrunner|bird)$/],
  ['give',/^(?:把|将)?(.+?)(?:给|递给|喂给)走鹃$/],
  ['take',/^(?:take|get) (?:the )?(.+?)(?: from (?:the )?(?:roadrunner|bird))?$/],
  ['take',/^(?:从走鹃(?:嘴里|喙中))?(?:拿回|取回|拿起|拿)(.+)$/],
  ['ask',/^(?:(?:roadrunner|bird), *drop (?:the )?|走鹃[，,] *放下)(.+)$/],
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
function* floorSpots(at,near,pickup,player,offsets){
  // On the narrow west shoulder a short approach can put the bill and
  // the object inside the traveller's coat. Prefer the far side there.
  const obscured=[];
  for(const dy of offsets)for(const side of [near,-near]){
    const stand={x:at.x+side*(pickup?11.5:9),y:at.y+(pickup?3:0)+dy};
    const spot={side,stand,offsetX:0,offsetY:0};
    if(player&&Math.abs(stand.x-player.x)<14&&stand.y<player.y+12&&stand.y>player.y-60)
      obscured.push(spot);
    else yield spot;
  }
  yield* obscured;
}
function* meetingSpots(player,target,sides,drop,scale){
  // On a broad path both actors keep their feet. On a narrow shoulder the
  // traveller may need to sidestep to make room for the bird's long bill.
  if(drop){
    yield* floorSpots(target,sides[0],false,scale===1?null:player,[0,-3,3,-6,6]);
    return;
  }
  // The tower uses a larger explorer, but the bird is drawn at world scale.
  const reach=scale===1?11:12.65*scale;
  for(const span of [reach+11.5,reach+9.5,reach+7.5]){
    for(const offsetY of [0,3,-3,6,-6]){
      for(const shift of [0,3,6,9,10])for(const side of sides){
        const offsetX=-side*shift;
        const dy=scale===1?0:3-(side===1?1.55:2.62)*scale;
        yield {side,offsetX,offsetY,stand:{x:player.x+offsetX+side*span,y:player.y+offsetY+dy}};
      }
    }
  }
}

// At a ground object the traveller stays put. Sample the actual walkable
// side of the object and reserve enough time for the bill to release or lift.
function floorVisit(scene,from,at,id,pickup,start,player){
  const near=from.x<at.x?-1:1;
  for(const {side,stand} of floorSpots(at,near,pickup,player,[0,3,-3,6,-6])){
    if(isBlocked(scene,stand.x,stand.y))continue;
    const approach=pathTo(scene,from,stand);
    if(!approach)continue;
    const arrive=start+approach.length/speed,contact=arrive+.38;
    return {id,pickup,at,stand,approach,facing:side===1?'left':'right',start,arrive,contact,end:contact+.40};
  }
  return null;
}
// The lip is only twenty pixels wide. Reach across it from the side closer
// to the item; the floor path ends beside the fixture, never inside it.
function basinVisit(scene,from,at,id,start){
  const side=at.x<199 ? 1 : at.x>199 ? -1 : (from.x<199?-1:1);
  const perch={x:Math.max(190,Math.min(208,at.x+side*11.5)),y:82.1};
  const stand={x:perch.x+side*13,y:104};
  const approach=pathTo(scene,from,stand);
  if(!approach)return null;
  const launch=start+approach.length/speed+.12,rim=launch+.47;
  const contact=rim+.45,returnJump=contact+.37,end=returnJump+.43;
  return {basin:true,id,pickup:true,start,approach,stand,perch,launch,rim,contact,returnJump,end,
    facing:side===1?'left':'right'};
}
// Take the far corner of the lid. The call can originate right in front
// of the case, so leave room for a short step aside on the same sand.
function lidVisit(scene,from,at,id,start,player){
  const left=player.x>=at.x;
  const [x,y]=TOWER_BOX.sand;
  const stand={x:left?x:2*TOWER_BOX.x-x,y};
  const perch={x:at.x+(left?-11.5:11.5),y:at.y+1};
  const gap=player.x-at.x,side=left?1:-1;
  const shift=side*Math.max(0,24-Math.abs(gap));
  const sidestep=player.y>=at.y-3&&player.y<at.y+65&&
    isSegmentWalkable(scene,player,{x:player.x+shift,y:player.y})?shift:0;
  const approach=pathTo(scene,from,stand);
  if(!approach)return null;
  const launch=start+approach.length/speed+.11,rim=launch+.38,contact=rim+.40;
  const returnJump=contact+.38,end=returnJump+.37;
  return {lid:true,id,pickup:true,start,approach,stand,perch,launch,rim,contact,returnJump,end,sidestep,facing:left?'right':'left'};
}
function ledgeBird(visit,t){
  const {start,approach,stand,perch,launch,rim,contact,returnJump,end,facing}=visit;
  if(t<launch)return atDistance(approach,(t-start)*speed,facing);
  if(t>=rim&&t<returnJump){
    const bend=pulse(t,rim+.05,contact-.09,contact+.08,returnJump);
    return {...perch,facing,pose:'offer',bend};
  }
  const down=t>=returnJump;
  const f=clamp(down?(t-returnJump)/(end-returnJump):(t-launch)/(rim-launch));
  const a=down?perch:stand,b=down?stand:perch;
  return {x:mix(a.x,b.x,smooth(f)),y:mix(a.y,b.y,f)-Math.sin(f*Math.PI)*14,
    pose:'basin_leap',facing:down?(facing==='left'?'right':'left'):facing};
}
function greeting(before,after,mode,subject){
  const bird=birdPoint(before),end=birdPoint(after),player=before.visual?.player;
  if(!valid(bird)||!valid(end)||!valid(player))return null;
  if(mode==='call'){
    if(!((after.counters?.runner_call_count??0)>(before.counters?.runner_call_count??0)))return null;
  }else if(!(after.turns>before.turns))return null;
  const side=end.x<player.x?-1:1;
  const scale=shackRouteCharacterScale(before.room,player.y);
  const motion={kind:'exchange',mode,room:before.room,id:'roadrunner',bird,player,subject,scale,
    strip:mode==='point-lid'?itemPoint(before,subject):
      mode==='point-basin'?basinItemPlacements(before).find(p=>p.id===subject):null,
    facing:side===1?'left':'right',heroFace:side===1?'right':'left',
    cargo:Object.keys(before.itemLoc??{}).find(id=>before.itemLoc[id]===beak),duration:mode==='call'?1.06:1.32};
  if((mode==='show'||mode==='point-basin')&&distance(bird,end)>0){
    const approach=pathTo(activeSceneLayout(before.room,before),bird,end);
    if(approach){
      const arrive=approach.length/speed;
      return {...motion,approach,arrive,stand:end,duration:motion.duration+arrive};
    }
  }
  if(mode!=='pet')return motion;
  const scene=activeSceneLayout(before.room,before);
  if(!scene)return null;
  // The bird stays world-sized. Only the trouser leg scales with the actor.
  // Either side is possible when the player is standing on a narrow verge.
  for(const dy of [2,0,-2,4])for(const sign of [side,-side]){
    const stand={x:player.x+(4+3*scale)*sign,y:player.y+dy};
    if(isBlocked(scene,stand.x,stand.y))continue;
    const approach=pathTo(scene,bird,stand),retreat=pathTo(scene,stand,end);
    if(!approach||!retreat)continue;
    const arrive=approach.length/speed,leave=arrive+1.04;
    return {...motion,stand,approach,retreat,arrive,leave,facing:sign===1?'left':'right',
      heroFace:sign===1?'right':'left',duration:leave+retreat.length/speed+.10};
  }
  return null;
}
export function rubyExchange(before,after,command){
  if(before.room!==after.room||after.visual?.effects===false)return null;
  // The bird stays perched. The close-up handles the handoff at its beak.
  if(before.room==='desert_blockhouse'&&after.dead&&!wallBirdArea(before))return null;
  const gesture=before.chapter==='ranch'||before.room==='base_of_tower'||wallBirdArea(before)?parseGesture(String(command).trim().toLowerCase()):null;
  const action=gesture?.action,subject=gesture?.noun;
  const held=['inventory','pocket'].includes(before.itemLoc?.[subject])&&after.itemLoc?.[subject]==='inventory';
  if(action==='pet'||action==='call'||held&&(action==='point'||action==='show'))
    return greeting(before,after,action,subject);
  if(action==='point'&&subject==='ruby'&&before.room==='base_of_tower'&&
     before.itemLoc?.ruby===TOWER_RUBY_BOX&&itemPoint(before,subject))
    return greeting(before,after,'point-lid',subject);
  if(action==='point'&&subject==='bandage'&&before.room==='bathroom'&&before.itemLoc?.bandage==='ranch_basin')
    return greeting(before,after,'point-basin',subject);
  const keyPoint=/^(?:point (?:at|to) (?:the )?(?:steel )?key|指向(?:钢)?钥匙)$/.test(command);
  const order=keyPoint?{verb:'point',id:'key_padlock'}:exchangeOrder(command)??(action==='point'||action==='order'?{verb:action,id:subject}:null);
  if(!order)return null;
  const {id,verb}=order,old=before.itemLoc?.[id],next=after.itemLoc?.[id];
  let mode;
  if(verb==='give'&&['inventory','pocket'].includes(old)&&next===beak)mode='give';
  if((verb==='ask'||verb==='point')&&old===beak&&next===after.room)mode='drop';
  if(verb==='take'&&old===beak&&next==='inventory')mode='take';
  const inBasin=verb==='order'&&before.room==='bathroom'&&id==='bandage'&&old==='ranch_basin';
  const onLid=verb==='order'&&before.room==='base_of_tower'&&id==='ruby'&&old===TOWER_RUBY_BOX;
  if(['ask','point','order'].includes(verb)&&(old===before.room||inBasin||onLid)&&next===after.room&&
    (after.counters?.runner_fetch_count??0)>(before.counters?.runner_fetch_count??0))mode='fetch';
  if(!mode)return null;
  const room=before.room,scene=activeSceneLayout(room,before),bird=birdPoint(before),end=birdPoint(after)??bird;
  const player=before.visual?.player;
  if(!scene||!valid(bird)||!valid(player))return null;
  const delivery=mode==='drop'||mode==='fetch',ground=delivery?itemPoint(after,id):null;
  if(delivery&&!valid(ground))return null;
  const displaced=Object.keys(before.itemLoc).find(k=>k!==id&&before.itemLoc[k]===beak&&after.itemLoc[k]===room);
  const origin=inBasin?basinItemPlacements(before).find(p=>p.id===id):mode==='fetch'?itemPoint(before,id):null,prefix=[];
  const lead=(verb==='order'||verb==='point') ? .48 : 0;
  let current=bird,ready=lead;
  const stops=[];
  if(displaced)stops.push({at:itemPoint(after,displaced),id:displaced,pickup:false});
  if(mode==='fetch')stops.push({at:origin,id,pickup:true,basin:inBasin,lid:onLid});
  for(const stop of stops){
    if(!valid(stop.at))return null;
    const visit=stop.lid?lidVisit(scene,current,stop.at,stop.id,ready,player):
      stop.basin?basinVisit(scene,current,stop.at,stop.id,ready):
      floorVisit(scene,current,stop.at,stop.id,stop.pickup,ready,room==='base_of_tower'?player:null);
    if(!visit)return null;
    prefix.push(visit);current=visit.stand;ready=visit.end;
  }
  const target=ground??player,nearSide=current.x<target.x?-1:1;
  const scale=shackRouteCharacterScale(room,player.y);
  for(const spot of meetingSpots(player,target,[nearSide,-nearSide],Boolean(ground),scale)){
    const {side,stand,offsetX,offsetY}=spot;
    if(isBlocked(scene,stand.x,stand.y))continue;
    const feet={x:player.x+offsetX,y:player.y+offsetY};
    if((offsetX||offsetY)&&!isSegmentWalkable(scene,player,feet))continue;
    const hand=scale===1?{x:feet.x+side*11,y:feet.y-3}:{x:stand.x-side*11.5,y:stand.y-3};
    const approach=pathTo(scene,current,stand);
    if(!approach)continue;
    const retreat=pathTo(scene,stand,end);
    if(!retreat)continue;
    const arrive=ready+approach.length/speed,contact=arrive+.42,leave=contact+settle;
    return {kind:'exchange',mode,id,room,approach,retreat,stand,hand,ground,offsetX,offsetY,
      prefix,ready,origin,inBasin,onLid,displaced,lead,verb,bird,player,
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
  return {itemId:id,...(id==='key_padlock'?{fall:f}:{}),x:mix(stand.x+side*9,ground.x,f),y:mix(stand.y-12.5,ground.y,f*f),
    groundY:ground.y,depthY:Math.max(stand.y,ground.y)+.2};
}
function exchangeFrame(m,bird,props,hiddenItems,hero,done){
  return {bird,props,hiddenItems,hero,done,duration:m.duration,
    ruby:props.find(p=>p.itemId==='ruby')??null,hideGroundRuby:hiddenItems.includes('ruby')};
}
function sourceProp(m){
  const {x,y}=m.origin;
  if(m.onLid)return {itemId:'ruby',x,y,width:4.7,groundY:y,depthY:TOWER_BOX.y+1};
  return {itemId:m.id,x,y,depthY:y+.2,...(m.inBasin?{width:11*.57}:{groundY:y})};
}
function pulse(t,start,peak,release,end){
  return smooth((t-start)/(peak-start))*(1-smooth((t-release)/(end-release)));
}
function sampleGreeting(m,t,done){
  let hero=null,bird={...m.bird,pose:'gesture',facing:m.facing},props=[];
  if((m.mode==='show'||m.mode==='point-basin')&&m.approach){
    if(t<m.arrive){
      bird=atDistance(m.approach,t*speed,m.facing);setCargo(bird,m.cargo);
      return exchangeFrame(m,bird,[],[],null,false);
    }
    t-=m.arrive;
    Object.assign(bird,m.stand);
  }
  if(m.mode==='pet'){
    if(t<m.arrive)bird=atDistance(m.approach,t*speed,m.facing);
    else if(t>=m.leave)bird=atDistance(m.retreat,(t-m.leave)*speed,m.facing);
    else{
      const phase=t-m.arrive,rub=pulse(phase,.04,.24,.69,.94);
      bird={...m.stand,pose:'gesture',facing:m.facing,headTilt:rub*(.12+.23*Math.sin(phase*12))};
      hero={face:m.heroFace};
    }
  }else if(m.mode==='call'){
    bird.headTilt=-.32*pulse(t,.06,.27,.66,.91);
    bird.gape=pulse(t,.21,.31,.43,.50)+pulse(t,.53,.59,.66,.76);
  }else{
    const show=m.mode==='show';
    const angle=show&&m.subject!=='bandage' ? .36*pulse(t,.28,.48,.58,.83) :
      .20*pulse(t,.07,.20,.26,.39)-.32*pulse(t,.37,.56,.83,1.10);
    bird.headTilt=angle;
    if(!done&&m.strip){
      const strip=m.strip;
      hero={face:strip.x<m.player.x?'left':'right',action:'pickup',actionProgress:.5*pulse(t,0,.18,.65,1.04)};
      bird.facing=strip.x<bird.x?'left':'right';
    }else if(!done){
      hero={face:m.heroFace,action:'inspect',actionProgress:.5};
      // These are the two palms measured on the directional inspect frames.
      const left=m.heroFace==='left';
      // The wrapped traveller holds the item against the chin.
      const palm=m.scale===1?4.8:3.25*m.scale;
      props.push({itemId:m.subject,x:m.player.x+(left?-palm:palm),
        y:m.player.y-(left?26.1:24.8)*m.scale,width:m.subject==='bandage'?8:3.8,depthY:m.player.y+.4});
    }
  }
  if(done){bird.pose='idle';hero=null;}
  setCargo(bird,m.cargo);
  return exchangeFrame(m,bird,props,[],hero,done);
}
export function sampleExchange(m,elapsed){
  const frame=sampleTransfer(m,elapsed);
  if(!m.onLid||frame.done)return frame;
  const hop=m.prefix.at(-1);
  const step=hop.sidestep;
  if(!step)return frame;
  const phase=pulse(elapsed,0,.42,hop.end,hop.end+.36);
  if(!phase)return frame;
  const moving=phase<1;
  frame.hero={offsetX:step*phase,face:step>0?'left':'right',walk:phase*Math.abs(step)/46*Math.PI*2,
    action:moving?'walk':'idle',moving,blend:moving?Math.sin(phase*Math.PI):0};
  return frame;
}
function sampleTransfer(m,elapsed){
  const t=Math.max(0,elapsed),done=t>=m.duration;
  if(!m.prefix)return sampleGreeting(m,t,done);
  const drop=m.mode==='drop'||m.mode==='fetch',give=m.mode==='give',dt=t-m.contact;
  const beforeContact=dt<0;
  const carrying=give?!beforeContact:beforeContact;
  const facing=m.facing;
  const hidden=drop&&!done?[m.id]:[];
  const props=[];
  let bird;
  if(t<m.lead){
    const mark=m.origin??m.bird,heroFace=mark.x<m.player.x?'left':'right';
    const facing=m.bird.x>m.player.x?'left':'right';
    bird={...m.bird,facing,pose:'gesture',headTilt:m.verb==='order' ? .29*pulse(t,0,.17,.25,.42) : 0};
    setCargo(bird,m.displaced??(m.mode==='drop'?m.id:null));
    if(m.displaced)hidden.push(m.displaced);
    if(m.origin)props.push(sourceProp(m));
    const hero=m.verb==='point'?{face:heroFace,action:'pickup',actionProgress:.5*pulse(t,0,.13,.31,.47)}:null;
    return exchangeFrame(m,bird,props,hidden,hero,false);
  }
  const visit=m.prefix.find(step=>t<step.end);
  if(visit){
    const passed=t>=visit.contact;
    bird=visit.basin||visit.lid?ledgeBird(visit,t):t<visit.arrive?atDistance(visit.approach,(t-visit.start)*speed,visit.facing):
      {...visit.stand,facing:visit.facing,pose:'offer',bend:(visit.pickup?1:.3)*smooth((t-visit.arrive)/.24)};
    if(visit.lid&&t>=visit.launch)bird.depthY=Math.max(TOWER_BOX.y+1,bird.y);
    setCargo(bird,(visit.pickup===passed)?visit.id:null);
    if(!visit.pickup){
      hidden.push(visit.id);
      if(passed)props.push(released(visit.stand,visit.at,visit.facing,t-visit.contact,visit.id));
    }
    if(m.origin&&!(visit.pickup&&passed))
      props.push(sourceProp(m));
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
      props.push({itemId:m.id,...m.hand,...(m.id==='key_padlock'?{inBill:true}:{}),depthY:m.hand.y+3.5});
  }
  if(!drop&&!done&&(m.offsetX||m.offsetY)){
    const adjust=smooth((t-m.ready)/Math.min(.23,m.arrive-m.ready+.15))*(1-smooth((t-m.leave)/Math.min(.23,m.duration-m.leave)));
    hero={face:m.heroFace,...hero,offsetX:m.offsetX*adjust,offsetY:m.offsetY*adjust};
  }
  return exchangeFrame(m,bird,props,hidden,hero,done);
}
