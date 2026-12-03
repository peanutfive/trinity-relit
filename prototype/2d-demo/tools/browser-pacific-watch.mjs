// Verify the clock with actual T79 pre-door saves, plus a save made on the
// released build before an arrival time was stored. All actions use the UI.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const upstream = process.env.PLAYED_MESA_DIR || join(evidence, 't81-mesa-upstream');
const legacy = process.env.PLAYED_OLD_UPPER || join(evidence,'t79-chasm-browser-final','desktop-pacific-upper-played.json');
const output = process.env.QA_OUTPUT || join(tmpdir(), 'trinity-pacific-watch');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const errors = [], reports = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function replay(name, source, touch, journey) {
  const saved = JSON.parse(await readFile(source, 'utf8')).engine.state;
  const page = await browser.newPage(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 900 } });
  const records = [];
  reports.push({ name, source, before: { room: saved.room, turns: saved.turns, score: saved.score }, records });
  page.on('pageerror', error => errors.push(`${name}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${name}: ${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${name}: ${response.status()} ${response.url()}`); });
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const store = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), VISUAL_SAVE_KEY);
  const tick = ms => page.evaluate(time => window.advanceTime(time), ms);
  const shot = label => page.screenshot({ path: join(output, `${name}-${label}.png`) });
  const press = locator => touch ? locator.tap() : locator.click();
  const tap = selector => press(page.locator(selector));
  const key = code => page.keyboard.press(code);
  async function until(test, description) {
    for (let i = 0; i < 180; i++) {
      const s = await state();
      if (test(s)) return s;
      await tick(75);
    }
    const s = await state();
    throw Error(`${description} · ${s.room} ${s.mode} ${s.lastCommand} ${JSON.stringify(s.pacificWatch)}`);
  }
  async function drain(label) {
    const lines = [];
    for (let i = 0; i < 50; i++) {
      const s = await until(s => !s.processing, '等待游戏反馈');
      if (s.mode === 'dialogue') {
        if (label && !lines.length) await shot(label);
        lines.push(s.dialogue.text);
        await tap('#next');
      } else if (s.narrative.busy) await tick(150);
      else return { s, lines };
    }
    throw Error('没有结束对白');
  }
  async function point(x, y) {
    const box = await page.locator('canvas').boundingBox();
    const position = [box.x + x * box.width / 480, box.y + y * box.height / 288];
    if (touch) await page.touchscreen.tap(...position);
    else await page.mouse.click(...position);
  }
  async function pause() {
    const before = await state();
    if (!touch) await key('Escape');
    else {
      const box = await page.locator('canvas').boundingBox();
      const session = await page.context().newCDPSession(page);
      try {
        await session.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
        const touches = [.35,.65].map((ratio, id) => ({ id, x: box.x + box.width * ratio, y: box.y + box.height * .55 }));
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally { await session.detach(); }
    }
    const s = await until(s => s.mode === 'paused', '打开暂停菜单');
    assert.equal(s.turns, before.turns);
  }
  async function action(command, gesture, { moves = 1, room, reply, picture } = {}) {
    const before = await state();
    await gesture();
    await until(s => !s.processing && s.lastCommand === command && (s.mode === 'dialogue' || s.turns > before.turns || s.room !== before.room), command);
    const { s, lines } = await drain(picture);
    assert.equal(s.turns, before.turns + moves, command);
    assert.equal(s.room, room ?? before.room, command);
    assert.equal(s.score, before.score, command);
    if (room) assert.equal(s.navigation.arrival?.fromRoom, before.room);
    if (reply) assert.match(lines.join(' '), reply, command);
    const oldWatch = before.pacificWatch, watch = s.pacificWatch;
    if (oldWatch?.kind === 'time' && watch?.kind === 'time') assert.equal(watch.seconds, oldWatch.seconds + 15 * moves, command);
    records.push({ command, from: before.room, to: s.room, turns: s.turns, delta: moves, watch, lines });
    return s;
  }
  async function menuCommand(id, binding) {
    if (!touch) await key(binding);
    else { await pause(); await tap('#menu-' + id); }
  }
  const time = (reply, picture) => action('time', () => menuCommand('time','t'), { moves: 0, reply, picture });
  const wait = () => action('wait', () => menuCommand('wait','r'), { moves: 4 });
  async function bag() {
    const before = await state();
    if (touch) { await pause(); await tap('#menu-bag'); }
    else await key('i');
    assert.equal((await state()).turns, before.turns, '浏览背包不耗回合');
  }
  async function selectWatch() {
    const before = await state();
    await bag();
    await press(page.getByRole('button', { name: '手表', exact: true }));
    const selected = await state();
    assert.equal(selected.heldItem, 'watch');
    assert.equal(selected.turns, before.turns);
  }
  async function bagAction(id, command, reply) {
    if ((await state()).heldItem !== 'watch') await selectWatch();
    await bag();
    return action(command, () => tap(id === 'drop' ? '#inventory-drop' : '#inventory-watch-' + id), { reply });
  }
  async function watchOnGround() {
    const target = (await state()).objects.find(o => o.itemId === 'watch');
    assert.ok(target, '场景中有落地手表');
    await point(...pointerCenter(target));
  }
  async function reload() {
    const before = await state();
    await page.reload();
    await tap('#continue-save');
    await until(s => s.room === before.room && !s.processing && s.mode !== 'title', '恢复腕表进度');
    const { s } = await drain();
    for (const field of ['turns','score','inventory','pacificWatch']) assert.deepEqual(s[field], before[field]);
    records.push({ reload: s.room, turns: s.turns, watch: s.pacificWatch });
    return s;
  }
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).art === 'loaded');
    await tap('#start'); await drain(); await pause();
    await press(page.getByRole('tab', { name: '探索进度' }));
    await page.locator('#save-file').setInputFiles(source);
    await until(s => s.room === saved.room && !s.processing && s.mode !== 'paused', '导入真实进度');
    const { s: initial } = await drain();
    assert.equal(initial.turns, saved.turns);
    assert.equal(initial.score, saved.score);
    await journey({ saved, initial, touch, state, store, tick, shot, tap, point, action, time, wait, bag,
      selectWatch, bagAction, watchOnGround, reload });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } catch (error) {
    records.push({ failure: error.message, state: await state().catch(() => null) });
    await shot('failure').catch(() => {});
    throw error;
  } finally { await page.close(); }
}

async function modern(qa) {
  const { initial, touch, state, store, tick, tap, point, action, time, wait, bag, selectWatch, bagAction, watchOnGround, reload } = qa;
  const dawn = /4:52:15/;
  const flashing = /闪烁|flashing/i;
  const pocket = /从口袋里拿出来|pocket first/i;
  const absent = /看不到能报时的钟表|clocks visible/i;
  assert.equal(initial.room,'wabe_mesa');
  assert.equal(initial.pacificWatch.kind,'flashing');
  await time(flashing,'mesa-clock-flashing');
  if (touch) {
    await selectWatch();
    await action('examine watch', () => tap('#held-item'), { reply: flashing });
  }
  const landed = await action('in', () => point(221,90), { room: 'scaffold' });
  assert.equal(landed.pacificWatch.seconds,17535);
  assert.equal(landed.pacificWatch.estimated,false);
  assert.equal((await store()).engine.state.counters.pacific_watch_arrival_turn,landed.turns);
  await time(dawn,'first-island-time');
  await selectWatch();
  const seen = await action('examine watch', () => tap('#held-item'), { reply:dawn });
  assert.equal(seen.pacificWatch.display, '4:52:30 am');
  await tick(2900);
  await time(/4:52:30/);
  const waited = await wait();
  assert.equal(waited.pacificWatch.display,'4:53:30 am');
  const lower = await action('d', () => point(310,150), { room:'bottom_scaffold' });
  assert.equal(lower.pacificWatch.display,'4:53:45 am');
  await time(/4:53:45/,'bottom-time');
  await reload();
  await time(/4:53:45/);

  await bagAction('remove','remove watch',/摘下|take off/i);
  assert.equal((await store()).engine.state.itemLoc.watch,'inventory');
  await bagAction('pocket','put watch in pocket',/收进.*口袋|in your pocket/i);
  await time(pocket,'pocket-time');
  await reload();
  await bagAction('take','take watch',/从口袋里取出|out of your pocket/i);
  await bagAction('drop','drop watch',/放下|drop/i);
  assert.equal((await store()).engine.state.itemLoc.watch,'bottom_scaffold');
  const onGround = await state();
  await time(new RegExp(onGround.pacificWatch.display.split(' ')[0]),'floor-time');
  await action('u', () => point(234,91), { room:'scaffold' });
  await time(absent,'watch-on-other-floor');
  await action('d', () => point(310,150), { room:'bottom_scaffold' });
  await action('examine watch', watchOnGround);
  await action('take watch', watchOnGround);
  assert.equal((await store()).engine.state.itemLoc.watch,'inventory');
  await bagAction('wear','wear watch',/戴上|put on/i);
  const upper = await action('u', () => point(234,91), { room:'scaffold' });
  assert.equal(upper.mesaDoor.insideOpen, true);
  const returned = await action('enter white door', () => point(163,72), { room:'wabe_mesa', moves:1 });
  assert.equal(returned.mesaDoor.gone,true);
  assert.equal(returned.pacificWatch.kind,'flashing');
  await time(flashing,'returned-mesa-flashing');
}

async function old({ saved, initial, reload, time, wait }) {
  assert.equal(saved.counters.pacific_watch_arrival_turn,undefined);
  assert.equal(initial.room,'scaffold');
  assert.equal(initial.pacificWatch.estimated,true);
  await time(/4:52:15/,'old-arrival-estimated');
  const later = await wait();
  assert.equal(later.pacificWatch.display,'4:53:15 am');
  await reload();
  await time(/4:53:15/,'old-time-retained');
}

try {
  for (const input of ['desktop','touch']) await replay(input,join(upstream,`${input}-mesa-before-door-played.json`),input==='touch',modern);
  await replay('old-modern-save',legacy,false,old);
  assert.deepEqual(errors, []);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS ' + reports.map(r => `${r.name} ${r.records.length}`).join(' / '));
} catch (error) {
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
} finally { await browser.close(); }
