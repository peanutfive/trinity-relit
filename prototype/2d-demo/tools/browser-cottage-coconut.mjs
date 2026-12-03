// Both fixtures were exported after the player carried the recovered coconut back to the mesa.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_COCONUT_DIR||join(evidence,'t84-coconut-final-f');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-coconut');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-returned.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'wabe_mesa');assert.equal(saved.itemLoc.coconut,'inventory');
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
  const tool=touch?'axe':'spade',openWith='open coconut with '+tool;
  const ground=s=>s.objects.find(o=>o.itemId==='coconut');
  async function bag(){
    if(touch){await menu();await button('#menu-bag');}else await page.keyboard.press('i');
  }
  async function select(id){
    const before=await state();await bag();
    const name={spade:'铲子',axe:'斧头',coconut:'椰子',watch:'手表'}[id];
    await press(page.getByRole('button',{name,exact:true}));
    const s=await state();assert.equal(s.heldItem,id);assert.equal(s.turns,before.turns);
  }
  async function clickNut(){
    const o=ground(await state());assert.ok(o,'visible coconut');
    await point(...(o.pointerShape?pointerCenter(o):[o.x,o.y-3]));
  }
  async function tap(id){
    const target=(await state()).objects.find(o=>o.id===id);
    assert.ok(target,'missing '+id);
    await point(...pointerCenter(target));
  }
  async function act(command,input,{gain=0,turns=1,to}={}){
    const before=await state();await input();
    await waitFor(s=>s.lastCommand===command && (s.turns>before.turns || s.mode==='dialogue' || before.room!==s.room));
    if(command==='pour milk into cauldron' && gain){
      await page.evaluate(()=>window.advanceTime(270));
      assert.equal((await state()).cauldronSteam,'idle');
      await shot('pour');
    }
    const {s,lines}=await settle();
    if(command==='pour milk into cauldron')assert.match(lines.join(' '),gain?/最后几滴椰奶|last few drops/:/没拿着|not holding/i);
    assert.equal(s.room,to||before.room,command);
    assert.equal(s.score,before.score+gain,command);assert.equal(s.turns,before.turns+turns,command);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room);
    records.push({command,room:s.room,turns:s.turns,score:s.score,coconut:s.coconut,lines});
    return s;
  }
  async function road(to){
    const s=await state(),exit=s.exits.find(e=>e.target===to&&!e.locked);
    assert.ok(exit, s.room+' → '+to);await tick();
    return act(exit.dir,()=>point(exit.x,exit.y),{to});
  }
  async function backup(id){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,input+'-'+id+'.json'),raw);
  }
  async function reload(){
    const before=await state();await page.reload();await button('#continue-save');
    await waitFor(s=>s.room==='cottage'&&s.turns===before.turns);const {s}=await settle();
    assert.deepEqual(s.cottageMilk,before.cottageMilk);assert.deepEqual(s.coconut,before.coconut);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.score,before.score);assert.equal(s.turns,before.turns);
    records.push({reload:s.room,turns:s.turns,coconut:s.coconut,score:s.score});
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await menu();
    await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room==='wabe_mesa'&&s.turns===saved.turns);await settle();
    await road('chasms_brink');await road('bluff');
    const cliff=await state();
    if(!cliff.cottageDoors.frontOpen){
      if(!cliff.observed.includes('bluff:front-door'))await act('examine front door',()=>tap('bluff:front-door'));
      await act('open front door',()=>tap('bluff:front-door'));
    }
    await act('enter front door',()=>tap('bluff:front-threshold'),{to:'cottage'});
    await act('examine cauldron',()=>tap('cottage:cauldron'));
    await backup('whole');
    await select('coconut');await bag();await act('drop coconut',()=>button('#inventory-drop'));
    await select(tool);
    const wet=await act(openWith,clickNut,{gain:1});assert.equal(wet.coconut.remaining,2);
    await shot('wet-floor');await backup('wet-floor');
    await button('#clear-hand');const carried=await act('take coconut',clickNut);
    assert.equal(carried.coconut.remaining,1);assert.ok(carried.inventory.includes('coconut'));
    assert.equal(carried.cottageMilk.canPour,true);
    await backup('wet-held');await reload();await select('coconut');
    const rim='cottage:cauldron-rim',pour='pour milk into cauldron';
    if(!touch){
      await point(240,194);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-240,s.player.y-194)<9);
      await page.keyboard.down('w');await page.evaluate(()=>window.advanceTime(14));await page.keyboard.up('w');
    }
    const offered=await act(pour,()=>touch?tap(rim):page.keyboard.press('f'),{gain:1});
    assert.equal(offered.cottageMilk.offered,true);assert.equal(offered.cottageMilk.canPour,false);
    assert.equal(offered.coconut.remaining,0);assert.ok(offered.coconut.cracked&&!offered.coconut.shattered);
    assert.equal(offered.inventory.filter(x=>x==='coconut').length,1);
    await shot('offered');await backup('offered');
    await reload();await select('coconut');
    const again=await act(pour,()=>tap(rim),{turns:0});assert.deepEqual(again.coconut,offered.coconut);
    assert.equal(again.score,saved.score+2);
  }catch(e){
    records.push({error:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;
  }finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){
  await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;
}finally{await browser.close();}
