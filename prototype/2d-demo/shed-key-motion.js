import {isSegmentWalkable} from './world.js';
import {steelKey} from './shed-key.js';

const shed='tower_roadside_shed';
const clamp=n=>Math.max(0,Math.min(1,n));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const easeIn=(t,a,b)=>ease(clamp((t-a)/(b-a)));

export function placeShedKey(before,s,scene){
  if(s.room!==shed||!s.inRoom(steelKey)||before.itemLoc[steelKey]===shed)return;
  const {player,hotspots}=before.visual;
  // Keep both the key and the resting bird on the near shoulder, out of
  // the traveller's silhouette, with distinct targets for the next F.
  const initial=!before.flags.includes('shelter_key_delivered');
  for(const dx of [-19,19,-26,26])for(const dy of [5,10,-5,0,18]){
    const key={x:Math.round(player.x+dx),y:Math.round(player.y+dy)};
    const perch={x:key.x+Math.sign(dx)*24,y:key.y};
    if(!isSegmentWalkable(scene,player,key)||initial&&!isSegmentWalkable(scene,key,perch))continue;
    if(hotspots.some(o=>(o.itemId||!initial&&o.kind==='companion_bird')&&Math.hypot(key.x-o.x,key.y-o.y)<16))continue;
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
  return {room:shed,kind:'steel',start,end,goal,side,duration:5.8};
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
  const {start,end,goal,side}=m;
  const facing=side===1?'right':'left';
  const jeep={x:320,y:129},door={x:404,y:128};
  const stand={x:goal.x-side*9,y:goal.y};
  let bird;
  const props=[];
  if(t<.09)bird={x:start.x,y:start.y,pose:'gesture',facing:'right',headTilt:.45*Math.sin(t/.09*Math.PI)};
  else if(t<.26)bird=run(start,jeep,(t-.09)/.17);
  else if(t<.40)bird=run(jeep,door,(t-.26)/.14);
  else if(t<.62)bird=null;
  else if(t<.77){
    const corner={x:stand.x-15,y:132};
    bird=t<.715?run(door,corner,(t-.62)/.095):run(corner,stand,(t-.715)/.055);
  }
  else if(t<.92)bird={...stand,pose:'offer',facing,bend:.32*easeIn(t,.77,.81)};
  else bird=run(stand,end,(t-.92)/.08);
  if(bird){
    if(t>.09&&t<.40)bird.opacity=(1-easeIn(t,.38,.4))*(1-easeIn(t,.23,.25)+easeIn(t,.27,.29));
    if(t>=.62&&t<.84){bird.beakItem=steelKey;bird.opacity=easeIn(t,.62,.64);}
  }
  if(t>=.84&&t<.92){
    const fall=clamp((t-.84)/.08);
    props.push({itemId:steelKey,x:goal.x,y:goal.y-12.5*(1-fall*fall),fall,depthY:goal.y+.2});
  }
  return {bird,props,hiddenItems:t<.92?[steelKey]:[]};
}
