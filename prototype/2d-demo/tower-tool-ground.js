import {nearbyDrop} from './ranch-floor-items.js';
import {TOWER_BOX} from './roadrunner-layout.js';
import {LOGICAL_SIZE,nearestWalkable} from './world.js';

const room='base_of_tower',tool='screwdriver';
const key='screwdriver_floor_';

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

function savedPoint(state){
  const x=state.cnt(key+'x_'+room),y=state.cnt(key+'y_'+room);
  return x>0&&x<LOGICAL_SIZE.width&&y>0&&y<LOGICAL_SIZE.height?{x,y}:null;
}

export function rememberTowerTool(before,state,scene){
  if(before.room!==room||state.room!==room||!state.inRoom(tool))return;
  let point;
  if(before.itemLoc[tool]===room){
    if(savedPoint(state))return;
    // Pin the original visible slot before a neighbour's pickup rearranges
    // the old ground-items list. Loading an untouched save never moves it.
    point=before.visual.hotspots.find(o=>o.itemId===tool);
  }else if(before.itemLoc[tool]==='inventory'){
    point=landingBeside(before.visual.player,before.visual.hotspots,scene);
  }
  if(!point)return;
  state.setCnt(key+'x_'+room,point.x);
  state.setCnt(key+'y_'+room,point.y);
}

export function positionTowerTool(state,object){
  if(state.room!==room||object.itemId!==tool||!state.inRoom(tool))return object;
  const {x,y}=savedPoint(state)??object;
  // In older saves the existing loose-item slot is already visible. Use that
  // same spot for the sprite, reach, and magnified and normal pointer picks.
  return {...object,x,y,depthY:y,drawAt:[x,y],radius:23,closeReach:20,physicalHint:'捡起螺丝刀',
    pointerShape:{kind:'polygon',x,y:y-2,priority:4,touchPadding:6,
      points:[[x-8,y],[x-6,y-2],[x+6,y-7],[x+8,y-5],[x+1,y-1],[x-4,y+4],[x-7,y+3]]}};
}
