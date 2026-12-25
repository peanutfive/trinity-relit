// Continue from the T92 return checkpoint. Every story action uses the visible game.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_OSSUARY_DIR||join(evidence,'t92-skink-wood');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-skink');
const revisit=process.argv.includes('--return-trip');
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function play(touch){
  const device=touch?'touch':'desktop';
  const save=await readFile(join(source,device+'-returned.json'),'utf8');
  const initial=JSON.parse(save).engine.state;
  assert.equal(initial.room,'ossuary');assert.equal(initial.itemLoc.skink,'pocket');
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  const steps=[];reports.push({device,steps});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const savedSkink=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).engine.state.itemLoc.skink,VISUAL_SAVE_KEY);
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const press=locator=>touch?locator.tap():locator.click();
  const button=id=>press(page.locator(id));
  const screenshot=name=>page.screenshot({path:join(output,device+'-'+name+'.png')});
  const checkpoint=async name=>writeFile(join(output,device+'-'+name+'.json'),await page.evaluate(k=>localStorage.getItem(k),VISUAL_SAVE_KEY));
  async function drain(){
    const lines=[];
    for(let i=0;i<140;i++){
      const s=await state();
      if(s.processing||s.narrative.busy)await tick(150);
      else if(s.mode==='dialogue'){lines.push(s.dialogue.text);await button('#next');}
      else return lines;
    }
    throw Error('无法结束对白');
  }
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox();
    const xy=[b.x+b.width*x/480,b.y+b.height*y/288];
    if(touch)await page.touchscreen.tap(...xy);else await page.mouse.click(...xy);
  }
  async function act(trigger,points=0){
    const before=await state();await tick(500);await trigger();
    for(let i=0;i<200;i++){
      const after=await state();
      if(!after.processing&&(after.turns!==before.turns||after.room!==before.room)){
        if(before.skinkCapture.held && after.lastCommand==='put skink in cage' && before.cottageCage.open){
          assert.ok(after.cageSkinkExit,'穿过柳条时画面应从笼中起步');await tick(240);await screenshot('leaving-wicker');
        }
        if(after.lastCommand==='put skink in cauldron' && before.skinkCapture.held){
          assert.equal(after.cauldronSteam,'surge');await tick(210);await screenshot('steam');
        }
        const lines=await drain(),s=await state();
        steps.push({room:s.room,input:s.lastCommand,score:s.score,turn:s.turns,lines});
        assert.equal(s.score,revisit?before.score+points:initial.score);assert.ok(s.inventory.includes('coconut'));
        return s;
      }
      await tick(120);
    }
    throw Error('场景操作未响应 '+JSON.stringify([before.room,before.player,(await state()).lastCommand]));
  }
  async function object(id,points=0){
    const o=(await state()).objects.find(o=>o.id===id);assert.ok(o,id);
    return act(()=>point(...(o.pointerShape?pointerCenter(o):[o.x,o.y-4])),points);
  }
  async function through(id,target){
    let s=await object(id);
    if(s.room!==target && s.lastCommand.startsWith('examine '))s=await object(id);
    assert.equal(s.room,target);assert.equal(await savedSkink(),'pocket');
  }
  async function road(target){
    const before=await state(),exit=before.exits.find(e=>e.target===target&&!e.locked);
    assert.ok(exit,before.room+' → '+target);
    const s=await act(()=>revisit && target==='bluff'?point(400,26):point(exit.x,exit.y));assert.equal(s.room,target);assert.equal(await savedSkink(),'pocket');
  }
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+b.width*x,y:b.y+b.height*.48}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await button('#menu-bag');
  }
  async function equip(){
    const before=await state();await bag();await press(page.getByRole('button',{name:'石龙子',exact:true}));
    assert.equal((await state()).turns,before.turns);
  }
  async function takeFromPocket(){
    await bag();await act(()=>button('#inventory-skink-take'));
    assert.equal(await savedSkink(),'inventory');
    if((await state()).heldItem!=='skink')await equip();
  }
  async function detail(trigger,selector){
    await tick(500);await trigger();
    for(let i=0;i<160;i++){
      const s=await state();
      if(!s.processing && s.mode==='dialogue'){
        if(await page.locator(selector).isVisible()){
          steps.push({room:s.room,input:s.lastCommand,turn:s.turns,score:s.score,choices:s.dialogue.actions});
          return s;
        }
        if(s.dialogue.page<s.dialogue.total){await button('#next');continue;}
      }
      await tick(100);
    }
    throw Error('缺少交互 '+selector);
  }
  async function restoreCottage(){
    const file=join(output,device+'-at-cottage.json');
    const turn=JSON.parse(await readFile(file,'utf8')).engine.state.turns;
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await page.waitForFunction(turn=>{
      const s=JSON.parse(window.render_game_to_text());
      return s.room==='cottage' && s.turns===turn && s.skinkCapture.pocketed && s.mode!=='paused';
    },turn);
    await drain();
    assert.equal((await state()).score,initial.score);
  }
  async function resume(raw){
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[VISUAL_SAVE_KEY,raw]);
    await page.reload();await button('#continue-save');await drain();
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await resume(save);
    assert.equal((await state()).room,'ossuary');
    await through('ossuary:opening','barrow');
    if(!(await state()).barrow.slopeOpen){
      if(revisit){
        const s=await detail(()=>point(277,71),'#barrow-turn');
        assert.equal(s.lastCommand,'examine key');
        assert.ok(await page.locator('#barrow-withdraw').isVisible());
        await screenshot('socket');
        const turned=await act(()=>touch?point(264,42):page.keyboard.press('f').then(()=>page.keyboard.press('f')));
        assert.ok(turned.barrow.slopeOpen && turned.barrow.keyFitted);
        assert.ok(turned.player.y<=124);
        await tick(1300);await screenshot('opened');
      }else{
        await object('barrow:fitted-key');
        if(!(await state()).barrow.slopeOpen)await object('barrow:fitted-key');
      }
    }
    await through('barrow:slope','ice_cavern');
    await through('ice_cavern:exit','waterfall');
    for(const to of ['south_bog','north_bog','chasms_brink','bluff'])await road(to);
    await through('bluff:front-threshold','cottage');
    assert.ok((await state()).cottageCage.magpie);
    await checkpoint('at-cottage');await screenshot('at-cottage');
    if(revisit){
      const exam=await detail(()=>point(321,37),'#cage-door');
      assert.equal(exam.lastCommand,'examine cage');assert.ok(exam.cottageCage.magpie);
      await screenshot('wicker');
      if(touch){
        const open=await act(()=>point(239,95));
        assert.ok(open.cottageCage.open && !open.cottageCage.magpie);
        await restoreCottage();
      }else{
        await drain();
        await page.keyboard.press('Tab');
        assert.match(await page.locator('#hint').innerText(),/打开鸟笼/);
        const open=await act(()=>page.keyboard.press('f'));
        assert.ok(open.cottageCage.open && !open.cottageCage.magpie);
      }
      await bag();
      const contents=await page.locator('#choices').innerText();
      assert.match(contents,/石龙子.*口袋里/);assert.match(contents,/灯笼.*(亮着|微弱|熄灭|耗尽)/);
      await screenshot('status');await button('#next');
    }else if(!touch)await object('cottage:cage-door');
    await equip();
    await object('cottage:cage');assert.equal(await savedSkink(),'pocket');
    assert.match(steps.at(-1).lines.join(' '),/从口袋里拿出来/);
    await takeFromPocket();
    const after=touch?await object('cottage:cage'):await act(()=>page.keyboard.press('f'));
    assert.equal(after.lastCommand,'put skink in cage');
    assert.equal(after.skinkCapture.stage,'lost');assert.equal(after.cottageCage.magpie,touch);
    assert.match(steps.at(-1).lines.join(' '),touch?/先打开鸟笼/:/缝隙钻了出来/);
    await checkpoint('after-cage');await screenshot('after-cage');
    await page.reload();await button('#continue-save');await drain();
    const reload=await state();assert.deepEqual(reload.cottageCage,after.cottageCage);
    assert.equal(reload.skinkCapture.stage,'lost');assert.equal(reload.turns,after.turns);
    if(revisit){
      if(!(await state()).cottageDoors.backOpen){
        if(!(await state()).observed.includes('cottage:back-door'))await object('cottage:back-door');
        await object('cottage:back-door');
      }
      assert.equal((await object('cottage:back-threshold')).room,'herb_garden');
      await checkpoint('herbs');await screenshot('herbs');
      assert.equal((await object('herb_garden:back-threshold')).room,'cottage');
      await restoreCottage();
      await object('cottage:cage');
      const carried=await object('cottage:cage',1);
      assert.ok(carried.cottageCage.held);
      await equip();
      await bag();assert.ok(!await page.locator('#inventory-cage-skink').count());
      await detail(()=>button('#inventory-skink-take'),'#free-hands');
      await button('#free-hands');
      await act(()=>press(page.getByRole('button',{name:'放下 · 灯笼'})));
      await bag();
      await detail(()=>button('#inventory-skink-take'),'#skink-to-cage');
      assert.equal(await savedSkink(),'inventory');await screenshot('in-hand');
      await act(()=>button('#skink-pocket'));assert.equal(await savedSkink(),'pocket');
      await checkpoint('safe-pocket');
    }
    if(process.argv.includes('--cage-only'))return;
    await restoreCottage();await equip();
    await object('cottage:cauldron-rim');assert.equal(await savedSkink(),'pocket');
    await takeFromPocket();
    const pot=touch?await object('cottage:cauldron-rim'):await act(()=>page.keyboard.press('f'));
    assert.equal(pot.lastCommand,'put skink in cauldron');assert.equal(await savedSkink(),'destroyed');
    assert.ok(pot.cottageCage.magpie);assert.equal(pot.score,initial.score);
    assert.match(steps.at(-1).lines.join(' '),/蒸汽|蒸气|steam/);
    await checkpoint('after-cauldron');
    await page.reload();await button('#continue-save');await drain();
    assert.equal(await savedSkink(),'destroyed');assert.equal((await state()).turns,pot.turns);
  }catch(error){await screenshot('failure');throw error;}
  finally{await page.close();}
}
try{
  for(const touch of [false,true])await play(touch);
  assert.deepEqual(errors,[]);console.log(reports.map(r=>r.device+' '+r.steps.length).join(' / ')+' 步实走通过');
}finally{
  await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  await browser.close();
}
