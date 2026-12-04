import assert from 'node:assert/strict';
import {pointerTarget} from '../interaction-targets.js';

// A route marker or the travelling bird can cover a road sample. Use normal
// movement keys there so the benchmark walks to the same painted point.
export async function walkCoveredPoint({state,tick,keyboard},before,x,y) {
  const marker=before.routeMarker;
  const sign=marker?.exit && x>=marker.left && x<=marker.left+marker.width
    && y>=marker.top && y<=marker.top+marker.height;
  if(!sign && !pointerTarget(before.objects,{x,y}))return false;
  for(let i=0;i<160;i++) {
    const current=await state();
    assert.equal(current.room,before.room);
    assert.equal(current.turns,before.turns);
    const dx=x-current.player.x, dy=y-current.player.y;
    if(Math.hypot(dx,dy)<=4)return true;
    const keys=[];
    if(Math.abs(dx)>2)keys.push(dx>0?'d':'a');
    if(Math.abs(dy)>2)keys.push(dy>0?'s':'w');
    for(const key of keys)await keyboard.down(key);
    try{await tick(35);}finally{for(const key of keys)await keyboard.up(key);}
  }
  throw Error(before.room+' 无法沿路面走到 '+[x,y]);
}

export function pointerCenter(object) {
  const shape = object?.pointerShape;
  assert.ok(shape,`画面缺少实际触点 ${object?.id}`);
  if (shape.kind==='ellipse') return [shape.x,shape.y];
  assert.equal(shape.kind,'polygon');
  return shape.points.reduce(([x,y],[px,py]) => [x+px/shape.points.length,y+py/shape.points.length],[0,0]);
}

export async function setIslandDial({ state, tap }, symbol) {
  assert.equal((await state()).room,'vertex');
  const lever = (await state()).objects.find(item=>item.id==='vertex:lever');
  assert.ok(lever,'正常渡船路线应先在顶台安装指针，旧档应保留原有拉杆');
  if ((await state()).dialShadow.leverUp) {
    await tap(pointerCenter(lever),'push lever');
  }
  const ring = [286,132];
  if (!(await state()).observed.includes('vertex:ring')) await tap(ring,'examine ring');
  for (let turn = 0; turn < 8; turn++) {
    const current = await state();
    if (current.sundialSymbol===symbol && current.dialShadow.centered && current.dialShadow.symbol===symbol) break;
    await tap(ring,'turn ring');
  }
  const dial = (await state()).dialShadow;
  assert.equal(dial.symbol,symbol);
  assert.equal(dial.leverUp,false);
  assert.ok([5,6].includes(dial.phase),'日晷影尖未停在准位');
}

export const shackPassages = [
  {from:'shack',dir:'w',to:'tower_platform',entrance:'e'},
  {from:'tower_platform',dir:'d',to:'tower_landing',entrance:'u'},
  {from:'tower_landing',dir:'d',to:'base_of_tower',entrance:'u'},
];

export const shackRoads = [...shackPassages.map(({from,to})=>[from,to]),['base_of_tower','shallow_crater']];
