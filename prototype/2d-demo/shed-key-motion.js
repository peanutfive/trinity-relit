import {isSegmentWalkable} from './world.js';
import {steelKey} from './shed-key.js';

const shed='tower_roadside_shed';
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const easeIn=(t,a,b)=>ease(clamp((t-a)/(b-a)));

export function placeShedKey(before,s,scene){
  if(s.room!==shed||!s.inRoom(steelKey)||[shed,'roadrunner_beak'].includes(before.itemLoc[steelKey]))return;
  const {player,hotspots}=before.visual;
  // Keep both the key and the resting bird on the near shoulder, out of
  // the traveller's silhouette, with distinct targets for the next F.
  const initial=!before.flags.includes('shelter_key_delivered');
  const parcel=initial && hotspots.find(o=>o.kind==='companion_bird')?.visualOptions?.beakItem;
  const both=parcel && s.inRoom(parcel);
  const offsets=both?[-16,16,-23,23,-30,30]:[-19,19,-26,26];
  for(const dx of offsets)for(const dy of [5,10,-5,0,18]){
    const key={x:Math.round(player.x+dx),y:Math.round(player.y+dy)};
    const perch={x:key.x+Math.sign(dx)*24,y:key.y};
    if(!isSegmentWalkable(scene,player,key)||initial&&!isSegmentWalkable(scene,key,perch))continue;
    if(hotspots.some(o=>(o.itemId||!initial&&o.kind==='companion_bird')&&Math.hypot(key.x-o.x,key.y-o.y)<16))continue;
    if(both){
      // Reserve both positions in one pass. A late placement of the key
      // must not cover the earlier drop or slide it after a save.
      const floor=[[-dx,6],[-dx,15],[0,19],[dx,26],[-dx,28]]
        .map(([x,y])=>({x:Math.round(player.x+x),y:Math.round(player.y+y)}))
        .find(p=>isSegmentWalkable(scene,player,p) &&
          [key,perch,...hotspots.filter(o=>o.itemId)].every(o=>Math.hypot(o.x-p.x,o.y-p.y)>=19));
      if(!floor)continue;
      s.setCnt(parcel+'_floor_x_'+shed,floor.x);
      s.setCnt(parcel+'_floor_y_'+shed,floor.y);
    }
    s.setCnt('steel_key_x_'+shed,key.x);s.setCnt('steel_key_y_'+shed,key.y);
    if(initial){
      s.setCnt('runner_foot_x_'+shed,perch.x);s.setCnt('runner_foot_y_'+shed,perch.y);
    }
    return;
  }
}
const birdAt=s=>s.visual?.hotspots.find(o=>o.kind==='companion_bird');
export function keyJourney(before,after){
  if(before.room!==shed||after.room!==shed||after.visual?.effects===false||
    before.flags?.includes('shelter_key_delivered')||!after.flags?.includes('shelter_key_delivered'))return null;
  const start=birdAt(before),end=birdAt(after),goal=after.visual.hotspots.find(o=>o.itemId===steelKey);
  if(!start||!end||!goal)return null;
  const side=end.x<goal.x?1:-1;
  const journey={room:shed,kind:'steel',start,end,goal,side,duration:5.8};
  const id=start.visualOptions?.beakItem;
  if(!id)return journey;
  const floor=after.visual.hotspots.find(o=>o.itemId===id);
  if(!floor)return null;
  const [x,y]=floor.drawAt??[floor.x,floor.y];
  const toward=x>=start.x?1:-1;
  const stand={x:x-toward*11.5,y};
  const approach=Math.hypot(stand.x-start.x,stand.y-start.y)/96;
  const release=approach+.54,settle=release+.27,leave=settle+.22;
  journey.burden={id,x,y,stand,toward,approach,release,settle,leave};
  // The lens cuts at 40% and returns at 62%, including for a long walk to
  // the traveller. Leave the original approach to the jeep and door intact.
  journey.duration=(leave+(.4-.09)*journey.duration)/.4;
  return journey;
}

function run(a,b,t,facing){
  const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
  return {x,y,pose:'run',facing: facing??(a.x<b.x?'right':'left'),
    stride:Math.hypot(a.x-b.x,a.y-b.y)*t,scale:.45+.55*clamp((y-125)/28)};
}
// The receding path is part of the painted background. Only the bird
// travels past the jeeps. The player remains on the foreground path.
export function sampleKeyJourney(m,seconds){
  const t=clamp(seconds/m.duration);
  const {start,end,goal,side,burden}=m;
  const facing=side===1?'right':'left';
  const jeep={x:320,y:129},door={x:404,y:128};
  const stand={x:goal.x-side*9,y:goal.y};
  let bird;
  const props=[];
  if(burden&&seconds<burden.leave){
    const {id,x,y,stand,toward,approach,release,settle}=burden;
    const facing=toward>0?'right':'left';
    if(seconds<approach)bird=run(start,stand,easeIn(seconds,0,approach),facing);
    else bird={...stand,pose:'offer',facing,
      bend:easeIn(seconds,approach+.08,release-.1)*(1-easeIn(seconds,release+.1,burden.leave))};
    if(seconds<release)bird.beakItem=id;
    else if(seconds<settle){
      // The lowered bill ends 11.5 pixels ahead and just above the soil.
      const f=clamp((seconds-release)/(settle-release));
      props.push({itemId:id,x,y:y-2.7*(1-f*f),groundY:y,depthY:y+.2,fall:f,paperSide:toward});
    }
    return {bird,props,hiddenItems:seconds<settle?[steelKey,id]:[steelKey]};
  }
  const departure=burden?burden.stand:start;
  const out=burden&&t<.4
    ? .09+.31*(seconds-burden.leave)/(.4*m.duration-burden.leave)
    : t;
  if(out<.09)bird={x:start.x,y:start.y,pose:'gesture',facing:'right',headTilt:.45*Math.sin(out/.09*Math.PI)};
  else if(out<.26)bird=run(departure,jeep,(out-.09)/.17);
  else if(out<.40)bird=run(jeep,door,(out-.26)/.14);
  else if(t<.62)bird=null;
  else if(t<.77){
    const corner={x:stand.x-15,y:132};
    bird=t<.715?run(door,corner,(t-.62)/.095):run(corner,stand,(t-.715)/.055);
  }
  else if(t<.92)bird={...stand,pose:'offer',facing,bend:.32*easeIn(t,.77,.81)};
  else bird=run(stand,end,(t-.92)/.08);
  if(bird){
    if(out>.09&&out<.40)bird.opacity=(1-easeIn(out,.38,.4))*(1-easeIn(out,.23,.25)+easeIn(out,.27,.29));
    if(t>=.62&&t<.84){bird.beakItem=steelKey;bird.opacity=easeIn(t,.62,.64);}
  }
  if(t>=.84&&t<.92){
    const fall=clamp((t-.84)/.08);
    props.push({itemId:steelKey,x:goal.x,y:goal.y-12.5*(1-fall*fall),fall,depthY:goal.y+.2});
  }
  return {bird,props,hiddenItems:t<.92?[steelKey]:[]};
}
