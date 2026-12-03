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
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-coconut');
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
  async function clickMilk(){
    const milk=(await state()).objects.find(o=>o.kind==='coconut_milk');
    assert.ok(milk,'visible milk after restoring save');
    await point(...pointerCenter(milk));
  }
  async function action(command,input,{gain=0,choice,reply}={}){
    const before=await state();await input();
    await waitFor(s=>s.lastCommand===command && s.turns===before.turns+1);
    let lines=[],s;
    if(choice){
      for(let i=0;i<30 && !await page.locator(choice).isVisible();i++){
        const now=await state();assert.equal(now.mode,'dialogue',choice);
        lines.push(now.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator(choice).isVisible(),choice);
      s=await state();lines.push(s.dialogue.text);
    }else ({s,lines}=await settle());
    assert.equal(s.score,before.score+gain,command);assert.equal(s.room,'wabe_mesa');
    if(reply)assert.match(lines.join(' '),reply,command);
    records.push({command,turns:s.turns,score:s.score,coconut:s.coconut,lines});
    return s;
  }
  async function backup(tag){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    const path=join(output,input+'-'+tag+'.json');await writeFile(path,raw);return path;
  }
  async function restore(path,prior){
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(path);
    await waitFor(s=>s.mode!=='paused'&&s.room===prior.room&&s.turns===prior.turns);
    const {s}=await settle();assert.equal(s.score,prior.score);assert.deepEqual(s.coconut,prior.coconut);
    records.push({restore:s.turns,coconut:s.coconut});return s;
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room===saved.room&&s.turns===saved.turns);await settle();
    await select(tool);await bag();await action(openWith,()=>button('#inventory-coconut-tool'));
    assert.ok(!(await state()).coconut.cracked);
    await select('coconut');await bag();await action('drop coconut',()=>button('#inventory-drop'));
    await select(tool);
    if(!touch){
      const s=await state(),nut=ground(s);
      const dx=nut.x-s.player.x,dy=nut.y-s.player.y;
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await waitFor(s=>s.nearby==='椰子');}finally{await page.keyboard.up(key);}
    }
    const cracked=await action(openWith,()=>touch?clickNut():page.keyboard.press('f'),{gain:1,choice:'#coconut-drink'});
    assert.ok(cracked.coconut.cracked && cracked.coconut.milk);
    const wet=await backup('wet');await shot('cracked');
    const drip=await action('drink milk',()=>button('#coconut-drink'),{choice:'#coconut-drink'});
    assert.ok(drip.coconut.milk);const half=await backup('dripping');
    const drained=await action('drink milk',()=>button('#coconut-drink'));
    assert.equal(Boolean(drained.coconut.milk),false);
    await restore(wet,cracked);
    const peek=await action('drink milk',clickMilk,{choice:'#coconut-drink'});
    assert.ok(peek.coconut.milk);await action('drink milk',()=>button('#coconut-drink'));
    await restore(half,drip);
    const finalSip=await action('drink milk',clickMilk);assert.equal(finalSip.coconut.remaining,0);
    await restore(half,drip);
    await select('watch');
    const last=await action('examine watch',()=>button('#held-item'));
    assert.ok(last.coconut.cracked&&!last.coconut.milk);
    assert.equal(await page.locator('#coconut-drink').count(),0);
    const dry=await backup('dry');await shot('dry');
    await restore(dry,last);
    const taken=await action('take coconut',clickNut);assert.ok(taken.inventory.includes('coconut'));
    await select(tool);await bag();const smashed=await action(openWith,()=>button('#inventory-coconut-tool'));
    assert.ok(!smashed.inventory.includes('coconut')&&!ground(smashed));assert.equal(smashed.score,saved.score+1);
    await page.reload();await button('#continue-save');await waitFor(s=>s.turns===smashed.turns);
    const {s:end}=await settle();assert.deepEqual(end.coconut,smashed.coconut);assert.equal(end.score,smashed.score);
    await shot('empty');records.push({final:end.turns,score:end.score,coconut:end.coconut});
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){
  await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;
}finally{await browser.close();}
