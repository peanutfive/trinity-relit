import {perchFeet as islandPerch,stone,perchAlternate} from './islet-perch.js';
import {crownRuby} from './islet-ruby.js';
import {fromTowerLid} from './bathroom-objects.js';
import {toolOnLid} from './tower-lid.js';
import { isBirdPage,keyRoad,birdGifts,carriedByRoadrunner,roadrunnerView,towerGift,wallBirdArea } from './roadrunner-story.js';
import {shoreRunner} from './shore-runner.js';
import {nearbyDrop} from './ranch-floor-items.js';
import { rememberPossessionDrop,positionPossessionDrop } from './loose-items.js';
import {exitDistance as distanceToExit,findPath,isSegmentWalkable} from './world.js';
import {mountainOpticsCommand} from './mountain-optics.js';
import {shepherdPresent} from './desert-clock.js';

// Keep even the near edge of the touch approach clear of the gem.
export const TOWER_BOX={x:185,y:171,width:34,height:14,perch:[178,161],gem:[190,161],stand:[214,180],sand:[164,179]};
const birdId='companion:roadrunner';
const beakItems=[...birdGifts,'dead_lemming'];
const inspect={label:'观察',command:'examine roadrunner'};
const gemActions=[{label:'观察',command:'examine ruby'},{label:'拿取',command:'take ruby'}];
const ellipse=(x,y,rx,ry)=>({kind:'ellipse',x,y,rx,ry,priority:4});

const legacyRestingSpots=new WeakMap();
function clearPaintedProp(layout,x,y){
  const box=layout.companionExclusion;
  if(box&&x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom)return box.rest;
  return [x,y];
}
function rememberedFeet(state,layout){
  const x=state.cnt('runner_foot_x_'+state.room), y=state.cnt('runner_foot_y_'+state.room);
  if(x && y)return clearPaintedProp(layout,x,y);
  if(!legacyRestingSpots.has(layout)){
    const [sx,sy]=layout.spawn;
    legacyRestingSpots.set(layout,settleNear(layout,{x:sx,y:sy},[]));
  }
  return legacyRestingSpots.get(layout);
}
// Rebuild from the two real locations, including after import. The
// alternate intention shares the bird's approach and has no sprite.
function towerGesture(state,heldItem,bird){
  const id=heldItem||bird.visualOptions.beakItem;
  if(!heldItem&&!state.dead&&isBirdPage(id)){
    const book=id==='paperback',label=book?'让它放下平装书':'让它放下书签';
    return {id:'release:'+id,kind:'tower_bird_gesture',x:bird.x,y:bird.y,radius:bird.radius,
      label,physicalHint:label,focusPoint:[bird.x,bird.y-21],
      actions:[{label,command:'ask roadrunner for '+(book?'book':'bookmark')}]};
  }
  if(!heldItem&&!state.dead&&keyRoad(state)&&(id==='key_padlock'||!id&&state.inRoom('key_padlock'))){
    const label=id?'让它放下钢钥匙':'让它叼来钢钥匙';
    return {id:id?'key:release':'key:fetch',kind:'tower_bird_gesture',x:bird.x,y:bird.y,radius:bird.radius,
      label,physicalHint:label,focusPoint:[bird.x,bird.y-21],
      actions:[{label,command:id?'ask roadrunner for key':'roadrunner, take key'}]};
  }
  if(!id&&!state.dead&&state.room==='base_of_tower'&&roadrunnerView(state).rubyOnBox){
    const label='叫它去叼红宝石';
    return {id:'fetch:lid',kind:'tower_bird_gesture',x:bird.x,y:bird.y,radius:bird.radius,
      label,physicalHint:label,focusPoint:[bird.x,bird.y-22],actions:[{label,command:'roadrunner, take ruby'}]};
  }
  if(!towerGift(state,id)||state.dead||(heldItem&&!state.carrying(id)))return;
  const name=id==='ruby'?'红宝石':'绷带';
  const label=(heldItem?'亮出':'开口索回')+name;
  const command=heldItem?'show '+id+' to roadrunner':'ask roadrunner for '+id;
  return {id:'companion:'+(heldItem?'show-':'ask-')+id,kind:'tower_bird_gesture',
    x:bird.x,y:bird.y,radius:bird.radius,label,physicalHint:label,
    focusPoint:[bird.x,bird.y-22],actions:[{label,command}]};
}

export function companionHotspots(state,layout,{heldItem=null,observed}={}){
  const bird=roadrunnerView(state),objects=[];
  if(bird.visible){
    const perch=bird.perched;
    const run=shoreRunner(state);
    const [x,y]=run?[run.x,run.y]:perch ? [335,163] : layout.birdPerch?.stand||rememberedFeet(state,layout);
    const [px,py]=perch?islandPerch:layout.birdPerch?.feet||[x,y];
    objects.push({id:birdId,kind:'companion_bird',label:'走鹃',x,y,radius:state.room==='nw_room'?24:18,drawAt:[px,py],
      // A finger can miss the moving head or tail, but the sand below
      // the feet belongs to the path. Preserve full reach on a perch.
      pointerShape:{...ellipse(px,py-9,13,9),...(perch?{}:{touchBottom:py+2})},
      // On the bank the traveller can turn back and stand in the same
      // footprint. Let the nearer toes break the tie with the cloak hem.
      depthY:perch?152:state.room==='south_reservoir'?py+3:py,
      visualOptions:{...run,carrying:bird.rubyInBeak,beakItem:perch?null:carriedByRoadrunner(state)},
      actions:[inspect]});
    const alternate=perch&&(bird.rubyInBeak||crownRuby(state))?perchAlternate(objects[0],'ask'):towerGesture(state,heldItem,objects[0]);
    if(alternate)objects[0].alternate=alternate;
    if(perch && bird.rubyInBeak)objects.push({id:'islet:beak-ruby',kind:'beak_ruby',itemId:'ruby',label:'红宝石',
      x:338,y:163,radius:18,baked:true,pointerOnly:true,pointerShape:{...ellipse(px+9,py-14,3,3),priority:5},actions:gemActions});
  }
  if(crownRuby(state)){
    const gem={id:'islet:crown-ruby',kind:'beak_ruby',itemId:'ruby',label:'红宝石',
      x:342,y:163,radius:17,depthY:153,faceAt:stone,drawAt:stone,
      pointerShape:{...ellipse(stone[0],stone[1]-2,5,4),priority:5,touchPadding:2},actions:gemActions};
    gem.alternate=perchAlternate(gem,bird.perched?'point':'reach');
    objects.push(gem);
  }
  if(state.room==='base_of_tower' && bird.rubyOnBox){
    const [x,y]=TOWER_BOX.stand,[gx,gy]=TOWER_BOX.gem;
    const lens=mountainOpticsCommand(state,'ruby',heldItem);
    const id='base_of_tower:box-ruby';
    const label='拿起红宝石';
    // Before the first close-up, grasping and inspecting share the same
    // visible stone. Once inspected, the ordinary interaction takes it.
    const alternate=!heldItem && !observed?.has(id) ? {
      id:'grasp:'+id,kind:'tower_ruby_grasp',x,y,radius:12,label,baked:true,
      faceAt:[gx,TOWER_BOX.y],focusPoint:[gx,gy-8],physicalHint:label,
      actions:[{label,command:'take ruby'}],
    }:null;
    objects.push({id,kind:'tower_ruby',itemId:'ruby',label:'红宝石',alternate,
      x,y,faceAt:[gx,TOWER_BOX.y],focusPoint:[gx,gy-6],inspectionHint:'看红宝石',
      ...(lens?{physicalHint:'举镜看红宝石'}:{}),drawAt:[gx,gy],depthY:TOWER_BOX.y+1,radius:12,pointerShape:ellipse(gx,gy-2,5,4),
      actions:lens?[{label:'举镜观察',command:lens}]:gemActions});
  }else if(state.room==='base_of_tower' && heldItem==='ruby' && state.carrying('ruby')){
    const [x,y]=TOWER_BOX.stand;
    objects.push({id:'base_of_tower:box-lid',kind:'ruby_box_lid',label:'箱盖',x,y,focusPoint:[TOWER_BOX.x,156],faceAt:[TOWER_BOX.x,TOWER_BOX.y],radius:12,baked:true,
      pointerShape:ellipse(TOWER_BOX.x,161,17,5),actions:[{label:'放在箱盖上',command:'put ruby on box'}]});
  }
  return objects;
}

function distanceToPassage(scene){
  const doors=Object.entries(scene.exitAnchors||{}).map(([dir,[x,y]])=>({x,y,span:scene.exitSpans?.[dir]}));
  // Crossing can happen along the entire threshold, including both jambs.
  return ([x,y])=>Math.min(Infinity,...doors.map(door=>distanceToExit(door,{x,y})));
}
// Choose the first footprint on arrival, clear of nearby passages.
// A long walk along the reservoir can start a separate, ground-level run.
function settleNear(scene,player,hotspots,entrance=null){
  const busy=hotspots.filter(o=>o.id!==birdId && Number.isFinite(o.x));
  const gifts=busy.some(o=>beakItems.includes(o.itemId));
  const exitDistance=distanceToPassage(scene);
  const offsets=[[25,9],[-25,9],[30,0],[-30,0],[31,15],[-31,15],[24,-7],[-24,-7],[9,22],[-9,22],[0,19],[0,-22]];
  if(entrance&&scene.companionApproach?.entrance===entrance)offsets.unshift(...scene.companionApproach.offsets);
  const reachable=offsets.map(([dx,dy])=>[Math.round(player.x+dx),Math.round(player.y+dy)])
    .filter(p=>isSegmentWalkable(scene,player,p));
  // On diagonal paths the nearest clear footprint can sit inside the
  // return exit. Look along the path before settling for that position.
  if(!reachable.some(p=>exitDistance(p)>=30&&Math.abs(p[0]-player.x)>=21)){
    for(const dx of [-28,28,-36,36])for(const dy of [-15,15,-24,24]){
      const at=[Math.round(player.x+dx),Math.round(player.y+dy)];
      if(exitDistance(at)>=30&&isSegmentWalkable(scene,player,at))reachable.push(at);
    }
  }
  function clearance([x,y]){
    // On the short turn beside the wall the traveller can stand only a
    // few paces from the picture edge. Reserve the bird's entire tail.
    if(scene.roomId==='desert_blockhouse'&&(x<19||x>461))return -100;
    // A scenery inspection point marks where the traveller can stand.
    // It is less important than the actual footprint of a loose object.
    const clearance=Math.min(40,exitDistance([x,y]),
      ...busy.map(o=>Math.hypot(x-o.x,y-o.y)+(gifts&&o.baked&&!o.itemId?13:0)));
    // Two clear footprints may still draw one silhouette over the other.
    const overlaps=Math.abs(x-player.x)<21 && y<player.y+18 && y>player.y-43;
    return clearance-(overlaps?60:0)-(exitDistance([x,y])<25?30:0);
  }
  // On a narrow bend two gifts can fill all near-side footprints. Walk
  // farther up the same path instead of finishing on top of either item.
  if(gifts&&!reachable.some(p=>clearance(p)>=18)){
    for(const r of [38,47,56,65,75]){
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24;
        const at=[Math.round(player.x+r*Math.cos(a)),Math.round(player.y+r*Math.sin(a))];
        if(clearance(at)>=18&&isSegmentWalkable(scene,player,at))reachable.push(at);
      }
      if(reachable.some(p=>clearance(p)>=18))break;
    }
  }
  // Prefer a natural landing outside the protected passage. The fixed rest
  // position remains a fallback for old saves and confined terrain.
  const box=scene.companionExclusion;
  const available=box?reachable.filter(([x,y])=>x<box.left||x>box.right||y<box.top||y>box.bottom):reachable;
  const candidates=available.length?available:reachable;
  candidates.sort((a,b)=>clearance(b)-clearance(a));
  const [x,y]=candidates[0]||scene.spawn;
  return clearPaintedProp(scene,x,y);
}
function fetched(before,state){
  if((before.counters?.runner_fetch_count??0)!==state.cnt('runner_fetch_count'))
    return birdGifts[state.cnt('runner_fetch_item')-1];
}
// F can be pressed on the exact footprint of the bird. After the exchange,
// leave enough space to distinguish it from the traveller and the gifts.
export function settleAfterExchange(before,state,scene,player,objects,showing=false){
  if(before.room!==state.room)return;
  const page=isBirdPage(carriedByRoadrunner(before))||isBirdPage(carriedByRoadrunner(state));
  if(!page&&state.chapter!=='ranch'&&state.room!=='base_of_tower'&&!wallBirdArea(state)&&!keyRoad(before))return;
  if(!showing&&carriedByRoadrunner(before)===carriedByRoadrunner(state)&&!fetched(before,state))return;
  const bird=objects.find(o=>o.id===birdId);
  if(!bird)return;
  const gifts=objects.filter(o=>beakItems.includes(o.itemId));
  const clearOfHero=Math.abs(bird.x-player.x)>=21||bird.y>=player.y+21||bird.y<=player.y-43;
  if(clearOfHero&&distanceToPassage(scene)([bird.x,bird.y])>=25&&gifts.every(o=>Math.hypot(bird.x-o.x,bird.y-o.y)>=18))return;
  const [x,y]=settleNear(scene,player,objects);
  state.setCnt('runner_foot_x_'+state.room,x);
  state.setCnt('runner_foot_y_'+state.room,y);
}
// The south approach in the northwest room puts the bird directly behind
// the traveller's hat. Only shift it on inspection, never on a saved frame.
export function clearBirdSightline(state,scene,player,objects){
  if(state.room!=='nw_room'||state.dead)return null;
  const bird=objects.find(o=>o.id===birdId);
  if(!bird||Math.abs(bird.x-player.x)>=20||bird.y>player.y||bird.y<player.y-36)return null;
  const side=bird.x<player.x?-1:1;
  const passage=distanceToPassage(scene);
  for(const dx of [side*22,-side*22]){
    const x=Math.round(player.x+dx),y=Math.round(player.y-6);
    if(passage([x,y])<25||objects.some(o=>o.itemId&&Math.hypot(o.x-x,o.y-y)<23))continue;
    if(!isSegmentWalkable(scene,bird,{x,y}))continue;
    state.setCnt('runner_foot_x_'+state.room,x);
    state.setCnt('runner_foot_y_'+state.room,y);
    return {kind:'follow',room:state.room,path:[[bird.x,bird.y],[x,y]],beakItem:carriedByRoadrunner(state)};
  }
  return null;
}

export function recordCompanionArrival(before,state,scene,player,entrance,objects){
  const old=roadrunnerView(before),now=roadrunnerView(state);
  if(!old.alreadyCrossed && now.alreadyCrossed)
    return {kind:'door',room:'islet',carrying:now.rubyInBeak,
      path:[islandPerch,[395,51],[411,69],[413,96],[402,130],[389,157],[375,156],[363,150]]};
  const reunited=state.room==='desert_blockhouse'&&!old.visible&&old.birdRoom===state.room;
  if(!now.joined || !now.visible || (old.joined&&old.birdRoom===now.birdRoom&&!reunited))return null;
  if(scene.birdPerch&&shepherdPresent(state))return null;
  const meeting=!old.joined;
  // On the third action the player can be far from the entrance, or
  // have saved and reloaded since arrival. The bird still takes its road.
  const fromDog=!reunited&&old.birdRoom==='desert_blockhouse'&&(shepherdPresent(before)||before.counters?.runner_leaves_dog>0);
  const corner=fromDog&&!(before.hasFlag?.('runner_long_road_from_dog')??before.flags?.includes?.('runner_long_road_from_dog'));
  if(fromDog&&before.room===state.room&&state.room==='tower_southern_desert')
    entrance=corner?'se':'s';
  const at=settleNear(scene,player,objects,entrance);
  state.setCnt('runner_foot_x_'+state.room,at[0]);
  state.setCnt('runner_foot_y_'+state.room,at[1]);
  const start=meeting?TOWER_BOX.sand:(scene.exitAnchors?.[entrance]||[player.x,player.y]);
  let path=findPath(scene,start,at);
  // Use only bends that bring the bird closer to its landing. A player
  // waiting by the entrance should never see it run past and double back.
  const bends=fromDog&&scene.companionTrail?.[entrance];
  if(bends&&path.length){
    const via=[path[0]],gap=([x,y])=>Math.hypot(x-at[0],y-at[1]);
    for(const bend of bends){
      if(gap(bend)>=gap(via.at(-1))||!isSegmentWalkable(scene,via.at(-1),bend))break;
      via.push(bend);
    }
    if(via.length>1&&isSegmentWalkable(scene,via.at(-1),at))path=[...via,at];
  }
  // When a change of viewpoint leaves the marked anchor outside the walk
  // mesh, enter at the same proven walkable landing as the player.
  if(!path.length && !meeting)path=findPath(scene,player,at);
  if(!path.length)return null;
  if(meeting && now.rubyOnBox)return {kind:'drop',room:state.room,dropAt:TOWER_BOX.gem,path:[TOWER_BOX.perch,...path]};
  const catchUp=corner&&['tower_southern_desert','west_of_tower'].includes(state.room);
  return {kind:'follow',room:state.room,path,beakItem:carriedByRoadrunner(state),...(catchUp?{catchUp:true}:{})};
}

function deliveryPoint(player,scene,occupied,bird){
  const clear=o=>o&&(Math.abs(o.x-player.x)>=12||o.y>player.y+8||o.y<player.y-43)
    &&(scene.roomId!=='desert_blockhouse'||(
      (o.x<39||o.x>212||o.y>=171)&&(!bird||Math.hypot(o.x-bird.x,o.y-bird.y)>=18)));
  const exitDistance=distanceToPassage(scene);
  // Leave room for the player to approach from either side without
  // brushing the neighbouring passage or clicking its route marker.
  const nearExit=p=>exitDistance([p.x,p.y])<36;
  const preferred=nearbyDrop(player,scene,bird?[...occupied,bird]:occupied);
  if(clear(preferred)&&!nearExit(preferred)&&Math.hypot(preferred.x-player.x,preferred.y-player.y)<24)return preferred;
  // The road can turn between the eight standard drop directions. Search
  // that bend before falling back to the player's exact footprint.
  let fallback;
  for(const r of [19,26,34,43,52,62])for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const at={x:Math.round(player.x+r*Math.cos(a)),y:Math.round(player.y+r*Math.sin(a))};
    if(!clear(at)||occupied.some(o=>Math.hypot(o.x-at.x,o.y-at.y)<17))continue;
    if(exitDistance([at.x,at.y])<21)continue;
    if(!isSegmentWalkable(scene,player,at))continue;
    if(!nearExit(at))return at;
    fallback??=at;
  }
  return fallback||preferred||nearbyDrop(player,scene,occupied)||player;
}
export function rememberCompanionDrops(before,state,scene){
  if(state.room==='underwater')return;
  const requested=fetched(before,state),prior=carriedByRoadrunner(before);
  if(requested||(prior&&state.inRoom(prior)&&(state.chapter==='ranch'||state.room==='base_of_tower'||wallBirdArea(state)||keyRoad(before)||isBirdPage(prior)))){
    // Re-fetching an object changes its position even though its room ID
    // stays the same. Reserve both footprints in this single command.
    const {player,hotspots}=before.visual;
    const bird=hotspots.find(o=>o.id===birdId);
    const occupied=hotspots.filter(o=>o.itemId&&o.itemId!==requested&&state.inRoom(o.itemId));
    const origin=requested&&hotspots.find(o=>o.itemId===requested);
    for(const id of [requested,prior]){
      if(!id||!state.inRoom(id))continue;
      const point=deliveryPoint(player,scene,occupied,bird);
      const key=id==='key_padlock'?'steel_key':id+'_floor';
      const old='ranch_floor_'+state.room+'_'+id;
      for(const axis of ['x','y']){
        state.setCnt(key+'_'+axis+'_'+state.room,Math.round(point[axis]));
        if(keyRoad(state)&&state.cnt(old+'_'+axis))state.setCnt(old+'_'+axis,Math.round(point[axis]));
      }
      occupied.push(point);
      // The old cargo is released before the bird picks up the new one.
      // Keep the original pickup spot clear as well as its final position.
      if(id===requested&&origin&&state.room==='base_of_tower')occupied.push(origin);
    }
    return;
  }
  for(const id of beakItems){
    // Ordinary book drops already have their own layout. Discard the
    // footprint of a previous delivery here when the player puts it down.
    if(isBirdPage(id)&&before.itemLoc[id]!=='roadrunner_beak'){
      if(state.inRoom(id)&&before.itemLoc[id]!==state.room)
        for(const axis of ['x','y'])state.setCnt(id+'_floor_'+axis+'_'+state.room,0);
      continue;
    }
    if(before.itemLoc[id]!==state.itemAt(id) && state.inRoom(id))
      rememberPossessionDrop(before,state,scene,id,id+'_floor',['roadrunner_beak']);
  }
}
export function positionCompanionDrop(state,object){
  const id=object.itemId;
  if(!beakItems.includes(id) || !state.inRoom(id) || state.room==='underwater')return object;
  const placed=positionPossessionDrop(state,object,id+'_floor');
  if(state.room==='base_of_tower'&&(id==='bandage'||id==='ruby')){
    const cloth=id==='bandage';
    const delivered=fromTowerLid(state,id);
    const pair=delivered&&fromTowerLid(state,cloth?'ruby':'bandage')&&state.roomItems().length===2&&!toolOnLid(state);
    const label='一起拾起';
    return {...placed,radius:delivered?22:16,focusPoint:[placed.x,placed.y-(cloth?11:7)],
      ...(delivered?{physicalHint:cloth?'拾起绷带':'拾起红宝石',delivered:true}:{}),
      ...(pair?{alternate:{id:'pair:'+placed.id,kind:'ridge_ground',x:placed.x,y:placed.y,radius:22,
        label,physicalHint:label,focusPoint:[placed.x,placed.y-11],baked:true,actions:[{label,command:'take all'}]}}:{}),
      inspectionHint:cloth?'看地上的绷带':'看地上的红宝石',
      pointerShape:ellipse(placed.x,placed.y-(cloth?3:2),cloth?7:5,cloth?5:4)};
  }
  if(isBirdPage(id)&&placed!==object)
    return {...placed,delivered:true,physicalHint:'拾起'+placed.label,focusPoint:[placed.x,placed.y-9],radius:22};
  if(id!=='ruby' || placed===object)return placed;
  return {...placed,radius:16,pointerShape:ellipse(placed.x,placed.y-2,5,4)};
}
