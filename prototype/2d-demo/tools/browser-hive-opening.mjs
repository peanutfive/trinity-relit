// Continue genuine checkpoints from the two ordinary routes under the cliff.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_CLIFF_DIR||join(evidence,'t87-hive-final');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-hive-opening');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-hive-'+(touch?'craters_edge':'chasms_brink')+'.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'under_cliff');assert.equal(saved.itemLoc.coconut,'inventory');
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
    await point(...pointerCenter(o));
  }
  async function cmd(expected,input,{gain=0,to,choice,reply,usedHoney=false}={}){
    const before=await state();await input();
    await waitFor(s=>s.turns>before.turns && s.lastCommand===expected);
    if(expected==='put hand in cauldron' && gain===1){
      await advance(455);await shot('hand-in-pot');await advance(380);await shot('hand-withdrawing');
    }
    let s,lines=[];
    if(choice){
      for(let i=0;i<30&&!await page.locator('#'+choice).isVisible();i++){
        const s=await state();assert.equal(s.mode,'dialogue',expected+' '+choice);
        lines.push(s.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator('#'+choice).isVisible(),choice);s=await state();lines.push(s.dialogue.text);
    }else if(expected==='reach into hive' && !touch){
      for(let i=0;i<35;i++){
        const now=await state();if(now.mode!=='dialogue')break;
        lines.push(now.dialogue.text);await page.keyboard.press('f');
      }
      ({s}=await settle());
    }else ({s,lines}=await settle());
    assert.equal(s.turns,before.turns+1,expected);assert.equal(s.score,before.score+gain,expected);
    assert.equal(s.room,to??before.room,expected);if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room);
    assert.deepEqual(s.inventory,gain===3?[...before.inventory,'honey']:usedHoney?before.inventory.filter(id=>id!=='honey'):before.inventory,expected);
    if(reply)assert.match(lines.join(' '),reply,expected);
    records.push({command:expected,turns:s.turns,score:s.score,room:s.room,hive:s.hiveOpening,lines});
    return s;
  }
  async function road(to){
    const s=await state(),exit=s.exits.find(e=>e.target===to&&!e.locked);
    assert.ok(exit,s.room+' → '+to);
    for(let i=0;i<4;i++)await tick();
    return to==='cottage'?cmd('enter front door',()=>tap('bluff:front-threshold'),{to}):cmd(exit.dir,()=>point(exit.x,exit.y),{to});
  }
  async function backup(tag){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    const path=join(output,input+'-'+tag+'.json');await writeFile(path,raw);return path;
  }
  async function load(path){
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(path);
    const expected=JSON.parse(await readFile(path)).engine.state;
    await waitFor(s=>s.room===expected.room && s.turns===expected.turns && s.mode!=='paused');const {s}=await settle();
    assert.equal(s.score,expected.score);assert.equal(s.hiveOpening.honeyHeld,expected.itemLoc.honey==='inventory');
    records.push({restore:s.room,turns:s.turns,hive:s.hiveOpening});
  }
  async function selectHoney(){
    if(touch){await menu();await button('#menu-bag');}else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'蜂蜜',exact:true}));
  }
  const advance=ms=>page.evaluate(n=>window.advanceTime(n),ms);
  const mouth='under_cliff:hive-opening',reach='reach into hive';
  const single=s=>s.objects.filter(o=>o.id.endsWith(':hive-bee')).length;
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await load(file);
    assert.equal(single(await state()),0);
    await cmd('examine opening',()=>tap(mouth),{choice:'hive-peer'});
    await cmd('look in opening',()=>button('#hive-peer'),{choice:'hive-reach',reply:/看不清|little can be seen/i});
    const first=await cmd(reach,()=>button('#hive-reach'),{reply:/甩下.*巨蜂|gigantic bee/i});
    assert.equal(first.hiveOpening.stings,1);assert.equal(single(first),1);assert.equal(first.hiveOpening.honeyHeld,false);
    await advance(730);await shot('first-sting');await advance(1100);await shot('single-bee-following');const stung=await backup('one-sting');
    const via=touch?'craters_edge':'chasms_brink';
    const outside=await road(via);assert.ok(!outside.inventory.includes('honey'));
    await road('under_cliff');
    await load(stung);assert.equal(single(await state()),1);
    if(!touch){
      await point(337,171);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-337,s.player.y-171)<8);
      await page.keyboard.down('w');await advance(25);await page.keyboard.up('w');
      assert.equal((await state()).nearby,'探入巢口');
    }
    const second=await cmd(reach,touch?()=>tap(mouth):()=>page.keyboard.press('f'),{gain:3,reply:/蜂蜜|handful of honey/i});
    assert.equal(second.hiveOpening.stings,2);assert.ok(second.hiveOpening.honeyHeld);assert.equal(single(second),1);
    await advance(730);await shot('honey');const honey=await backup('honey-at-hive');
    await road(via);await road('bluff');await road('cottage');
    const home=await backup('honey-at-cottage');
    await selectHoney();
    await cmd('put honey in cauldron',()=>tap('cottage:cauldron-rim'),{reply:/牢牢黏|sticks stubbornly/i,choice:'cauldron-hand'});
    assert.ok((await state()).hiveOpening.honeyHeld);
    const dip=await cmd('put hand in cauldron',()=>button('#cauldron-hand'),{gain:1,usedHoney:true});
    assert.equal(dip.hiveOpening.honeyHeld,false);assert.ok(dip.inventory.includes('coconut'));
    const dipped=await backup('honey-offered');await load(dipped);assert.equal((await state()).score,dip.score);
    await shot('after-hand-in-pot');
    await cmd('look in cauldron',()=>tap('cottage:cauldron-rim'),{choice:'cauldron-hand'});
    await cmd('put hand in cauldron',()=>button('#cauldron-hand'),{reply:/烫|哎哟|Ouch/i});
    await load(home);assert.ok((await state()).inventory.includes('coconut'));
    await selectHoney();
    await cmd('examine honey',()=>button('#held-item'),{choice:'honey-taste'});
    const tasted=await cmd('eat honey',()=>button('#honey-taste'),{usedHoney:true});
    assert.equal(tasted.hiveOpening.honeyHeld,false);assert.equal(tasted.score,second.score);
    const eaten=await backup('honey-tasted');await load(eaten);
    await load(honey);await tap(mouth);
    await waitFor(s=>s.dead);
    const terminal=await state();
    assert.equal(terminal.hiveOpening.ending,'swarm');assert.equal(terminal.turns,second.turns);assert.equal(terminal.score,second.score);
    await advance(735);await shot('swarm');
    await settle();await waitFor(s=>s.mode==='ending');await shot('river');
    for(let i=0;i<6&&!await page.locator('#ending-restore').isVisible();i++)await button('#ending-next');
    await button('#ending-restore');await waitFor(s=>!s.dead&&s.mode!=='ending'&&s.room==='under_cliff');
    const {s:restored}=await settle();assert.equal(restored.turns,second.turns);assert.deepEqual(restored.hiveOpening,second.hiveOpening);
    assert.deepEqual(restored.inventory,second.inventory);
    records.push({ending:terminal.hiveOpening.ending,turns:terminal.turns,score:terminal.score,restored:restored.hiveOpening});
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
