// Continue the actual T81 crossing. The only fixture is an unmodified visual
// save exported after stepping through the white door in ordinary play.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const upstream = process.env.PLAYED_PACIFIC_DIR || join(evidence,'t81-mesa-upstream');
const output = process.env.QA_OUTPUT || join(tmpdir(),'trinity-pacific-coast');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const reports = [], errors = [];
const browser = await chromium.launch({ headless:true });
await mkdir(output,{ recursive:true });

const rings = [
  [['east_beach',['e','ne']],['north_beach',['n','nw']],['west_beach',['w','sw']],['south_beach',['s','se']]],
  [['west_beach',['w','nw']],['north_beach',['n','ne']],['east_beach',['e','se']],['south_beach',['s','sw']]],
];

async function replay(input) {
  const touch = input === 'touch';
  const source = join(upstream,`${input}-pacific-upper-played.json`);
  const saved = JSON.parse(await readFile(source,'utf8')).engine.state;
  assert.equal(saved.room,'scaffold');
  assert.equal(saved.counters.pacific_watch_arrival_turn,saved.turns);
  const page = await browser.newPage(touch ? { viewport:{width:390,height:844},hasTouch:true,isMobile:true }
    : { viewport:{width:1440,height:900} });
  const records = [];
  reports.push({ input,source,start:{ room:saved.room,turns:saved.turns,score:saved.score },records });
  page.on('pageerror',error => errors.push(`${input}: ${error.message}`));
  page.on('console',message => { if(message.type()==='error')errors.push(`${input}: ${message.text()}`); });
  page.on('response',response => { if(response.status()>=400)errors.push(`${input}: ${response.status()} ${response.url()}`); });
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const store = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const tick = ms => page.evaluate(time => window.advanceTime(time),ms);
  const key = code => page.keyboard.press(code);
  const press = locator => touch ? locator.tap() : locator.click();
  const button = selector => press(page.locator(selector));
  const shot = label => page.screenshot({ path:join(output,`${input}-${label}.png`) });
  const feet = s => [s.player.x,s.player.y];
  async function until(test,label) {
    for(let frame=0;frame<210;frame++) {
      const s=await state();
      if(test(s))return s;
      await tick(75);
    }
    const s=await state();
    throw Error(`${label} · ${s.room} ${s.mode} ${s.lastCommand} (${feet(s)})`);
  }
  async function read(label) {
    const lines=[];
    for(let pageIndex=0;pageIndex<60;pageIndex++) {
      const s=await until(s=>!s.processing,'等待场景反馈');
      if(s.mode==='dialogue') {
        if(label && !lines.length)await shot(label);
        lines.push(s.dialogue.text);
        await button('#next');
      }else if(s.narrative.busy)await tick(150);
      else return {s,lines};
    }
    throw Error('对白未结束');
  }
  async function click([x,y]) {
    const box=await page.locator('canvas').boundingBox();
    const coordinates=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...coordinates);
    else await page.mouse.click(...coordinates);
  }
  async function pause() {
    if(!touch)await key('Escape');
    else {
      const box=await page.locator('canvas').boundingBox();
      const client=await page.context().newCDPSession(page);
      try {
        await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
        const fingers=[.36,.64].map((ratio,id)=>({id,x:box.x+box.width*ratio,y:box.y+box.height*.54}));
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await client.detach();}
    }
    await until(s=>s.mode==='paused','打开暂停菜单');
  }
  async function action(command,gesture,{to,turns=1,reply,picture}={}) {
    const before=await state();
    await gesture();
    await until(s=>!s.processing && s.lastCommand===command &&
      (s.turns>before.turns || s.mode==='dialogue' || s.room!==before.room),command);
    const {s,lines}=await read(picture);
    assert.equal(s.turns,before.turns+turns,command);
    assert.equal(s.room,to??before.room,command);
    assert.equal(s.score,before.score,command);
    assert.deepEqual(s.inventory,before.inventory,command);
    assert.equal(s.pacificWatch.seconds,before.pacificWatch.seconds+15*turns,command);
    if(to){
      assert.equal(s.navigation.arrival?.fromRoom,before.room,command);
      assert.equal(s.navigation.arrival?.matched,true,command);
    }
    if(reply)assert.match(lines.join(' '),reply,command);
    records.push({command,from:before.room,to:s.room,turns:s.turns,feet:feet(s),
      watch:s.pacificWatch.display,coast:s.pacificCoast,lines});
    return s;
  }
  async function road(to,dirs) {
    const before=await state();
    const exit=before.exits.find(exit=>exit.target===to && dirs.includes(exit.dir) && !exit.locked);
    assert.ok(exit,`${before.room} ${dirs.join('/')} → ${to}`);
    return action(exit.dir,()=>click([exit.x,exit.y]),{to});
  }
  async function propPoint(id,fallback) {
    const object=(await state()).objects.find(o=>o.id===id);
    assert.ok(object,`没有画面热点 ${id}`);
    return object.pointerShape ? pointerCenter(object) : fallback;
  }
  async function byProp(id,fallback,command,options) {
    return action(command,async()=>click(await propPoint(id,fallback)),options);
  }
  async function walk([x,y]) {
    const before=await state();
    await click([x,y]);
    const s=await until(s=>!s.processing && !s.navigation.path.length,`步行 (${x},${y})`);
    assert.equal(s.room,before.room);
    assert.equal(s.turns,before.turns);
    assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<9,`画面沙路 (${x},${y}) 未抵达，停在 ${feet(s)}`);
    return s;
  }
  async function eastOnFoot() {
    assert.equal((await state()).room,'south_beach');
    await walk([411,185]);
    await shot('feet-on-eastbound-sand');
    return action('e',async()=>{
      await page.keyboard.down('d');
      try {
        for(let i=0;i<42 && (await state()).room==='south_beach';i++)await tick(42);
      }finally{await page.keyboard.up('d');}
    },{to:'east_beach'});
  }
  async function stopAtWall(point,canStand) {
    const before=await state();
    await click(point);
    const s=await until(s=>!s.processing && !s.navigation.path.length,'止于工棚外墙');
    assert.equal(s.room,before.room);
    assert.equal(s.turns,before.turns);
    assert.ok(canStand(s.player),`脚点 ${feet(s)} 不能走进工棚或消失的旧路口 ${point}`);
    records.push({wall:point,room:s.room,feet:feet(s),turns:s.turns});
  }
  async function coastChoice(id,command,options) {
    const before=await state();
    await click(await propPoint(`${before.room}:lagoon`));
    const viewed=await until(s=>!s.processing && s.mode==='dialogue' && s.lastCommand==='examine lagoon','查看潟湖');
    assert.equal(viewed.turns,before.turns+1);
    assert.equal(viewed.room,before.room);
    assert.match(viewed.dialogue.text,/潮水.*上涨|tide is slowly rising/i);
    records.push({command:'examine lagoon',room:viewed.room,turns:viewed.turns,lines:[viewed.dialogue.text]});
    const choice=`#coast-${id}`;
    for(let i=0;i<8 && !await page.locator(choice).isVisible();i++)await button('#next');
    assert.ok(await page.locator(choice).isVisible());
    return action(command,()=>button(choice),options);
  }
  async function reload(label) {
    const before=await state();
    await page.reload();
    await button('#continue-save');
    await until(s=>s.room===before.room && s.mode!=='title' && !s.processing,'续玩 '+label);
    const {s}=await read();
    for(const property of ['room','turns','score','inventory','pacificCoast','pacificWatch']) {
      assert.deepEqual(s[property],before[property],label);
    }
    assert.deepEqual(feet(s),feet(before),label);
    records.push({reload:label,room:s.room,turns:s.turns,watch:s.pacificWatch.display,coast:s.pacificCoast,feet:feet(s)});
    return s;
  }
  async function map() {
    const before=await state();
    if(touch){await pause();await button('#menu-map');}
    else await key('m');
    const s=await until(s=>s.mode==='map','打开岛上地图');
    assert.equal(s.map.chapter,'pacific');
    for(const name of ['south_beach','east_beach','north_beach','west_beach']){
      assert.ok(await page.locator(`.map-node[data-room-id="${name}"]`).count(),name);
    }
    for(const [from,to] of [['south_beach','east_beach'],['east_beach','north_beach'],
      ['north_beach','west_beach'],['west_beach','south_beach']]) {
      assert.ok(await page.locator(`[data-from="${from}"][data-to="${to}"], [data-from="${to}"][data-to="${from}"]`).count(),
        `${from} → ${to}`);
    }
    await shot('four-coasts-map');
    if(touch)await button('.chapter-map-close');
    else await key('m');
    assert.equal((await state()).turns,before.turns);
  }

  try {
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text && JSON.parse(window.render_game_to_text()).art==='loaded');
    await button('#start');await read();await pause();
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(source);
    await until(s=>s.room==='scaffold' && !s.processing && s.mode!=='paused','导入真实上层进度');
    const {s:initial}=await read();
    assert.equal(initial.turns,saved.turns);
    assert.equal(initial.score,saved.score);
    assert.equal(initial.pacificWatch.display,'4:52:15 am');
    assert.equal(initial.pacificWatch.estimated,false);
    const bottom=await action('d',()=>click([310,150]),{to:'bottom_scaffold'});
    assert.deepEqual(feet(bottom),[244,143]);
    assert.equal(bottom.pacificCoast.doorsOpen,false);
    assert.equal(bottom.pacificCoast.buttonVisible,false);
    assert.ok(!bottom.exits.some(exit=>exit.target==='south_beach'));
    await shot('closed-inside');

    await byProp('bottom_scaffold:control-box',[291,79],'examine box');
    await byProp('bottom_scaffold:control-box',[291,79],'open box');
    const opened=await byProp('bottom_scaffold:door-button',[291,79],'push red button');
    assert.equal(opened.pacificCoast.doorsOpen,true);
    const lidShut=await byProp('bottom_scaffold:control-box',[284,79],'close box');
    assert.equal(lidShut.pacificCoast.boxOpen,false);
    assert.equal(lidShut.pacificCoast.buttonVisible,false);
    assert.equal(lidShut.pacificCoast.doorsOpen,true);
    await reload('open-inside');
    await shot('open-inside');
    await road('south_beach',['s','out']);
    const shore=await state();
    assert.deepEqual(feet(shore),[323,139]);
    assert.equal(shore.pacificCoast.doorsOpen,true);
    await shot('south-arrival');
    await stopAtWall([199,49],player=>player.y>=87);
    await coastChoice('listen','listen to lagoon',{reply:/海浪|roar of surf/i,picture:'hear-the-surf'});
    await coastChoice('reflection','look in lagoon',{reply:/倒影|reflections/i,picture:'lagoon-reflections'});
    await coastChoice('wade','s',{turns:0,reply:/退回岸上|return to the shore/i,picture:'water-stops-travel'});

    for(const [lap,ring] of rings.entries())for(const [target,dirs] of ring){
      const moved=lap===0 && target==='east_beach' && !touch ? await eastOnFoot() : await road(target,dirs);
      assert.equal(moved.pacificCoast.doorsOpen,true);
      if(!records.some(record=>record.scene===target)) {
        records.push({scene:target,feet:feet(moved)});
        await shot(target);
        if(target==='east_beach')await stopAtWall([40,100],player=>player.x>145 || player.y>150);
        if(target==='north_beach')await stopAtWall([326,256],player=>player.x<286 || player.y<184);
        if(target==='west_beach') {
          await stopAtWall([455,115],player=>player.x<432 || player.y>151);
          await coastChoice('smell','smell lagoon',{reply:/咸涩|fresh and salty/i,picture:'lagoon-air'});
          await action('examine islet',()=>click([67,91]),{reply:/小岛|crescent of sand/i,picture:'islet-in-sight'});
        }
      }
    }
    await map();

    const shut=await byProp('south_beach:door-button',[355,88],'push red button');
    assert.equal(shut.pacificCoast.doorsOpen,false);
    assert.ok(!shut.exits.some(exit=>exit.target==='bottom_scaffold'));
    await reload('closed-outside');
    await shot('closed-outside');
    await byProp('south_beach:sliding-doors',[312,85],'examine sliding doors',{reply:/关着|closed/i});
    const reopened=await byProp('south_beach:door-button',[355,88],'push red button');
    assert.equal(reopened.pacificCoast.doorsOpen,true);
    let returned;
    if(touch)returned=await action('in',()=>click([312,91]),{to:'bottom_scaffold'});
    else {
      await walk([312,143]);
      await page.keyboard.down('w');await tick(20);await page.keyboard.up('w');
      returned=await action('in',()=>key('f'),{to:'bottom_scaffold'});
    }
    assert.equal(returned.pacificCoast.doorsOpen,true);
    assert.equal(returned.pacificCoast.boxOpen,false);
    assert.deepEqual(feet(returned),[350,143]);
    assert.equal((await store()).engine.state.counters.pacific_watch_arrival_turn,saved.counters.pacific_watch_arrival_turn);
    await shot('return-from-beach');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }catch(error){
    records.push({failure:error.message,state:await state().catch(()=>null)});
    await shot('failure').catch(()=>{});
    throw error;
  }finally{await page.close();}
}

try {
  for(const input of ['desktop','touch'])await replay(input);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(report=>`${report.input} ${report.records.length}`).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
