import { actorHitShape } from './actor-layout.js';
import { closestOnSegment, pointInPolygon } from './world.js';

const directions = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
// Measured in world pixels, with a little pointer tolerance around the artwork.
// Interaction reach is independent: a small sprite must not create a large,
// invisible clickable patch, and a distant landmark can still be observed.
const silhouettes = {
  ball: [7, 7, -5], ruby: [6, 6, -4], gem: [6, 6, -4],
  paper_boat: [10, 6, -3.5], paper_bird: [11, 8, -5.5], paper: [11, 8, -5.5],
  gnomon: [9, 7, -5], bag: [9, 8, -6], splinter: [14, 10, -8],
  headphones: [3.5, 3.5, 0], dish: [5, 3, -1.5],
  sign: [10, 19, -17], umbrella: [9, 16, -13], umbrella_tree: [19, 14, -.5],
  pram: [24, 19, -13], door: [15, 25, -23],
};

export function isInteractive(object) {
  return object?.visual !== false && !object?.visualOnly && object?.radius > 0
    && object.actions?.some(action => typeof action.command === 'string' && action.command.length > 0);
}

export function withinReach(player, object, inset = 0) {
  return isInteractive(object) && Math.hypot(player.x - object.x, player.y - object.y) < object.radius - inset;
}

export function nearbyTarget(objects, player) {
  const [fx, fy] = directions[player.face] || directions.down;
  const candidates=objects.filter(object => !object.pointerOnly && withinReach(player, object)).map(object => {
    // Distance measures the walkable approach. A raised object can sit
    // beside that point, so check facing against its visible side.
    const distance=Math.hypot(object.x-player.x,object.y-player.y);
    const [x,y]=object.faceAt??[object.x,object.y];
    const dx=x-player.x,dy=y-player.y,length=object.faceAt?Math.hypot(dx,dy):distance;
    const alignment=length>.001?(dx*fx+dy*fy)/length:1;
    return { object, distance, alignment, score: distance + (1 - alignment) * 12 };
  });
  // A projected stretch of asphalt passes right through several fixed
  // viewpoints. Keep F on a viewpoint while standing at its approach.
  const atViewpoint=candidates.some(hit=>hit.object.kind==='desert_landmark' &&
    !hit.object.approachSpan && hit.distance<=8);
  const forward=candidates.filter(hit => !(atViewpoint && hit.object.approachSpan) &&
    (hit.distance <= (hit.object.closeReach??8) || hit.alignment >= .1))
    .sort((a, b) => a.score - b.score || a.object.id.localeCompare(b.object.id))[0]?.object;
  // On a diagonal path a follower can stand at the traveller's elbow.
  // Never take priority over a facing target or reach behind the player.
  return forward??candidates.find(hit=>hit.object.kind==='companion_bird'&&hit.distance<=14&&hit.alignment>=-.15)?.object;
}

export function pointerTarget(objects, point, { padding = 0 } = {}) {
  if (padding > 0) {
    // Touch tolerance helps on bare ground between props. A finger already
    // on the artwork should select that prop, even beside a high-priority one.
    const direct = pointerTarget(objects, point);
    // Broad scenery such as the lake must not consume the touch margin
    // around a small foreground object like the floating door.
    if (direct && !direct.pointerShape?.backdrop) return direct;
  }
  const hits = [];
  let nearLeaf, nearestEdge = Infinity;
  for (const object of objects.filter(isInteractive)) {
    const custom = object.pointerShape;
    let shape = custom || actorHitShape(object), priority = custom?.priority ?? 1;
    if (!shape) {
      const [rx, ry, offset] = object.kind === 'umbrella' && (object.visualOptions?.open || object.open)
        ? [18, 14, -11] : silhouettes[object.kind] || [20, 20, -10];
      shape = { x: object.x, y: object.y + offset, rx, ry };
      // A dish/headphone/loose prop may overlap its owner or a larger landmark.
      priority = object.itemId || ['headphones', 'dish'].includes(object.kind) ? 2 : 0;
    }
    if(padding>0 && shape.touchBottom!=null && point.y>shape.touchBottom)continue;
    const polygons=shape.kind==='polygons'?shape.polygons:shape.kind==='polygon'?[shape.points]:null;
    const extra=Math.min(padding,shape.maxPadding??padding);
    const distance = polygons ? (polygons.some(polygon=>pointInPolygon(point.x,point.y,polygon))?0:Infinity)
      : ((point.x - shape.x) / (shape.rx + extra)) ** 2 + ((point.y - shape.y) / (shape.ry + extra)) ** 2;
    if(polygons && distance===Infinity && padding>0 && shape.touchPadding){
      const tolerance=Math.min(padding,shape.touchPadding);
      for(const polygon of polygons)for(let i=0;i<polygon.length;i++){
        const nearest=closestOnSegment(point,polygon[i],polygon[(i+1)%polygon.length]);
        const gap=Math.hypot(nearest.x-point.x,nearest.y-point.y);
        if(gap<=tolerance && gap<nearestEdge){nearLeaf=object;nearestEdge=gap;}
      }
    }
    if (!Number.isFinite(distance) || distance > 1) continue;
    if (shape.kind === 'annulus' && ((point.x - shape.x) / Math.max(.01, shape.innerRx - padding)) ** 2
      + ((point.y - shape.y) / Math.max(.01, shape.innerRy - padding)) ** 2 < 1) continue;
    hits.push({ object, priority, distance });
  }
  return hits.sort((a, b) => b.priority - a.priority || a.distance - b.distance || b.object.y - a.object.y)[0]?.object ?? nearLeaf;
}
