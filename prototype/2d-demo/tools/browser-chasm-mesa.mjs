// Both fixtures come from ordinary browser input. --record-legacy uses the old
// build (38564e7) to cross by its original 2D route and preserve a real save.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter, setIslandDial } from './browser-islet-route.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const played = touch => process.env.PLAYED_WATERFALL_RETURN || join(evidence, 't79-orbit-upstream',
  (touch ? 'touch-window-seven' : 'desktop-window-six') + '-waterfall-returned-played.json');
const legacy = process.env.LEGACY_PACIFIC_SAVE || join(evidence, 't79-pacific-legacy', 'legacy-scaffold-played.json');
const output = process.env.QA_OUTPUT || join(tmpdir(), 'trinity-chasm-mesa');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const errors = [], reports = [];
const oak = 'chasms_brink:oak';
const farMushroom = 'chasms_brink:toadstool';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function replay(name, file, touch, journey) {
  const saved = JSON.parse(await readFile(file, 'utf8')).engine.state;
  const page = await browser.newPage(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 900 } });
  const records = [];
  reports.push({ name, file, start: { room: saved.room, score: saved.score, turns: saved.turns }, records });
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${name}: ${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${name}: ${response.status()} ${response.url()}`); });
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const tick = ms => page.evaluate(time => window.advanceTime(time), ms);
  const pack = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), VISUAL_SAVE_KEY);
  const snapshot = label => page.screenshot({ path: join(output, `${name}-${label}.png`) });
  const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const key = code => page.keyboard.press(code);
  const object = (s, id) => s.objects.find(item => item.id === id);
  const feet = s => [s.player.x, s.player.y];
  async function until(test, label) {
    for (let i = 0; i < 210; i++) {
      const s = await state();
      if (test(s)) return s;
      await tick(70);
    }
    const s = await state();
    throw Error(`${label} · ${s.room} ${s.mode} ${s.lastCommand} (${feet(s)})`);
  }
  async function drain() {
    const dialogue = [];
    for (let i = 0; i < 60; i++) {
      const s = await until(s => !s.processing, '等待场景反馈');
      if (s.mode === 'dialogue') {
        dialogue.push(s.dialogue.text);
        await press('#next');
      } else if (s.narrative.busy) await tick(150);
      else return { s, dialogue };
    }
    throw Error('对白无法收起');
  }
  async function click([x, y]) {
    const box = await page.locator('canvas').boundingBox();
    const point = [box.x + x * box.width / 480, box.y + y * box.height / 288];
    if (touch) await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  }
  async function act(command, action, { to, turns = 1, points = 0 } = {}) {
    const before = await state();
    await action();
    await until(s => !s.processing && (s.room !== before.room || s.mode === 'dialogue' || s.lastCommand === command && s.turns > before.turns), command);
    const { s, dialogue } = await drain();
    assert.equal(s.lastCommand, command);
    assert.equal(s.room, to ?? before.room, command);
    assert.equal(s.turns, before.turns + turns, command);
    assert.equal(s.score, before.score + points, command);
    assert.equal(s.dead, false);
    if (to) assert.equal(s.navigation.arrival?.fromRoom, before.room, command);
    records.push({ command, from: before.room, to: s.room, turns: s.turns, score: s.score, feet: feet(s), dialogue });
    return s;
  }
  async function tap(id) {
    const target = object(await state(), id);
    assert.ok(target, `缺少触点 ${id}`);
    await click(target.pointerShape ? pointerCenter(target) : [target.x, target.y - 5]);
  }
  async function walkGround(point) {
    const before = await state();
    await click(point);
    const s = await until(s => !s.processing && !s.navigation.path.length, '步行 ' + point);
    assert.equal(s.room, before.room, '在本房沿地面走动');
    assert.equal(s.turns, before.turns, '房间内走动不推进回合');
    assert.ok(Math.hypot(s.player.x - point[0], s.player.y - point[1]) <= 8,
      `没有走到画面道路 ${point}：到达 ${feet(s)}`);
    return s;
  }
  async function road(dir, to, options) {
    const s = await state();
    const exit = s.exits.find(exit => exit.dir === dir && exit.target === to && !exit.locked);
    assert.ok(exit, `${s.room} ${dir} → ${to}`);
    await tick(550);
    return act(dir, () => click([exit.x, exit.y]), { to, ...options });
  }
  async function passage(id, command, to) {
    const before = await state();
    const target = object(before, id);
    assert.ok(target, `缺少通道 ${id}`);
    if (target.actions[0].command !== command && !before.observed.includes(id)) {
      await act(target.actions[0].command, () => tap(id));
    }
    return act(command, () => tap(id), { to });
  }
  async function dial(symbol) {
    await setIslandDial({ state, tap: (point, command) => act(command, () => click(point)) }, symbol);
  }
  async function pause() {
    const before = await state();
    if (touch) {
      const box = await page.locator('canvas').boundingBox();
      const input = await page.context().newCDPSession(page);
      try {
        await input.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
        await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
          { x: box.x + box.width * .38, y: box.y + box.height * .55, id: 0 },
          { x: box.x + box.width * .62, y: box.y + box.height * .55, id: 1 },
        ] });
        await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally { await input.detach(); }
    } else await key('Escape');
    const menu = await until(s => s.mode === 'paused', '打开菜单');
    assert.equal(menu.turns, before.turns);
  }
  async function holdAxe() {
    const before = await state();
    if (touch) {
      await pause();
      await press('#menu-bag');
    } else await key('i');
    const axe = page.getByRole('button', { name: '斧头', exact: true });
    if (touch) await axe.tap();
    else await axe.click();
    const held = await state();
    assert.equal(held.heldItem, 'axe');
    assert.equal(held.turns, before.turns);
  }
  async function exportPlayed(label) {
    const snapshot = await pack();
    assert.equal(snapshot.engine.state.room, (await state()).room);
    await writeFile(join(output, `${label}-played.json`), JSON.stringify(snapshot, null, 2));
  }
  async function reload(label) {
    const before = await state();
    await page.reload();
    await press('#continue-save');
    await until(s => s.room === before.room && s.mode !== 'title' && !s.processing, '续玩 ' + label);
    const { s } = await drain();
    for (const key of ['room', 'turns', 'score', 'inventory', 'chasmBridge', 'mesaDoor']) assert.deepEqual(s[key], before[key], label);
    records.push({ reload: label, room: s.room, score: s.score, turns: s.turns, feet: feet(s) });
    return s;
  }
  async function importPlayed() {
    await page.goto(url);
    await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).art === 'loaded');
    await press('#start'); await drain();
    await pause();
    const progress = page.getByRole('tab', { name: '探索进度' });
    if (touch) await progress.tap(); else await progress.click();
    await page.locator('#save-file').setInputFiles(file);
    await until(s => s.room === saved.room && s.mode !== 'paused' && !s.processing, '导入真实存档');
    const { s } = await drain();
    assert.equal(s.turns, saved.turns);
    assert.equal(s.score, saved.score);
    return s;
  }

  try {
    const initial = await importPlayed();
    await journey({ initial, records, page, touch, state, tick, pack, snapshot, press, key, object, feet, until,
      drain, click, act, tap, walkGround, road, passage, dial, pause, holdAxe, exportPlayed, reload });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } catch (error) {
    records.push({ failure: error.message, state: await state().catch(() => null) });
    await snapshot('failure').catch(() => {});
    throw error;
  } finally { await page.close(); }
}

async function recordOldPacific({ initial, road, passage, dial, act, click, exportPlayed }) {
  assert.equal(initial.room, 'waterfall');
  await road('e', 'south_bog');
  await road('e', 'bottom_of_stairs');
  await passage('bottom_of_stairs:stairs', 'u', 'vertex');
  await dial(4);
  await passage('vertex:stairs', 'd', 'bottom_of_stairs');
  await road('w', 'south_bog');
  await road('ne', 'chasms_brink');
  await act('examine toadstool', () => click([276, 29]));
  await act('in', () => click([276, 29]), { to: 'mesa' });
  await exportPlayed('legacy-mesa');
  await act('s', () => click([223, 91]), { to: 'scaffold' });
  await exportPlayed('legacy-scaffold');
}

async function acquireAxe({ initial, touch, road, passage, dial, act, tap, snapshot, reload }) {
  assert.equal(initial.room, 'waterfall');
  assert.ok(initial.inventory.includes('splinter') && !initial.inventory.includes('axe'));
  assert.ok(initial.flags.includes('waterfall_door_spent'));
  await road('e', 'south_bog');
  await road('e', 'bottom_of_stairs');
  if (touch) {
    await passage('bottom_of_stairs:stairs', 'u', 'vertex');
    await dial(4);
    await passage('vertex:stairs', 'd', 'bottom_of_stairs');
  }
  await road('s', 'trellises');
  await road('se', 'arborvitaes_n');
  await road('w', 'arboretum');
  await road('n', 'north_arbor');
  const top = await road('u', 'top_of_arbor');
  assert.equal(top.arborLight, 'splinter');
  await snapshot('axe-in-tree');
  await act('examine axe', () => tap('arbor:item:axe'));
  const taken = await act('take axe', () => tap('arbor:item:axe'), { points: 1 });
  assert.ok(taken.inventory.includes('axe'));
  await reload('axe-retained');
  await road('n', 'north_arbor');
  const garden = await road('d', 'arboretum');
  assert.equal(garden.flipped, initial.flipped);
  await road('e', 'arborvitaes_n');
  await road('nw', 'trellises');
  await road('n', 'bottom_of_stairs');
  await road('w', 'south_bog');
  return road('ne', 'chasms_brink');
}

async function aimOak(qa, direction, { resume = false } = {}) {
  const { state, act, tap, press, until, page, tick, snapshot, reload } = qa;
  await qa.holdAxe();
  const before = await state();
  await tap(oak);
  const cut = await until(s => !s.processing && s.lastCommand === 'cut oak with axe' && s.mode === 'dialogue', '橡树开始摇晃');
  assert.equal(cut.chasmBridge.phase, 'teetering');
  assert.equal(cut.chasmBridge.crossable, false);
  assert.equal(cut.turns, before.turns + 1);
  assert.equal(cut.score, before.score);
  qa.records.push({ command: 'cut oak with axe', room: cut.room, turns: cut.turns, score: cut.score, phase: cut.chasmBridge.phase });
  await tick(350);
  await snapshot('oak-teetering');
  const action = '#oak-push-' + direction;
  if (resume) {
    await qa.drain();
    await reload('teetering-oak');
    const ready = await state();
    assert.equal(ready.turns, cut.turns);
    await tap(oak);
  }
  await until(s => !s.processing && s.mode === 'dialogue', '选择推树方向');
  for (let i = 0; i < 10 && !await page.locator(action).isVisible(); i++) await press('#next');
  assert.ok(await page.locator(action).isVisible());
  assert.equal((await state()).turns, cut.turns, '阅读与恢复不消耗摇晃窗口');
  const pushed = await act('push oak ' + direction, () => press(action), { points: direction === 'north' ? 3 : 0 });
  assert.equal(pushed.chasmBridge.phase, direction === 'north' ? 'bridged' : 'fallen');
  await snapshot('oak-' + pushed.chasmBridge.phase);
  return pushed;
}

async function bridgeNorth(qa) {
  const { touch, page, state, tick, act, walkGround, road, snapshot, feet } = qa;
  for (const point of [[218,132], [229,103], [239,79]]) await walkGround(point);
  await snapshot('actual-feet-on-bridge');
  if (touch) return road('n', 'wabe_mesa');
  await walkGround([247,61]);
  const crossing = await act('n', async () => {
    await page.keyboard.down('w');
    await page.keyboard.down('d');
    try {
      for (let i = 0; i < 15 && (await state()).room === 'chasms_brink'; i++) await tick(20);
    } finally {
      await page.keyboard.up('w');
      await page.keyboard.up('d');
    }
  }, { to: 'wabe_mesa' });
  assert.deepEqual(feet(crossing), [246,152]);
  return crossing;
}

async function bridgeSouth(qa) {
  const { road, state, feet } = qa;
  await road('s', 'chasms_brink');
  const s = await state();
  assert.deepEqual(feet(s), [244,68]);
  assert.equal(s.chasmBridge.phase, 'bridged');
}

async function normalJourney(qa) {
  const { touch, state, act, tap, key, tick, road, passage, dial, pause, press, object, snapshot, reload, exportPlayed, click, walkGround, feet, page, until } = qa;
  const bank = await acquireAxe(qa);
  assert.equal(bank.chasmBridge.phase, 'standing');
  assert.ok(!bank.exits.some(exit => ['wabe_mesa', 'scaffold', 'mesa'].includes(exit.target)));
  await act('examine toadstool', () => tap(farMushroom));
  await snapshot('bank-before-bridge');
  if (!touch) await exportPlayed('desktop-oak-ready');
  await aimOak(qa, 'north', { resume: !touch });
  let mesa = await bridgeNorth(qa);
  assert.equal(mesa.chapter, 'wabe');
  await snapshot(touch ? 'mesa-door-open' : 'mesa-door-closed');

  if (!touch) {
    assert.equal(mesa.mesaDoor.open, false, '第二符号仍可踏过树桥');
    await act('examine white door', () => tap('wabe_mesa:door'));
    assert.ok(!(await state()).exits.some(exit => exit.target === 'scaffold'));
    await bridgeSouth(qa);
    await road('sw', 'south_bog');
    await road('e', 'bottom_of_stairs');
    await passage('bottom_of_stairs:stairs', 'u', 'vertex');
    await dial(4);
    await passage('vertex:stairs', 'd', 'bottom_of_stairs');
    await road('w', 'south_bog');
    await road('ne', 'chasms_brink');
    mesa = await bridgeNorth(qa);
    await snapshot('mesa-door-open');
  }
  assert.equal(mesa.mesaDoor.open, true);
  const active = await reload('bridge-and-open-door');
  await exportPlayed((touch ? 'touch' : 'desktop') + '-mesa-before-door');
  if (touch) { await pause(); await press('#menu-map'); }
  else await key('m');
  const map = await state();
  assert.equal(map.mode, 'map');
  assert.equal(map.map.chapter, 'wabe');
  assert.ok(await page.locator('.map-node[data-room-id="wabe_mesa"]').isVisible());
  assert.ok(await page.locator('[data-from="chasms_brink"][data-to="wabe_mesa"], [data-to="chasms_brink"][data-from="wabe_mesa"]').count());
  await snapshot('bridge-on-map');
  if (touch) await press('.chapter-map-close');
  else await key('m');
  assert.equal((await state()).turns, active.turns);

  let scaffold;
  if (touch) scaffold = await act('in', () => click([221,90]), { to: 'scaffold' });
  else {
    await page.keyboard.down('a');
    await page.keyboard.down('w');
    try {
      for (let frame = 0; frame < 18 && (await state()).nearby !== '白门'; frame++) await tick(30);
    } finally {
      await page.keyboard.up('a');
      await page.keyboard.up('w');
    }
    assert.equal((await state()).nearby, '白门');
    scaffold = await act('in', () => key('f'), { to: 'scaffold' });
  }
  assert.equal(scaffold.chapter, 'pacific');
  assert.equal(scaffold.mesaDoor.modern, true);
  assert.equal(scaffold.mesaDoor.insideOpen, true);
  assert.deepEqual(feet(scaffold), [165,119]);
  assert.ok(scaffold.inventory.includes('axe') && scaffold.inventory.includes('spade'));
  await reload('modern-scaffold');
  await snapshot('scaffold-white-door');
  await exportPlayed((touch ? 'touch' : 'desktop') + '-pacific-upper');
  await walkGround([222,169]);
  const beforeWalls = await state();
  for (const [point, limit] of [[[241,47], s => s.player.y >= 85], [[17,73], s => s.player.y >= 90],
    [[460,73], s => s.player.y >= 90], [[239,264], s => s.player.y <= 215]]) {
    await click(point);
    const bounded = await until(s => !s.processing && !s.navigation.path.length, '地板在铁皮墙前止步 ' + point);
    assert.equal(bounded.room, 'scaffold');
    assert.equal(bounded.turns, beforeWalls.turns);
    assert.ok(limit(bounded), `原旧岔口 ${point} 踩进墙：${feet(bounded)}`);
    qa.records.push({ wall: point, feet: feet(bounded), room: bounded.room, turns: bounded.turns });
  }
  await snapshot('scaffold-enclosed');
  const returned = await act('enter white door', () => click([163,72]), { to: 'wabe_mesa', turns: 1 });
  assert.equal(returned.chapter, 'wabe');
  assert.equal(returned.mesaDoor.gone, true);
  assert.ok(!object(returned, 'wabe_mesa:door'));
  assert.deepEqual(feet(returned), [223,118]);
  await snapshot('mesa-door-gone');
  await reload('mesa-door-gone');
  const inspected = await act('examine toadstool', () => tap('wabe_mesa:mushroom'));
  assert.ok(!inspected.exits.some(exit => exit.target === 'scaffold'));
  await bridgeSouth(qa);
  await snapshot('bank-after-return');
}

async function wrongWay(qa) {
  const { initial, page, state, tick, walkGround, reload, snapshot } = qa;
  assert.equal(initial.chasmBridge.phase, 'standing');
  await aimOak(qa, 'south');
  const fallen = await reload('wrong-way-felled-oak');
  assert.equal(fallen.chasmBridge.crossable, false);
  assert.ok(!fallen.exits.some(exit => exit.target === 'wabe_mesa'));
  await walkGround([219,137]);
  await page.keyboard.down('w');
  await tick(700);
  await page.keyboard.up('w');
  const blocked = await state();
  assert.equal(blocked.room, 'chasms_brink');
  assert.equal(blocked.turns, fallen.turns);
  assert.ok(blocked.player.y > 119, '倒向本岸的树不能提供过渊地面');
  await snapshot('fallen-tree-no-crossing');
}

async function resumeOldPacific({ initial, reload, act, click, snapshot }) {
  assert.equal(initial.room, 'scaffold');
  assert.ok(initial.flags.includes('wabe_to_pacific_used'));
  assert.equal(initial.mesaDoor?.modern, false);
  await reload('old-scaffold');
  const mesa = await act('u', () => click([163, 70]), { to: 'mesa' });
  assert.equal(mesa.chapter, 'pacific');
  await snapshot('old-mesa');
  const again = await act('s', () => click([223, 91]), { to: 'scaffold' });
  assert.equal(again.mesaDoor?.modern, false);
  await snapshot('old-scaffold');
}

try {
  if (process.argv.includes('--record-legacy')) await replay('legacy-creation', played(false), false, recordOldPacific);
  else if (process.argv.includes('--axe-only')) await replay('desktop-axe', played(false), false, acquireAxe);
  else if (process.argv.includes('--legacy-only')) await replay('legacy-scaffold', legacy, false, resumeOldPacific);
  else {
    await replay('desktop', played(false), false, normalJourney);
    if (!process.argv.includes('--desktop-only')) {
      await replay('touch', played(true), true, normalJourney);
      await replay('wrong-way', join(output, 'desktop-oak-ready-played.json'), false, wrongWay);
      await replay('legacy-scaffold', legacy, false, resumeOldPacific);
    }
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'result.json'), JSON.stringify({ pass: true, reports, errors }, null, 2));
  console.log(`PASS ${reports.map(report => `${report.name} ${report.records.length}`).join(' / ')}`);
} catch (error) {
  await writeFile(join(output, 'failure.json'), JSON.stringify({ message: error.message, reports, errors }, null, 2));
  throw error;
} finally { await browser.close(); }
