// The normal opening route exports a real save. This browser uses that file unchanged.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { VISUAL_SAVE_KEY } from '../save.js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const output = process.env.QA_OUTPUT || join(tmpdir(), 'trinity-windmill');
const prelude = join(output, 'normal-route');
const priorCheckpoint = process.env.PLAYED_WINDMILL_SAVE;
const checkpoint = priorCheckpoint || join(prelude, 'windmill-normal-save.json');
await mkdir(output, { recursive: true });
if (!priorCheckpoint) {
  const journey = fileURLToPath(new URL('./browser-ranch-journey.mjs', import.meta.url));
  await promisify(execFile)(process.execPath, [journey, '--windmill-checkpoint'], {
    env: { ...process.env, DEMO_URL: url, QA_OUTPUT: prelude },
  });
}
const saved = JSON.parse(await readFile(checkpoint, 'utf8'));
assert.equal(saved.engine.state.room, 'under_windmill');
const startItems = saved.engine.state.itemLoc;
const lit = ['inventory', 'underwater'].includes(startItems.splinter);
const caged = startItems.cage === 'inventory' && startItems.lemming === 'cage';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
page.setDefaultTimeout(8000);
const errors = [], steps = [], dialoguePages = [], animationFrames = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });

const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
const tick = ms => page.evaluate(value => window.advanceTime(value), ms);
const packetState = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).engine.state, VISUAL_SAVE_KEY);
const shot = name => page.screenshot({ path: join(output, `${name}.png`) });
const feet = ({ player }) => [player.x, player.y, player.facing];
const story = ({ room, turns, chapter, score, inventory, flags, observed, dead, player }) =>
  ({ room, turns, chapter, score, inventory, flags, observed, dead, foot: [player.x, player.y, player.facing] });
const glasses = s => s.objects.find(object => object.id === 'ranch:item:binoculars');

async function until(predicate, description, stepMs = 85) {
  for (let step = 0; step < 180; step++) {
    const current = await state();
    if (predicate(current)) return current;
    await tick(stepMs);
  }
  const { room, player, mode, nearby, navigation, lastCommand } = await state();
  throw Error(`${description}: ${JSON.stringify({ room, player, mode, nearby, navigation, lastCommand })}`);
}

async function drain() {
  for (let step = 0; step < 90; step++) {
    const current = await until(s => !s.processing, '操作未完成');
    if (current.narrative.busy) await tick(115);
    else if (current.mode === 'dialogue') {
      if (current.dialogue?.text) dialoguePages.push({ turn: current.turns, room: current.room, text: current.dialogue.text });
      await page.keyboard.press('f');
    } else return current;
  }
  throw Error('演出或叙事未结束');
}

async function walkTo([x, y]) {
  const before = await drain();
  const canvas = await page.locator('canvas').boundingBox();
  assert.ok(canvas);
  await page.mouse.click(canvas.x + x * canvas.width / 480, canvas.y + y * canvas.height / 288);
  const arrived = await until(s => !s.processing && !s.navigation.path.length, `无法走到 ${x},${y}`);
  assert.equal(arrived.room, before.room, '仅在木台或水中移动应留在原场景');
  assert.equal(arrived.turns, before.turns, '场景内物理移动应保持原回合数');
  assert.ok(Math.hypot(arrived.player.x - x, arrived.player.y - y) <= 6,
    `${before.room} 没有到达画面位置 ${x},${y}，停在 ${feet(arrived)}`);
}

async function face(key) {
  await page.keyboard.down(key);
  try { await tick(13); }
  finally { await page.keyboard.up(key); }
}

async function interact(id, command, target, { at, facing, screenshot, turns = 1, animation = [] } = {}) {
  if (at) await walkTo(at);
  if (facing) await face(facing);
  const before = await drain();
  const object = before.objects.find(candidate => candidate.id === id);
  assert.ok(object?.actions.some(action => action.command === command), `游戏未出现 ${id} 的 ${command} 动作`);
  assert.equal(before.nearby, object.label, `F 应锁定 ${id}`);
  if (await page.locator('#surface-water').isHidden()) assert.match(await page.locator('#hint').textContent(), /^(F|轻触人物)\s*·/);
  const firstNewPage = dialoguePages.length;
  await page.keyboard.press('f');
  await until(s => !s.processing && s.lastCommand === command && s.turns === before.turns + turns && s.room === target, `F 未执行 ${command}`);
  for (const { event, after, name, scene } of animation) {
    const { narrative } = await until(s => s.narrative.currentEvent === event && s.narrative.elapsed >= after,
      `未看到 ${event} 的中段`, 25);
    assert.ok(narrative.elapsed <= after + 0.12, `画面越过 ${event} 的取样区间`);
    if (scene) assert.equal(narrative.sceneRoom, scene, `截取 ${event} 时已切换机位`);
    await shot(name);
    animationFrames.push({ name, event, seconds: narrative.elapsed, scene: narrative.sceneRoom });
  }
  const after = await drain();
  assert.equal(after.room, target);
  assert.equal(after.turns, before.turns + turns);
  assert.equal(after.dead, false);
  if (screenshot) await shot(screenshot);
  steps.push({ action: command, input: 'F', from: before.room, to: after.room, foot: feet(after),
    turns: [before.turns, after.turns], pages: dialoguePages.slice(firstNewPage) });
  return after;
}

async function saveAndReopen(screenshot) {
  const before = await drain();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: '探索进度' }).click();
  await page.locator('#save-now').click();
  const packet = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), VISUAL_SAVE_KEY);
  assert.equal(packet.engine.state.room, before.room);
  assert.equal(packet.engine.state.turns, before.turns);
  await page.reload();
  await page.locator('#continue-save').click();
  await until(s => s.room === before.room && !s.processing && s.art === 'loaded', '未恢复正常存档');
  const restored = await drain();
  assert.deepEqual(story(restored), story(before));
  assert.deepEqual(restored.objects.map(({ id }) => id), before.objects.map(({ id }) => id));
  await shot(screenshot);
  steps.push({ action: 'save-reload', room: restored.room, turn: restored.turns, foot: feet(restored) });
  return { restored, packet };
}

async function importPlayedProgress() {
  await page.goto(url);
  await page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).art === 'loaded');
  assert.equal((await state()).mode, 'title');
  await page.locator('#start').click();
  await drain();
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: '探索进度' }).click();
  await page.locator('#save-file').setInputFiles(checkpoint);
  await until(s => !s.processing && s.room === 'under_windmill', '正常实玩导出无法读取');
  const current = await drain();
  assert.equal(current.inventory.includes('splinter'), startItems.splinter === 'inventory');
  assert.ok(!current.inventory.includes('binoculars'));
  assert.equal(current.turns, saved.engine.state.turns);
  await shot('under-windmill');
}

async function clickWorld(x, y, touch = false) {
  const box = await page.locator('canvas').boundingBox();
  const point = [box.x + x * box.width / 480, box.y + y * box.height / 288];
  if (touch) await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
}

async function selectCage() {
  if ((await state()).heldItem !== 'cage') {
    await page.keyboard.press('i');
    await page.getByRole('button', {name:'鸟笼', exact:true}).click();
  }
  await page.keyboard.press('i');
}

async function releaseOnLand() {
  const before = await drain();
  assert.equal(before.cottageCage.open,false);
  assert.equal(before.cottageCage.lemming,true);
  await selectCage();
  await page.locator('#inventory-cage-door').click();
  await until(s => s.lastCommand === 'open cage' && !s.processing, '打开陆地上的笼门');
  const after = await drain();
  assert.equal(after.turns, before.turns + 1);
  assert.equal(after.score, before.score);
  await page.locator('#clear-hand').click();
  const {packet} = await saveAndReopen('escaped-on-land');
  const loc = packet.engine.state.itemLoc;
  assert.equal(loc.lemming, 'destroyed');
  assert.ok(!loc.dead_lemming || loc.dead_lemming === 'destroyed');
  assert.equal(loc.cage, 'inventory');
  assert.equal(after.cottageCage.open,true);
  steps.push({action:'open cage', room:after.room, turns:[before.turns,after.turns], result:'escaped on land'});
  await page.keyboard.press('Escape');
  await page.getByRole('tab', {name:'探索进度'}).click();
  await page.locator('#save-file').setInputFiles(checkpoint);
  await until(s => !s.processing && s.turns===before.turns && s.cottageCage.lemming, '恢复原先携闭笼的真实档');
  await drain();
}

async function readDrownedAnimal() {
  const before = await drain();
  await selectCage();
  await page.locator('#inventory-cage-look').click();
  await until(s => s.lastCommand==='look in cage' && !s.processing, '查看落水后的鸟笼');
  const observe = page.locator('#cage-observe-lemming');
  for (let pageNumber=0; pageNumber<12 && !(await observe.isVisible()); pageNumber++) await page.keyboard.press('f');
  assert.ok(await observe.isVisible(), '看笼内应能端详溺死的旅鼠');
  await observe.click();
  await until(s => s.lastCommand==='examine dead lemming' && !s.processing, '观察笼内的死旅鼠');
  await shot('drowned-in-cage');
  const first = dialoguePages.length;
  const after = await drain();
  assert.ok(dialoguePages.slice(first).some(p => /淹死|溺死/.test(p.text)));
  assert.equal(after.score,before.score);
  assert.equal(after.turns,before.turns+2);
  assert.equal((await packetState()).itemLoc.dead_lemming,'cage');
  steps.push({action:'look in cage + examine dead lemming', turns:[before.turns,after.turns]});
}

async function waitForDeckCollapse(savedDeck) {
  const path=join(output,'deck-before-collapse.json');
  await writeFile(path,JSON.stringify(savedDeck));
  for(let warning=0;warning<3;warning++) {
    const before=await drain();
    assert.equal(before.room,'windmill');
    await page.keyboard.press('r');
    await until(s=>!s.processing && s.lastCommand==='wait' && s.turns>before.turns,'等候木台下沉');
    const next=await drain();
    assert.equal(next.turns,before.turns+1);
    assert.equal(next.score,before.score);
    assert.equal(next.room,warning===2?'reservoir':'windmill');
    steps.push({action:'wait',from:before.room,to:next.room,turns:[before.turns,next.turns]});
  }
  await shot('waited-for-deck-collapse');
  await page.keyboard.press('Escape');
  await page.getByRole('tab',{name:'探索进度'}).click();
  await page.locator('#save-file').setInputFiles(path);
  await until(s=>!s.processing && s.room==='windmill' && s.turns===savedDeck.engine.state.turns,'恢复木台上的真实进度');
  await drain();
}

async function playWindmill() {
  if (caged) await releaseOnLand();
  const onDeck = await interact('under_windmill:passage:u', 'u', 'windmill', {
    at: [269, 178], facing: 'w', screenshot: 'deck-entry',
  });
  assert.deepEqual(feet(onDeck), [273, 117, 'left']);
  assert.ok(glasses(onDeck), '完好平台应该出现望远镜');
  await walkTo([205, 117]);
  const { restored: restoredDeck, packet: deckSave } = await saveAndReopen('deck-reopened');
  assert.ok(glasses(restoredDeck));
  assert.equal(restoredDeck.flags.includes('binoculars_broken'), false);

  if (caged && lit) await waitForDeckCollapse(deckSave);
  const fell = await interact('ranch:item:binoculars', 'take binoculars', 'reservoir', {
    turns: 0, at: [188, 113], facing: 'a', screenshot: 'fallen-in-water',
    animation: [{ event: 'ranch_fall', after: 0.9, name: 'planks-mid-fall' },
      { event: 'ranch_fall', after: 1.46, name: 'explorer-before-water-cut', scene: 'windmill' }],
  });
  assert.ok(fell.flags.includes('binoculars_broken'));
  assert.ok(!fell.inventory.includes('binoculars') && !glasses(fell));
  const { packet: fallSave } = await saveAndReopen('fallen-in-water-reopened');
  assert.equal(fallSave.engine.state.itemLoc.binoculars, 'underwater');
  const wet = fallSave.engine.state.itemLoc;
  for (const [id,location] of Object.entries(startItems)) {
    if (id==='lemming' && caged) continue;
    if (id==='binoculars') continue;
    assert.equal(wet[id],location==='inventory' || location==='windmill'?'underwater':location, id+' 落水后的位置');
  }
  if (caged) {
    assert.equal(wet.lemming,'destroyed');
    assert.equal(wet.dead_lemming,'cage');
    assert.equal(wet.cage,'underwater');
    assert.equal(wet.spade,'underwater');
    assert.equal(wet.shroud,'worn');
    assert.equal(wet.watch,'worn');
  }

  const submerged = await interact('reservoir:passage:d', 'd', 'underwater', { screenshot: lit?'visible-underwater':'dark-underwater' });
  assert.equal(Boolean(glasses(submerged)),lit);
  const { restored: restoredBottom } = await saveAndReopen('underwater-reopened');
  assert.equal(Boolean(glasses(restoredBottom)),lit);
  if (caged) {
    for (const id of ['binoculars','cage','spade','bandage']) {
      assert.equal(restoredBottom.objects.some(o => o.itemId===id),lit, id+' 水底可见性');
    }
    assert.ok(!restoredBottom.objects.some(o => o.itemId==='dead_lemming'), '笼内动物不能作为独立的水底掉落物');
  }
  if (lit) {
    const recovered = await interact('ranch:item:binoculars', 'take binoculars', 'underwater', {
      at: [306, 174], facing: 'd', screenshot: 'binoculars-recovered',
    });
    assert.ok(recovered.inventory.includes('binoculars') && !glasses(recovered));
    assert.equal(recovered.score, restoredBottom.score + 1);
  } else {
    assert.ok(!restoredBottom.objects.some(o=>o.itemId));
    assert.ok(dialoguePages.some(p=>/漆黑|太暗|又黑/.test(p.text)));
  }
  await interact('underwater:passage:u', 'u', 'reservoir', lit?{ at: [355, 182], screenshot:'surfaced' }:{screenshot:'surfaced'});
  if (caged && lit) {
    const bottom = await interact('reservoir:passage:d','d','underwater');
    const cage = bottom.objects.find(o=>o.itemId==='cage');
    const [look,take]=cage.actions.map(a=>a.command);
    for (let visit=0;visit<2;visit++) {
      const before = await drain();
      await clickWorld(cage.pointerShape.x,cage.pointerShape.y);
      await until(s=>!s.processing && [look,take].includes(s.lastCommand) && s.turns>before.turns,'点取水底的鸟笼');
      const after=await drain();
      assert.equal(after.turns,before.turns+1);
      assert.equal(after.score,before.score);
      steps.push({action:after.lastCommand,room:after.room,turns:[before.turns,after.turns]});
      if(after.inventory.includes('cage'))break;
      assert.equal(after.lastCommand,look);
    }
    assert.equal((await packetState()).itemLoc.cage,'inventory');
    await interact('underwater:passage:u','u','reservoir',{at:[355,182]});
  }
  await interact('reservoir:passage:s', 's', 'edge_reservoir', {
    at: [238, 192], facing: 's', screenshot: 'on-shore',
  });
  const ashore = await interact('edge_reservoir:passage:d', 'd', 'south_reservoir', {
    at: [234, 188], facing: 's', screenshot: 'on-south-bank',
  });
  assert.equal(ashore.inventory.includes('binoculars'),lit);
  const {packet: south} = await saveAndReopen('south-bank-reopened');
  await writeFile(join(output,'south-bank-played.json'),JSON.stringify(south));
  if (!lit) return ashore;
  if (caged) await readDrownedAnimal();

  await page.keyboard.press('i');
  await page.getByRole('button', { name: '望远镜', exact: true }).click();
  assert.equal((await state()).heldItem, 'binoculars');
  for (const input of ['F','touch']) {
    const before=await drain();
    if (input==='F') {
      await interact('south_reservoir:view-water','look at reservoir through binoculars','south_reservoir',{at:[181,159],
        animation:[{event:'ranch_focus',after:1.10,name:'desktop-water-focus'}]});
    } else {
      await page.setViewportSize({width:390,height:844});
      await clickWorld(240,50,true);
      await until(s=>!s.processing && s.lastCommand==='look at reservoir through binoculars' && s.turns>before.turns,'触摸水面远望');
      await until(s=>s.narrative.currentEvent==='ranch_focus' && s.narrative.elapsed>=1.10,'手机复看水面的镜内画面',35);
      const stage=await page.locator('canvas').boundingBox(),dialog=await page.locator('#dialogue').boundingBox();
      assert.ok(dialog && dialog.y>=stage.y+stage.height && dialog.y+dialog.height<=844,'竖屏正文应在取景框下方完整显示');
      await shot('portrait-water-focus');
      const first=dialoguePages.length;
      const after=await drain();
      await page.setViewportSize({width:1440,height:900});
      assert.equal(after.turns,before.turns+1);
      steps.push({action:after.lastCommand,input,turns:[before.turns,after.turns],pages:dialoguePages.slice(first)});
    }
    const pages=steps.at(-1).pages;
    assert.equal(pages.some(p=>p.text.includes('调好焦距')),input==='F','首次及重复看水面的调焦');
    assert.ok(pages.some(p=>p.text.includes('近了许多')));
    assert.equal((await state()).score,before.score);
  }
  const sight = await interact('south_reservoir:view-windmill', 'look at windmill through binoculars', 'south_reservoir', {
    at: [367, 130], facing: 'd', screenshot: 'view-through-binoculars',
    animation: [{ event: 'ranch_focus', after: 1.1, name: 'binoculars-focus' }],
  });
  assert.ok(sight.inventory.includes('binoculars'));
  assert.ok(steps.at(-1).pages.some(({ text }) => /风车|木板|平台/.test(text)), '举镜后应出现实际观察结果');
  return sight;
}

try {
  await importPlayedProgress();
  const finish = await playWindmill();
  assert.deepEqual(errors, []);
  await writeFile(join(output, 'result.json'), `${JSON.stringify({
    start: priorCheckpoint ? '使用此前正常走到风车下并导出的存档。' : '正常从标题游玩，真实拾取发光木片，再通过界面导出和导入到风车下。',
    checkpoint, lit, caged, startItems, steps, animationFrames, finish: story(finish), errors,
  }, null, 2)}\n`);
  console.log(lit?'风车翻板、潜水取镜、返岸及南岸远望通过':'风车翻板、黑暗水底、返回南岸通过');
} catch (error) {
  await shot('failure').catch(() => {});
  await writeFile(join(output, 'failure.json'), `${JSON.stringify({ message: error.message,
    current: await state().catch(() => null), steps, dialoguePages, animationFrames, errors,
  }, null, 2)}\n`);
  throw error;
} finally {
  await browser.close();
}
