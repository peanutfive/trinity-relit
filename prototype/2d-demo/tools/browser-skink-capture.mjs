// Load actual T91 checkpoints and solve both timings of the two-light puzzle.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_TUNNEL_DIR||join(evidence,'t91-underground-timed');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-skink-capture');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+(touch?'-west-with-splinter.json':'-east-with-splinter.json'));
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,touch?'underground_1':'underground_3');assert.equal(saved.itemLoc.splinter,'inventory');
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  const records=[];reports.push({input,file,records});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=()=>page.evaluate(()=>window.advanceTime(120));
  const press=locator=>touch?locator.tap():locator.click();
  const button=id=>press(page.locator(id));
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+b.width*x,y:b.y+b.height*.48}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  async function settle(){
    const lines=[];
    for(let i=0;i<220;i++){
      const s=await state();
      if(s.processing||s.narrative.busy)await tick();
      else if(s.mode==='dialogue'){lines.push(s.dialogue.text);await button('#next');}
      else return {s,lines};
    }
    throw Error('仍在过场或对白中');
  }
  async function waitFor(predicate){
    for(let i=0;i<220;i++){const s=await state();if(!s.processing&&predicate(s))return;await tick();}
    const s=await state();throw Error('未到达预期状态 '+[s.room,s.nearby,s.player.x,s.player.y,s.lastCommand,s.mode].join(' '));
  }
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox();
    const at=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at);
  }
  const shot=id=>page.screenshot({path:join(output,input+'-'+id+'.png')});
  async function tap(id){
    const o=(await state()).objects.find(o=>o.id===id);assert.ok(o,id);
    const target=o.kind==='cliff_stone_steps'?[o.x,o.y]:o.pointerShape?pointerCenter(o):[o.x,o.y-5];
    await point(...target);
  }
  const west='underground_1',mid='underground_2',east='underground_3';
  const crevice=west+':crevice',animal=west+':circling-skink',lamp='ug:item:lantern';
  async function act(cmd,trigger,{to,points=0,choice,shotId}={}){
    const before=await state();await trigger();
    await waitFor(s=>s.lastCommand===cmd&&(s.room!==before.room||s.turns>before.turns));
    const lines=[];
    if(choice){
      for(let i=0;i<20&&!await page.locator('#'+choice).isVisible();i++){
        const s=await state();assert.equal(s.mode,'dialogue',cmd);
        lines.push(s.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator('#'+choice).isVisible(),cmd);lines.push((await state()).dialogue.text);
    }
    if(shotId){
      await page.evaluate(()=>window.advanceTime(390));
      if(shotId==='first-catch'){
        const caught=await state();assert.equal(caught.skinkGrip,'hold');
        assert.match(caught.dialogue.text,/你捉起了石龙子.*得了 3 分.*剧烈挣扎/);
      }
      if(shotId==='pocket')assert.equal((await state()).skinkGrip,'pocket');
      await shot(shotId);
      if(shotId==='fit-wood'){
        await page.evaluate(()=>window.advanceTime(1100));
        const first=await state();
        assert.match(first.dialogue.text,/掉到了缝底|falls to the bottom/);
        lines.push(first.dialogue.text);
        await shot('fissure-lit');await button('#next');
        const flight=await state();
        assert.match(flight.dialogue.text,/向东侧隧道逃去|east tunnel/);
        if(!touch)assert.match(flight.dialogue.text,/打起转来|runs in circles/);
        await page.evaluate(()=>window.advanceTime(1480));await shot('bend');
      }
      if(shotId==='pocket'){await page.evaluate(()=>window.advanceTime(520));await shot('pocket-closed');}
    }
    let s;
    if(choice)s=await state();
    else{const r=await settle();s=r.s;lines.push(...r.lines);}
    assert.equal(s.room,to||before.room);assert.equal(s.score,before.score+points,cmd);
    const free=before.room===east&&to==='ossuary';
    assert.equal(s.turns,before.turns+(free?0:1),cmd);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room);
    records.push({room:s.room,cmd,turns:s.turns,score:s.score,capture:s.skinkCapture,lines});
    return s;
  }
  async function travel(to,dir){
    const before=await state();await page.evaluate(()=>window.advanceTime(550));
    if(before.skink.dark)return act(dir,()=>touch?button('#arbor-dark-routes [data-dir='+dir+']'):page.keyboard.press(dir==='w'?'a':'d'),{to});
    if(to==='ossuary')return act(dir,()=>tap(east+':white-door'),{to});
    const e=before.exits.find(e=>e.dir===dir&&e.target===to&&!e.locked);assert.ok(e,before.room+' → '+to);
    return act(dir,()=>point(e.x,e.y),{to});
  }
  async function backup(label){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    const path=join(output,input+'-'+label+'.json');await writeFile(path,raw);return path;
  }
  async function importSave(path){
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(path);
    const expected=JSON.parse(await readFile(path)).engine.state;
    await waitFor(s=>s.room===expected.room&&s.turns===expected.turns&&s.mode!=='paused');const {s}=await settle();
    assert.equal(s.score,expected.score);records.push({loaded:s.room,turns:s.turns,capture:s.skinkCapture});
  }
  async function reload(){
    const before=await state();await page.reload();await button('#continue-save');
    await waitFor(s=>s.room===before.room&&s.turns===before.turns);
    const {s}=await settle();assert.deepEqual(s.skinkCapture,before.skinkCapture);assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);assert.ok(!s.skinkMotion?.active);
    records.push({reload:s.room,capture:s.skinkCapture,turns:s.turns});
  }
  async function bag(){if(touch){await menu();await button('#menu-bag');}else await page.keyboard.press('i');}
  const names={splinter:'木片',axe:'斧头',spade:'铲子',lantern:'灯笼',skink:'石龙子'};
  async function select(id){
    const before=await state();await bag();await press(page.getByRole('button',{name:names[id],exact:true}));
    assert.equal((await state()).heldItem,id);assert.equal((await state()).turns,before.turns);
  }
  async function drop(id){await select(id);await bag();return act('drop '+id,()=>button('#inventory-drop'));}
  async function clear(){if((await state()).heldItem)await button('#clear-hand');}
  async function groundLamp(first){
    await clear();
    const s=await state();
    if(!s.observed.includes(lamp))await act('examine lantern',()=>tap(lamp));
    return act('take lantern',()=>tap(lamp),{points:first?1:0});
  }
  async function prepareLamp(){
    const s=await state();assert.equal(s.room,east);assert.ok(!s.inventory.includes('lantern'));
    await clear();
    if(!s.observed.includes(lamp))await act('examine lantern',()=>tap(lamp));
    const refused=await act('take lantern',()=>tap(lamp),{choice:'free-hands'});
    assert.ok(!refused.inventory.includes('lantern'));
    assert.ok(refused.player.x>=379 || refused.player.y>=169,'灯笼落脚点不得在圆筒上');
    await shot('lamp-reach');
    assert.match(records.at(-1).lines.join(' '),/拿不下|太重|too much|too heavy/i);
    await button('#free-hands');
    assert.equal((await state()).turns,refused.turns);
    await act('drop axe',()=>press(page.getByRole('button',{name:'放下 · 斧头',exact:true})));
    await drop('spade');
    assert.ok((await groundLamp(true)).inventory.includes('lantern'));
    assert.equal((await state()).heldItem,'lantern');
    assert.ok(await page.locator('#put-down').isVisible());
    const lit=await act('turn on lantern',()=>button('#held-item'));
    assert.ok(lit.flags.includes('lantern_on'));
    await travel(mid,'w');
    if(!touch){
      // Test the wrong light against the actual crevice, not the lamp switch.
      await travel(west,'w');await select('lantern');const before=await state();
      await tap(crevice);
      await page.waitForFunction(()=>document.querySelector('#hand-status').textContent.includes('太宽'));
      await shot('lamp-too-wide');
      await page.keyboard.press('f');
      const after=await state();assert.equal(after.turns,before.turns);
      assert.ok(after.flags.includes('lantern_on'));
      await travel(mid,'e');
    }
    assert.equal((await state()).heldItem,'lantern');
    assert.ok(await page.locator('#put-down').isVisible());
    await shot('setting-down');
    const placed=await act('drop lantern',()=>touch?button('#put-down'):page.keyboard.press('g'));
    assert.equal(placed.skinkCapture.lanternInMiddle,true);
    assert.ok(await page.locator('#put-down').isHidden());
    // Click the upper edge that used to make the player stop at the bend.
    await act('w',()=>point(15,92),{to:west});
  }
  async function fit(){
    await select('splinter');
    const s=await act('put splinter in crevice',()=>tap(crevice),{shotId:'fit-wood'});
    assert.equal(records.at(-1).lines.length,2);
    assert.ok(s.skinkCapture.splinterFixed&&!s.inventory.includes('splinter'));
    await clear();await act('examine crevice',()=>tap(crevice),{choice:'skink-wood-reach'});
    assert.match(records.at(-1).lines.join(' '),/裂缝里的木片|splinter.*in the crevice/i);
    const unreachable=await act('take splinter',()=>button('#skink-wood-reach'));
    assert.match(records.at(-1).lines.join(' '),/太深|too deep/i);
    assert.ok(unreachable.skinkCapture.splinterFixed&&!unreachable.inventory.includes('splinter'));
    return unreachable;
  }
  async function firstCatch(hideNow){
    const before=await state();assert.ok(before.skinkCapture.canTake);
    const capture=touch?()=>tap(animal):()=>page.keyboard.press('f');
    const s=await act('take skink',capture,{points:3,choice:hideNow?'skink-pocket':null,shotId:'first-catch'});
    if(hideNow)assert.ok(await page.locator('#skink-inspect').isVisible());
    assert.ok(s.skinkCapture.held);assert.match(records.at(-1).lines.join(' '),/剧烈挣扎|squirms violently/i);
    return s;
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await importSave(file);
    if(touch){
      const flushed=await fit();assert.equal(flushed.skinkCapture.stage,'middle');
      const dark=await travel(mid,'e');assert.ok(dark.skink.dark);
      assert.match(records.at(-1).lines.join(' '),/抓挠|scratching/i);
      await travel(west,'w');assert.equal((await state()).skinkCapture.stage,'middle');
      await travel(mid,'e');await travel(east,'e');
    }
    await prepareLamp();
    if(!touch)await fit();
    const circling=await state();assert.ok(circling.skinkCapture.canTake);assert.ok(circling.objects.some(o=>o.id===animal));
    await backup('circling');await reload();await shot('circling');
    await firstCatch(!touch);await backup('first-held');
    if(touch){
      await reload();await select('skink');await act('examine skink',()=>button('#held-item'));
      const escaped=await state();assert.equal(escaped.skinkCapture.stage,'crevice');
      assert.match(records.at(-1).lines.join(' '),/手中挣脱|wiggles out/i);
      await clear();await act('examine crevice',()=>tap(crevice));
      assert.ok((await state()).skinkCapture.canTake);
      await act('take skink',()=>tap(animal),{choice:'skink-pocket'});
    }
    const safely=await act('put skink in pocket',()=>button('#skink-pocket'),{shotId:'pocket'});
    assert.ok(safely.skinkCapture.pocketed);await backup('pocketed');await reload();
    await travel(mid,'e');assert.ok((await groundLamp(false)).inventory.includes('lantern'));
    await travel(east,'e');await travel('ossuary','e');
    const home=await state();assert.ok(home.skinkCapture.pocketed);assert.ok(home.inventory.includes('watch'));
    assert.equal(home.score,saved.score+4);assert.ok(home.flags.includes('lantern_on'));
    assert.notEqual(home.heldItem,'lantern','回到纳骨堂后点洞口不应误扔灯笼');
    await backup('returned');await reload();
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
