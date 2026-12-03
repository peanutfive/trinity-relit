// This verifies the modern route from a real T79 arrival at the upper landing.
// It covers stairs and the closed doorway without assuming access to a beach.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const upstream = process.env.PLAYED_PACIFIC_DIR || join(evidence, 't79-chasm-browser-final');
const output = process.env.QA_OUTPUT || join(tmpdir(), 'trinity-pacific-stairs');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const reports = [], errors = [];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });

async function replay(input) {
  const touch = input === 'touch';
  const source = join(upstream, `${input}-pacific-upper-played.json`);
  const saved = JSON.parse(await readFile(source, 'utf8')).engine.state;
  assert.equal(saved.room, 'scaffold');
  assert.ok(saved.flags.includes('mesa_scaffold_crossed'));
  const page = await browser.newPage(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1440, height: 900 } });
  const records = [];
  reports.push({ input, source, records });
  page.on('pageerror', error => errors.push(`${input}: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(`${input}: ${message.text()}`); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${input}: ${response.status()} ${response.url()}`); });
  const read = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const tick = ms => page.evaluate(time => window.advanceTime(time), ms);
  const key = code => page.keyboard.press(code);
  const press = locator => touch ? locator.tap() : locator.click();
  const shot = label => page.screenshot({ path: join(output, `${input}-${label}.png`) });
  async function until(test, description) {
    for (let i = 0; i < 190; i++) {
      const s = await read();
      if (test(s)) return s;
      await tick(75);
    }
    const s = await read();
    throw Error(`${description} · ${s.room} ${s.lastCommand} (${s.player.x},${s.player.y})`);
  }
  async function readPages() {
    const pages = [];
    for (let i = 0; i < 50; i++) {
      const s = await until(s => !s.processing, '等待反馈');
      if (s.mode === 'dialogue') {
        pages.push(s.dialogue.text);
        await press(page.locator('#next'));
      } else if (s.narrative.busy) await tick(150);
      else return { s, pages };
    }
    throw Error('对白未结束');
  }
  async function point(x, y) {
    const box = await page.locator('canvas').boundingBox();
    const position = [box.x + x * box.width / 480, box.y + y * box.height / 288];
    if (touch) await page.touchscreen.tap(...position);
    else await page.mouse.click(...position);
  }
  async function approach(x, y, label) {
    const before = await read();
    await point(x, y);
    const at = await until(s => !s.processing && !s.navigation.path.length, '走近 ' + label);
    assert.equal(at.room, before.room);
    assert.equal(at.turns, before.turns);
    await page.keyboard.down('w');
    await tick(25);
    await page.keyboard.up('w');
    assert.equal((await read()).nearby, label);
  }
  async function act(command, action, target) {
    const before = await read();
    await action();
    await until(s => !s.processing && s.lastCommand === command && s.turns === before.turns + 1, command);
    const { s, pages } = await readPages();
    assert.equal(s.room, target ?? before.room);
    assert.equal(s.score, before.score);
    assert.deepEqual(s.inventory, before.inventory);
    if (target) assert.equal(s.navigation.arrival?.fromRoom, before.room);
    assert.equal(s.mesaDoor.modern, true);
    records.push({ command, from: before.room, to: s.room, feet: [s.player.x, s.player.y], turns: s.turns, score: s.score, pages });
    return { s, pages };
  }

  try {
    await page.goto(url);
    await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).art === 'loaded');
    await press(page.locator('#start')); await readPages();
    await key('Escape');
    await press(page.getByRole('tab', { name: '探索进度' }));
    await page.locator('#save-file').setInputFiles(source);
    await until(s => s.room === 'scaffold' && !s.processing && s.mode !== 'paused', '导入在上层的真实进度');
    const { s: initial } = await readPages();
    assert.equal(initial.turns, saved.turns);
    assert.equal(initial.score, saved.score);
    if (!touch) await approach(310,202,'下行楼梯');
    const { s: bottom } = await act('d', () => touch ? point(310,150) : key('f'), 'bottom_scaffold');
    assert.deepEqual([bottom.player.x, bottom.player.y], [244,143]);
    assert.ok(bottom.exits.every(exit => exit.target === 'scaffold'), '底层只有楼梯通往上层');
    await shot('arrived-bottom');
    await point(43,63);
    const blocked = await until(s => !s.processing && !s.navigation.path.length, '核对原西北开口现为墙面');
    assert.equal(blocked.room, 'bottom_scaffold');
    assert.equal(blocked.turns, bottom.turns);
    assert.ok(blocked.player.y >= 95);
    records.push({ wall: [43,63], feet: [blocked.player.x,blocked.player.y], turns: blocked.turns });
    if (!touch) await approach(340,154,'推拉门');
    if (touch) await point(344,85); else await key('f');
    const observed = await until(s => !s.processing && s.mode === 'dialogue' && s.lastCommand === 'examine sliding doors', '查看南门');
    assert.equal(observed.turns, bottom.turns + 1);
    assert.equal(observed.score, bottom.score);
    assert.match(observed.dialogue.text, /高大厚重|tall and massive/i);
    await shot('sliding-doors-closed');
    records.push({ command: observed.lastCommand, room: observed.room, turns: observed.turns, text: observed.dialogue.text });
    const tryDoor = page.locator('#scaffold-try-door');
    for (let i = 0; i < 6 && !await tryDoor.isVisible(); i++) await press(page.locator('#next'));
    assert.ok(await tryDoor.isVisible());
    const door = await act('open sliding doors', () => press(tryDoor));
    assert.match(door.pages.join(' '), /太大|too big/i);
    assert.ok(door.s.exits.every(exit => exit.target === 'scaffold'));
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s => s.room === 'bottom_scaffold' && s.mode !== 'title' && !s.processing, '恢复底层存档');
    const { s: reloaded } = await readPages();
    assert.equal(reloaded.turns, door.s.turns);
    assert.equal(reloaded.score, door.s.score);
    assert.deepEqual(reloaded.exits, door.s.exits);
    assert.deepEqual(reloaded.inventory, door.s.inventory);
    records.push({ reload: reloaded.room, turns: reloaded.turns });
    if (!touch) await approach(244,155,'上行楼梯');
    const { s: upper } = await act('u', () => touch ? point(234,91) : key('f'), 'scaffold');
    assert.deepEqual([upper.player.x, upper.player.y], [310,185]);
    await shot('returned-upper');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  } catch (error) {
    records.push({ failure: error.message, state: await read().catch(() => null) });
    await shot('failure').catch(() => {});
    throw error;
  } finally { await page.close(); }
}

try {
  for (const input of ['desktop', 'touch']) await replay(input);
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'result.json'), JSON.stringify({ pass: true, reports, errors }, null, 2));
  console.log('PASS Pacific upper and lower landings: keyboard and touch, closed sliding doorway, reload');
} catch (error) {
  await writeFile(join(output, 'failure.json'), JSON.stringify({ message: error.message, reports, errors }, null, 2));
  throw error;
} finally { await browser.close(); }
