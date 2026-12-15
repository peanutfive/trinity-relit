import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget, pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {bedroomViewHotspots, drawBedroomMarkDetail} from '../ranch-bedroom-layout.js';
import {SCENES} from '../scene-manifest.js';
import {findPath, isBlocked} from '../world.js';

function stateIn(room) {
  const state = new GameState();
  state.chapter = 'ranch';
  state.room = room;
  return state;
}

test('沿墙、平台和地板的观察脚点，从房间两处入口都走得到', () => {
  for (const [room, arrivals, probes] of [
    ['ne_yard', [[183, 228], [132, 175]], [[350, 40, 'examine stone wall'], [235, 209, 'examine deck']]],
    ['bedroom', [[395, 158], [78, 156]], [[104, 255, 'examine floor']]],
  ]) {
    const state = stateIn(room), objects = getHotspots(state), scene = SCENES[room];
    for (const [x, y, command] of probes) {
      const hit = pointerTarget(objects, {x, y});
      assert.equal(hit.actions[0].command, command);
      assert.equal(nearbyTarget(objects, {...hit, face: 'down'}).id, hit.id);
      assert.equal(keyboardInteraction(state, hit, {}).command, command);
      assert.equal(isBlocked(scene, hit.x, hit.y), false);
      for (const [ax, ay] of arrivals) assert.ok(findPath(scene, {x: ax, y: ay}, hit).length);
    }
  }
  assert.deepEqual(bedroomViewHotspots(stateIn('front_deck')), []);
});

test('木板痕迹、门扇和开放的门槛独立可选，地板和平台中央仍可点地行走', () => {
  for (const room of ['ne_yard', 'bedroom']) {
    const state = stateIn(room);
    for (const open of [false, true]) {
      if (open) state.setFlag('ne_yard_outside_door_open');
      const objects = getHotspots(state);
      const pick = (x, y) => pointerTarget(objects, {x, y}, {padding: 5})?.id;
      if (room === 'bedroom') {
        assert.equal(pick(121, 87), 'bedroom:mattress-mark');
        assert.equal(pick(104, 255), 'bedroom:floor');
        assert.equal(pick(240, 170), undefined);
        assert.equal(pick(open ? 441 : 431, 140), 'bedroom:outside-door');
        if (open) assert.equal(pick(431, 140), 'bedroom:outside-door:opening');
      } else {
        assert.equal(pick(177, 235), undefined);
        assert.equal(pick(open ? 100 : 89, 147), 'ne_yard:outside-door');
        if (open) assert.equal(pick(89, 147), 'ne_yard:outside-door:opening');
      }
    }
  }
});

test('近看按同一幅卧室原画的实际像素截取浅色板缝，竖屏放大且不挡左侧站位和原来的印迹', () => {
  const calls = [];
  const ctx = {save() {}, restore() {}, fillRect() {}, strokeRect() {}, drawImage(...args) { calls.push(args); }};
  assert.equal(drawBedroomMarkDetail(ctx, () => null), false);
  for (const portrait of [false, true]) {
    for (const scale of [1, 3]) {
      const plate = {naturalWidth: 480 * scale, naturalHeight: 288 * scale};
      assert.equal(drawBedroomMarkDetail(ctx, url => {
        assert.equal(url, SCENES.bedroom.background.image);
        return plate;
      }, portrait), true);
      const [source, sx, sy, sw, sh, x, y, w, h] = calls.at(-1);
      assert.equal(source, plate);
      assert.deepEqual([sx, sy, sw, sh], [46, 43, 162, 84].map(v => v * scale));
      assert.ok(x >= 180 && x + w <= 470);
      assert.ok(y > 0 && y + h < 188 && w > 250 && (portrait ? w > 280 : w < 280));
      assert.ok(Math.abs(w / h - sw / sh) < .001);
    }
  }
});
