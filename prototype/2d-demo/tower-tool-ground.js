import {nearbyDrop} from './ranch-floor-items.js';
import {TOWER_BOX} from './roadrunner-layout.js';
import {LOGICAL_SIZE,nearestWalkable,isSegmentWalkable} from './world.js';

const room='base_of_tower',tools=['screwdriver','binoculars'];

function occupiedGround(hotspots,scene){
  const occupied=hotspots.filter(o=>o.itemId||o.kind==='companion_bird').map(o=>{
    const [x,y]=o.drawAt??[o.x,o.y];
    return {kind:o.kind,x,y};
  });
  // The interactable approach is in front of the box. Reserve the painted
  // body instead, and the lowest rungs just behind the ladder's entrance.
  const boxY=TOWER_BOX.y-TOWER_BOX.height/2;
  occupied.push({x:TOWER_BOX.x-TOWER_BOX.width/3,y:boxY},
    {x:TOWER_BOX.x+TOWER_BOX.width/3,y:boxY});
  const [x,y]=scene.exitAnchors.u;
  occupied.push({x,y:y-14});
  return occupied;
}

function landingBeside(player,hotspots,scene){
  const occupied=occupiedGround(hotspots,scene);
  let point=nearbyDrop(player,scene,occupied,true);
  if(!point||Math.hypot(point.x-player.x,point.y-player.y)>20){
    // Between a follower and a slanted road mouth a free shoulder can
    // fit between two of the normal eight directions. Try the reach arc
    // before looking farther away or on another branch of the road.
    for(let i=0;i<32;i++){
      const a=Math.PI*i/16;
      const x=Math.round(player.x+18*Math.cos(a)),y=Math.round(player.y+18*Math.sin(a));
      if(y<=player.y+2&&Math.abs(x-player.x)<18)continue;
      if(occupied.some(p=>p.kind==='companion_bird'
        ?Math.abs(x-p.x)<25&&Math.abs(y-p.y)<19:Math.hypot(x-p.x,y-p.y)<17))continue;
      if(Object.values(scene.exitAnchors).some(([u,v])=>Math.hypot(x-u,y-v)<21))continue;
      if(isSegmentWalkable(scene,player,{x,y})){point={x,y};break;}
    }
  }
  if(!point){
    // A loaded narrow road can exhaust the usual straight drops. Find the
    // nearest clear patch without moving another item or burying this one.
    const obstacles=[...(scene.obstacles??[])];
    for(const p of occupied){
      const rx=p.kind==='companion_bird'?25:17,ry=p.kind==='companion_bird'?19:17;
      obstacles.push({x:p.x-rx,y:p.y-ry,w:2*rx,h:2*ry});
    }
    for(const [x,y] of Object.values(scene.exitAnchors))obstacles.push({x:x-21,y:y-21,w:42,h:42});
    obstacles.push({x:player.x-18,y:player.y-60,w:36,h:65});
    point=nearestWalkable({...scene,obstacles},player);
  }
  return point;
}

function savedPoint(state,key){
  const x=state.cnt(key+'x_'+room),y=state.cnt(key+'y_'+room);
  return x>0&&x<LOGICAL_SIZE.width&&y>0&&y<LOGICAL_SIZE.height?{x,y}:null;
}

export function rememberTowerTool(before,state,scene){
  if(before.room!==room||state.room!==room)return;
  for(const tool of tools){
    if(state.inRoom(tool))rememberPoint(before,state,scene,tool);
  }
}

function rememberPoint(before,state,scene,tool){
  const key=tool+'_floor_';
  let point;
  if(before.itemLoc[tool]===room){
    if(savedPoint(state,key))return;
    // Pin the original visible slot before a neighbour's pickup rearranges
    // the old ground-items list. Loading an untouched save never moves it.
    point=before.visual.hotspots.find(o=>o.itemId===tool);
  }else if(['inventory','worn','pocket'].includes(before.itemLoc[tool])){
    point=landingBeside(before.visual.player,before.visual.hotspots,scene);
  }
  if(!point)return;
  state.setCnt(key+'x_'+room,point.x);
  state.setCnt(key+'y_'+room,point.y);
}

export function positionTowerTool(state,object){
  const tool=object.itemId;
  if(state.room!==room||!tools.includes(tool)||!state.inRoom(tool))return object;
  const {x,y}=savedPoint(state,tool+'_floor_')??object;
  // In older saves the existing loose-item slot is already visible. Use that
  // same spot for the sprite, reach, and magnified and normal pointer picks.
  const spot={...object,x,y,depthY:y,drawAt:[x,y],radius:23,closeReach:20};
  if(tool==='binoculars')return {...spot,physicalHint:'捡起望远镜',
    pointerShape:{kind:'ellipse',x,y:y-5.5,rx:7,ry:6,priority:4,touchPadding:5}};
  return {...spot,physicalHint:'捡起螺丝刀',
    pointerShape:{kind:'polygon',x,y:y-2,priority:4,touchPadding:6,
      points:[[x-8,y],[x-6,y-2],[x+6,y-7],[x+8,y-5],[x+1,y-1],[x-4,y+4],[x-7,y+3]]}};
}
