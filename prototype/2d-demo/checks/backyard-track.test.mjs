import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../../js/engine.js';
import { SCENES } from '../scene-manifest.js';
import { getHotspots } from '../interaction-catalog.js';
import { keyboardInteraction } from '../interaction-context.js';
import { nearbyTarget, pointerTarget } from '../interaction-targets.js';
import { createNavigationSceneCache } from '../navigation-scene.js';
import { houseMarkerObstacles } from '../ranch-house-exploration.js';
import { findPath } from '../world.js';

const scene = SCENES.back_yard;
const trackId = 'back_yard:path';
function inYard(open, glasses = false) {
  const state = new GameState();
  state.chapter = 'ranch';
  state.room = 'back_yard';
  if (open) {
    state.setFlag('back_yard_iron_gate_open');
    state.setFlag('back_yard_screen_door_open');
  }
  if (glasses) state.wear('binoculars');
  return state;
}

test('远望铁门外的土径，空手和举镜均可主动点选或按 F，两扇门各自可操作', () => {
  for (const open of [false, true]) for (const glasses of [false, true]) {
    const state = inYard(open, glasses);
    const options = glasses ? { heldItem:'binoculars' } : {};
    const objects = getHotspots(state, options);
    const track = objects.find(object => object.id === trackId);
    const command = glasses ? 'look at path through binoculars' : 'examine path';
    assert.equal(nearbyTarget(objects, {x:84, y:88, face:'up'})?.id, trackId);
    assert.equal(keyboardInteraction(state, track, options).command, command);
    for (const padding of [0, 5]) {
      const pick = (x,y) => pointerTarget(objects, {x,y}, {padding})?.id;
      for (const [x,y] of [[27,15], [46,26], [56,30], [62,32]]) {
        assert.equal(pick(x,y), trackId, '土径 ' + [x,y]);
      }
      for (const [x,y] of [[30,10], [44,34], [57,43]]) {
        assert.notEqual(pick(x,y), trackId, '草缘或门柱 ' + [x,y]);
      }
      assert.equal(pick(88,49), open ? 'back_yard:iron-gate:opening' : 'back_yard:iron-gate');
      assert.equal(pick(409,143), open ? 'back_yard:screen-door:opening' : 'back_yard:screen-door');
    }
    assert.ok(houseMarkerObstacles('back_yard',objects).some(box =>
      box.left <= 56 && box.right >= 56 && box.top <= 30 && box.bottom >= 30));
  }
});

test('院内从铁门到南廊的连续裸地可直接走，三个来向都能在院内抵达观察点', () => {
  const navigation = createNavigationSceneCache();
  for (const open of [false, true]) {
    const state = inYard(open);
    const objects = getHotspots(state);
    const track = objects.find(object => object.id === trackId);
    const obstacles = scene.doorPlacements.flatMap(door =>
      (open ? door.openObstacles : door.closedObstacles) ?? []);
    const ground = navigation(scene, obstacles);
    for (const source of Object.values(scene.sourceArrivals)) {
      assert.deepEqual(findPath(ground,source,track).at(-1), [track.x,track.y]);
    }
    // Include the whole area around the old invisible inspection polygon.
    const walk = [[121,94], [184,137], [162,195], [170,200], [175,205],
      [183,210], [203,213], [237,228], [290,156], [375,156]];
    for (const [index,point] of walk.entries()) {
      const [x,y] = point;
      for (const padding of [0,5]) {
        assert.equal(pointerTarget(objects,{x,y},{padding}), undefined, '院内裸地 ' + point);
      }
      assert.deepEqual(findPath(ground,walk[index-1] ?? scene.spawn,point).at(-1), point);
    }
  }
});
