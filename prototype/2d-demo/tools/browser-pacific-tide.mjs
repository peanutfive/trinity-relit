// Start from the unmodified save exported on arrival from the mesa. Each action
// below goes through the same canvas, dialogue and save UI as ordinary play.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({headless:true});
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const upstream=process.env.PLAYED_PACIFIC_DIR || join(evidence,'t81-mesa-upstream');
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-pacific-tide');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
await mkdir(output,{recursive:true});
const errors=[],reports=[];

async function journey(input){
  const touch=input==='touch',source=join(upstream,input+'-pacific-upper-played.json');
  const initial=JSON.parse(await readFile(source)).engine.state;
  assert.equal(initial.room,'scaffold');
  assert.equal(initial.turns,initial.counters.pacific_watch_arrival_turn);
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  const steps=[];
  reports.push({input,source,initialTurns:initial.turns,steps});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=()=>page.evaluate(()=>window.advanceTime(100));
  const button=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const shot=tag=>page.screenshot({path:join(output,input+'-'+tag+'.png')});
  async function until(predicate,what){
    for(let i=0;i<220;i++){
      const s=await state();
      if(!s.processing && predicate(s))return s;
      await tick();
    }
    const s=await state();
    throw Error(what+' at '+s.room+' / '+s.lastCommand+' / '+s.turns+' / '+s.mode);
  }
  async function read(){
    const lines=[];
    for(let i=0;i<45;i++){
      const s=await until(()=>true,'feedback');
      if(s.mode==='dialogue'){lines.push(s.dialogue.text);await button('#next');}
      else if(s.narrative.busy)await tick();
      else return lines;
    }
    throw Error('Dialogue did not close');
  }
  async function point([x,y]){
    const b=await page.locator('canvas').boundingBox();
    const at=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at);
  }
  async function object(id){
    const o=(await state()).objects.find(o=>o.id===id);
    assert.ok(o,'Missing '+id);
    await point(o.pointerShape?pointerCenter(o):[o.x,o.y-3]);
  }
  async function act(cmd,gesture,{score=0,to,choice}={}){
    const before=await state();
    await gesture();
    const done=await until(s=>s.turns>before.turns,'gesture '+cmd);
    assert.equal(done.lastCommand,cmd,'visible target activated the wrong command');
    const lines=[];
    if(choice){
      for(let i=0;i<24&&!await page.locator(choice).isVisible();i++){
        const s=await state();assert.equal(s.mode,'dialogue',choice);
        lines.push(s.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator(choice).isVisible(),choice);
    }else lines.push(...await read());
    const after=await state();
    assert.equal(after.turns,before.turns+1,cmd);
    assert.equal(after.score,before.score+score,cmd);
    assert.equal(after.room,to || before.room,cmd);
    steps.push({command:cmd,room:after.room,turns:after.turns,score:after.score,tide:after.pacificTide,lines});
    return after;
  }
  async function travel(to){
    const exit=(await state()).exits.find(o=>o.target===to&&!o.locked);
    assert.ok(exit,'Exit to '+to);
    return act(exit.dir,()=>point([exit.x,exit.y]),{to});
  }
  async function reload(tag){
    const before=await state();await page.reload();await button('#continue-save');await until(s=>s.room===before.room,'reload');
    await read();
    const after=await state();
    for(const k of ['turns','score','inventory','pacificTide','pacificWatch'])assert.deepEqual(after[k],before[k],tag+' '+k);
    steps.push({reload:tag,turns:after.turns,score:after.score,tide:after.pacificTide});
  }
  async function pause(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.36,.64].map((k,id)=>({id,x:b.x+b.width*k,y:b.y+b.height*.48}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  try{
    await page.goto(url);await button('#start');await read();await pause();
    const tab=page.getByRole('tab',{name:'探索进度'});if(touch)await tab.tap();else await tab.click();
    await page.locator('#save-file').setInputFiles(source);await until(s=>s.room==='scaffold','import');await read();
    assert.equal((await state()).turns,initial.turns);
    await act('d',()=>point([310,150]),{to:'bottom_scaffold'});
    for(const cmd of ['examine box','open box'])await act(cmd,()=>object('bottom_scaffold:control-box'));
    await act('push red button',()=>object('bottom_scaffold:door-button'));
    await travel('south_beach');await travel('west_beach');
    let s=await state(),inspectedFin=false;
    for(let i=0;i<20 && s.pacificTide.coconut!=='floating';i++){
      if(s.pacificTide.animal==='fin'&&!inspectedFin){
        await shot('fin');s=await act('examine fin',()=>object('west_beach:fin'));inspectedFin=true;
      }else s=await act('examine lagoon',()=>point([132,84]));
    }
    assert.ok(inspectedFin);assert.equal(s.pacificTide.animal,'dolphin');assert.equal(s.pacificTide.coconut,'floating');
    await shot('floating');await reload('floating');
    await act('examine coconut',()=>object('west_beach:floating-fruit'),{choice:'#tide-point'});
    const thrown=await act('point at coconut',()=>button('#tide-point'));
    assert.equal(thrown.pacificTide.coconut,'ground');assert.ok(!thrown.inventory.includes('coconut'));
    await shot('landed');
    const ground=thrown.objects.find(o=>o.itemId==='coconut');
    assert.ok(ground,'new ground item');
    const cmd=ground.actions[0].command;
    if(cmd==='examine coconut')await act(cmd,()=>object(ground.id));
    const picked=await act('take coconut',()=>touch?object(ground.id):page.keyboard.press('f'),{score:3});
    assert.equal(picked.inventory.filter(id=>id==='coconut').length,1);
    assert.equal(picked.pacificTide.coconut,'carried');
    await reload('carried');await shot('carried');
    await pause();
    if(touch)await tab.tap();else await tab.click();
    const [download]=await Promise.all([page.waitForEvent('download'),button('#export-save')]);
    const exportPath=join(output,input+'-coconut-carried.json');
    await download.saveAs(exportPath);
    const exported=JSON.parse(await readFile(exportPath)).engine.state;
    assert.equal(exported.room,'west_beach');assert.equal(exported.turns,picked.turns);
    assert.equal(exported.score,picked.score);assert.equal(exported.itemLoc.coconut,'inventory');
  }catch(e){await shot('failure');steps.push({failure:e.message,state:await state()});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.steps.length).join(' / '));
}catch(e){
  await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;
}finally{await browser.close();}
