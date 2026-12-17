import { ITEMS } from './exploration-items.js';
import { LOGICAL_SIZE, isSegmentWalkable } from './world.js';
import {usesTrailGround} from './mountain-optics.js';

const interiors = new Set(['kitchen', 'se_room', 'nw_room', 'spare_room', 'bedroom', 'bathroom', 'hallway', 'icehouse','assembly_room','closet','edge_reservoir']);
const possessions = new Set(['inventory', 'pocket', 'worn']);
const catalogue = Object.keys(ITEMS);
const direction = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };

// Older saves have item locations but no coordinates. Reserve one stable spot
// per item in the original display area of each room.
function legacyFloorPoint(id, [baseX, baseY], room) {
  const index = catalogue.indexOf(id);
  // Old foothill saves have no coordinates. Spread the contents of a
  // typical landing pack around the bird's former resting spot.
  if(usesTrailGround(room)){
    const point={binoculars:[180,195],splinter:[192,245],paper_bird:[252,245],
      spade:[119,209],ruby:[285,228],bandage:[132,245],screwdriver:[166,252]}[id];
    if(point)return {x:point[0],y:point[1]};
  }
  // A full-size room's fallback grid would put restored items beyond the
  // walls of the closet. Keep each slot on the boards, clear of the sill.
  if(room==='closet')return {x:201+(index%10)*8,y:170+Math.floor(index/10)*7};
  return { x: baseX + (index % 7 - 3) * 18, y: baseY + (Math.floor(index / 7) - 2) * 16 };
}

export function indoorFloorPoint(state, id, anchor) {
  if (!interiors.has(state.room)&&!usesTrailGround(state.room)) return null;
  const key = `ranch_floor_${state.room}_${id}`;
  const x = state.cnt(key + '_x'), y = state.cnt(key + '_y');
  if (x > 0 && x < LOGICAL_SIZE.width && y > 0 && y < LOGICAL_SIZE.height) return { x, y };
  return legacyFloorPoint(id, anchor,state.room);
}

// Floor sprites are anchored by their feet. A roadrunner's head is above
// and to the side of that point, so a circular floor radius misses it.
function overlapsFloorItem(x,y,other,gap=17){
  if(other.kind==='companion_bird')return Math.abs(x-other.x)<25&&Math.abs(y-other.y)<19;
  return Math.hypot(x-other.x,y-other.y)<gap;
}

export function nearbyDrop(player, scene, occupied,keepVisible=false) {
  const [dx, dy] = direction[player.face] || direction.down;
  const exits = Object.values(scene.exitAnchors || {});
  // Start in front of the player, then try both sides and finally behind them.
  for (const radius of [19, 34, 51, 69]) {
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const angle = turn * Math.PI / 4;
      const x = Math.round(player.x + radius * (dx * Math.cos(angle) - dy * Math.sin(angle)));
      const y = Math.round(player.y + radius * (dx * Math.sin(angle) + dy * Math.cos(angle)));
      // A valid floor point can still be hidden by the traveller's coat.
      if(keepVisible&&y<=player.y+2&&y>=player.y-60&&Math.abs(x-player.x)<18)continue;
      if (occupied.some(other=>overlapsFloorItem(x,y,other)))continue;
      if (exits.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < 21)) continue;
      if (isSegmentWalkable(scene, player, { x, y })) return { x, y };
    }
  }
  return null;
}

export function rememberIndoorDrops(before, state, scene) {
  const slope=usesTrailGround(state.room);
  if ((!slope&&!interiors.has(state.room)) || before.room !== state.room) return;
  const revealed=state.room==='assembly_room'&&state.hasFlag('assembly_paper_lifted')&&!before.flags?.includes('assembly_paper_lifted');
  const dropped = state.roomItems().filter(id => Object.hasOwn(ITEMS, id) &&
    (possessions.has(before.itemLoc[id]) || revealed&&id==='screwdriver'));
  if (!dropped.length) return;
  const occupied = before.visual.hotspots.filter(object =>
    object.kind==='companion_bird'||(slope&&!object.itemId)||(before.itemLoc[object.itemId] === state.room && state.inRoom(object.itemId)));
  for (const id of dropped) {
    const key = `ranch_floor_${state.room}_${id}`;
    let point = nearbyDrop(before.visual.player, scene, occupied,true);
    if (!point) {
      const oldSpots = catalogue.map(candidate => legacyFloorPoint(candidate, scene.looseAnchor,state.room));
      point = oldSpots.find(p => occupied.every(other=>!overlapsFloorItem(p.x,p.y,other,15)))
        || legacyFloorPoint(id, scene.looseAnchor,state.room);
    }
    state.setCnt(key + '_x', point.x);
    state.setCnt(key + '_y', point.y);
    occupied.push(point);
  }
}
