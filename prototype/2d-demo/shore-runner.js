import {findPath,isBlocked,isSegmentWalkable} from './world.js';
import {carriedByRoadrunner,roadrunnerView} from './roadrunner-story.js';

// A run along the shore is scenery, never an extra turn or a queued event.
// Only whole, safe footprints are saved. The live target and the sprite
// share the same in-between position, including across the mill's shadow.
const trails=new WeakMap();
const bank='south_reservoir';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function shoreRunner(state){
  if(state.room!==bank)return null;
  const trail=trails.get(state);
  if(trail?.turn===state.turns)return trail.pose;
  const x=state.cnt('runner_foot_x_'+bank),y=state.cnt('runner_foot_y_'+bank);
  if(x&&y&&x===state.cnt('runner_shore_left_x')&&y===state.cnt('runner_shore_left_y'))
    return {x,y,pose:'idle',facing:'left'};
  return null;
}

function rememberFeet(state,{x,y},facing){
  state.setCnt('runner_foot_x_'+bank,x);
  state.setCnt('runner_foot_y_'+bank,y);
  // Keep a left-facing bill on the same side after jogging, skipping or
  // reloading. An ordinary arrival elsewhere on the bank has its own pose.
  state.setCnt('runner_shore_left_x',facing==='left'?x:0);
  state.setCnt('runner_shore_left_y',facing==='left'?y:0);
}

function clearStep(scene,p,items){
  const box=scene.companionExclusion;
  return !isBlocked(scene,p.x,p.y)
    && !(box&&p.x>=box.left&&p.x<=box.right&&p.y>=box.top&&p.y<=box.bottom)
    && !items.some(item=>gap(p,item)<19)
    && !Object.values(scene.exitAnchors).some(([x,y])=>gap(p,{x,y})<27);
}

function startTrail(scene,bird,player,targets,bend=null){
  const items=targets.filter(o=>o.itemId);
  const path=findPath(scene,bend||bird,player).map(([x,y])=>({x,y}));
  if(bend){
    if(!path.length||!isSegmentWalkable(scene,bird,bend))return;
    path.unshift(bird);
  }
  // Trim the last stretch of the walk instead of aiming straight across
  // the tank. Keep both the stairs and any possessions clear at rest.
  for(let i=path.length-1;i>0;i--){
    const a=path[i-1],b=path[i],n=Math.ceil(gap(a,b)/4);
    for(let j=n;j>0;j--){
      const p={x:Math.round(a.x+(b.x-a.x)*j/n),y:Math.round(a.y+(b.y-a.y)*j/n)};
      if(gap(p,player)<43||gap(p,bird)<20||!clearStep(scene,p,items))continue;
      return {path:[...path.slice(1,i),p],items,pose:{x:bird.x,y:bird.y,stride:0}};
    }
  }
}

// The swimmer comes up the stone steps. The bird stayed beneath the
// windmill and first comes into view where the northeast road bends.
export function shoreReunion(before,state,scene,player,objects){
  if(before.room!=='edge_reservoir'||state.room!==bank||
      roadrunnerView(before).birdRoom!=='under_windmill'||!roadrunnerView(state).visible)return null;
  const start={x:378,y:114},bend={x:327,y:138};
  const trail=startTrail(scene,start,player,objects,bend);
  if(!trail)return null;
  const path=[start,...trail.path].map(({x,y})=>[x,y]);
  const feet=trail.path.at(-1);
  const facing=feet.x<path.at(-2)[0]?'left':'right';
  trails.delete(state);
  rememberFeet(state,feet,facing);
  return {kind:'follow',room:bank,afterLanding:true,path,facing:'left',beakItem:carriedByRoadrunner(state)};
}

// Called only on the bank. Do not chase a traveller coming back to talk.
export function stepShoreRunner(state,scene,player,previous,dt,moving,tracking,reduced,targets){
  if(state.room!==bank)return;
  if(!roadrunnerView(state).visible){trails.delete(state);return;}
  let trail=trails.get(state);
  if(tracking){
    // A tap on a moving bird fixes the approach on that exact frame.
    if(trail)trail.pose.pose='idle';
    return;
  }
  if(!trail||trail.turn!==state.turns){
    if(!moving)return;
    const x=state.cnt('runner_foot_x_'+bank),y=state.cnt('runner_foot_y_'+bank);
    const feet={x,y};
    if(!x||!y||gap(player,feet)<99||gap(player,feet)<=gap(previous,feet))return;
    const all=targets(),bird=all.find(o=>o.kind==='companion_bird');
    if(!bird||gap(player,bird)<99)return;
    trail=startTrail(scene,bird,player,all);
    if(!trail)return;
    trail.turn=state.turns;
    trails.set(state,trail);
  }
  const {path,pose,items}=trail;
  let travel=reduced?Infinity:dt*146;
  while(path.length&&travel>0){
    const to=path[0],distance=gap(pose,to),step=Math.min(travel,distance);
    if(distance){
      if(Math.abs(to.x-pose.x)>.01)pose.facing=to.x<pose.x?'left':'right';
      pose.x+=(to.x-pose.x)*step/distance;
      pose.y+=(to.y-pose.y)*step/distance;
      pose.stride+=step;
      pose.pose='run';
      travel-=step;
    }
    if(distance===step)path.shift();
  }
  const feet={x:Math.round(pose.x),y:Math.round(pose.y)};
  if(clearStep(scene,feet,items)){
    rememberFeet(state,feet,pose.facing);
    if(gap(feet,player)<34)path.length=0;
  }
  if(!path.length)trails.delete(state);
}
