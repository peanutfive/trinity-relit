// Reach the underground rooms from the previous chapter using only player inputs.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_BOG_DIR||join(evidence,'t90-flytrap-final');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-underground-skink');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-safe-at-bog.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'north_bog');assert.equal(saved.itemLoc.splinter,'inventory');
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
  async function settleAfter(before,cmd,to,earlier=[]){
    const result=await settle(),s=result.s;
    assert.equal(s.lastCommand,cmd);assert.equal(s.room,to||before.room);
    assert.equal(s.score,before.score,cmd);
    const freeReturn=before.room==='underground_3'&&to==='ossuary';
    assert.equal(s.turns,before.turns+(freeReturn?0:1),cmd);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room);
    assert.ok(s.inventory.includes('coconut'));
    records.push({from:before.room,room:s.room,cmd,turns:s.turns,score:s.score,skink:s.skink,lines:[...earlier,...result.lines]});
    return s;
  }
  async function act(cmd,trigger){
    const before=await state();await trigger();
    await waitFor(s=>s.turns>before.turns&&s.lastCommand===cmd);
    if(cmd==='push lever'){
      const still=await state();
      assert.ok(still.dialInspection?.centered&&!still.dialInspection.leverUp);
      assert.equal(still.dialInspection.symbol,3);
      await page.evaluate(()=>window.advanceTime(1000));await shot('reflection');
    }
    return settleAfter(before,cmd);
  }
  async function travel(to,dir,prop){
    for(let attempt=0;attempt<2;attempt++){
      const before=await state();
      await page.evaluate(()=>window.advanceTime(600));
      if(before.skink?.dark){
        if(touch)await button('#arbor-dark-routes [data-dir='+dir+']');
        else await page.keyboard.press(dir==='w'?'a':'d');
      }else if(prop)await tap(prop);
      else{const e=before.exits.find(e=>e.target===to&&e.dir===dir&&!e.locked);assert.ok(e,before.room+' → '+to);await point(e.x,e.y);}
      await waitFor(s=>s.turns!==before.turns||s.room===to);
      const next=await state();
      if(next.room===to){
        const lines=[];
        const first=before.skink.stage==='unseen'&&next.skink.stage==='west';
        const hiding=before.skink.stage==='west'&&next.skink.stage==='crevice';
        if(first||hiding){
          const cue=first?/慌忙向西|scrambles away/i:/灵巧地一跃|nimble leap/i;
          for(let i=0;i<12;i++){
            const current=await state();assert.equal(current.mode,'dialogue');
            if(cue.test(current.dialogue.text))break;
            lines.push(current.dialogue.text);await button('#next');
          }
          assert.match((await state()).dialogue.text,cue);
          const age=first ? .65 : 1.3;
          const motion=(await state()).skinkMotion;assert.ok(motion?.active);
          await page.evaluate(n=>window.advanceTime(n),Math.max(0,Math.round(1000*(age-motion.age))));
          await shot(first?'first-flight':'crevice-flight');
        }
        return settleAfter(before,dir,to,lines);
      }
      assert.match(next.lastCommand,/^(look|examine )/);await settle();
    }
    throw Error('通道未能进入 '+to);
  }
  async function backup(label){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    const path=join(output,input+'-'+label+'.json');await writeFile(path,raw);return path;
  }
  async function importSave(path){
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(path);
    const expected=JSON.parse(await readFile(path)).engine.state;
    await waitFor(s=>s.room===expected.room&&s.turns===expected.turns&&s.mode!=='paused');const {s}=await settle();
    assert.equal(s.score,expected.score);records.push({loaded:s.room,turns:s.turns,skink:s.skink});
  }
  async function reload(){
    const before=await state();await page.reload();await button('#continue-save');
    await waitFor(s=>s.room===before.room&&s.turns===before.turns);
    const {s}=await settle();assert.deepEqual(s.skink,before.skink);assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);assert.ok(!s.skinkMotion?.active);
    records.push({reload:s.room,skink:s.skink,turns:s.turns});
  }
  async function bag(){if(touch){await menu();await button('#menu-bag');}else await page.keyboard.press('i');}
  async function inspectCrevice(){
    const id='underground_1:crevice',before=await state();
    if(touch)await tap(id);
    else{
      await point(240,176);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-240,s.player.y-176)<8);
      await page.keyboard.down('s');await page.evaluate(()=>window.advanceTime(20));await page.keyboard.up('s');
      assert.equal((await state()).nearby,'裂缝');await page.keyboard.press('f');
    }
    await waitFor(s=>s.lastCommand==='examine crevice'&&s.turns===before.turns+1);
    for(let i=0;i<15&&!await page.locator('#skink-reach').isVisible();i++){
      assert.equal((await state()).mode,'dialogue');await button('#next');
    }
    await act('take skink',()=>button('#skink-reach'));
    assert.match(records.at(-1).lines.join(' '),/太深|too deep/i);
    assert.ok(!(await state()).inventory.includes('skink'));
  }
  async function returnToDoor(){
    await travel('underground_2','e');await travel('underground_3','e');
    await travel('ossuary','e','underground_3:white-door');
    assert.ok(!(await state()).exits.some(e=>e.target==='underground_3'));
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await importSave(file);
    const starting=await state();assert.ok(starting.inventory.includes('watch'));
    await travel('bottom_of_stairs','se');await travel('vertex','u','bottom_of_stairs:stairs');
    if((await state()).heldItem)await button('#clear-hand');
    await act('pull lever',()=>tap('vertex:lever'));
    assert.ok((await state()).dialShadow.leverUp);
    if(!(await state()).observed.includes('vertex:ring'))await act('examine ring',()=>point(286,132));
    for(let i=0;i<7&&(await state()).sundialSymbol!==3;i++)await act('turn ring',()=>point(286,132));
    await act('push lever',()=>tap('vertex:lever'));
    const fixed=await state();assert.equal(fixed.dialShadow.symbol,3);assert.ok(fixed.dialShadow.centered&&!fixed.dialShadow.leverUp);
    await travel('bottom_of_stairs','d','vertex:stairs');await travel('south_bog','w');await travel('waterfall','w');
    await travel('cemetery','n','waterfall:steps');await travel('barrow','n','cemetery:crypt');
    await travel('ossuary','n','barrow:north');
    await shot('projection');const east=await travel('underground_3','in','ossuary:mushroom');
    const entry=await backup('east-with-splinter');assert.equal(east.skink.stage,'unseen');
    const mid=await travel('underground_2','w');assert.ok(!mid.skink.dark);assert.equal(mid.skink.stage,'west');
    assert.match(records.at(-1).lines.join(' '),/慌忙向西|west tunnel/i);
    await backup('middle-with-splinter');await reload();
    const west=await travel('underground_1','w');assert.equal(west.skink.stage,'crevice');
    assert.match(records.at(-1).lines.join(' '),/钻进|scrambles into/i);
    const westSave=await backup('west-with-splinter');await reload();await shot('west');await inspectCrevice();await returnToDoor();
    assert.deepEqual((await state()).inventory,starting.inventory);await backup('returned');
    await importSave(entry);await bag();await press(page.getByRole('button',{name:'木片',exact:true}));
    await bag();await act('drop splinter',()=>button('#inventory-drop'));
    const dark=await travel('underground_2','w');assert.ok(dark.skink.dark);assert.equal(dark.skink.stage,'unseen');
    assert.match(records.at(-1).lines.join(' '),/漆黑|completely dark/i);assert.equal(dark.objects.length,0);
    await reload();await shot('dark-middle');
    if(!touch){
      const before=await state();
      await page.keyboard.press('f');
      await waitFor(s=>s.mode==='dialogue');
      const search=await settle();
      assert.equal(search.s.turns,before.turns);
      assert.match(search.lines.join(' '),/什么也看不见|too dark to see/);
    }
    assert.ok((await travel('underground_1','w')).skink.dark);
    await returnToDoor();assert.ok(!(await state()).inventory.includes('splinter'));
    assert.equal((await state()).score,starting.score);
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    assert.ok(await page.locator('#return-to-portal').isHidden());
    await button('#resume');await settle();
    await importSave(westSave);
    const prior=JSON.parse(await readFile(westSave)).portalDeparture.engine.state;
    assert.equal(prior.room,'ossuary');
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    page.once('dialog',dialog=>dialog.accept());
    await button('#return-to-portal');await waitFor(s=>s.room===prior.room);
    const replay=(await settle()).s;
    assert.equal(replay.turns,prior.turns);assert.equal(replay.score,prior.score);
    assert.ok(replay.inventory.includes('splinter')&&!replay.flags.includes('ossuary_door_spent'));
    await shot('retry');
    const again=await travel('underground_3','in','ossuary:mushroom');
    assert.equal(again.skink.stage,'unseen');
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
