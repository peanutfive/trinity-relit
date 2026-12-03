// Play both routes from the real checkpoint saved after adding milk to the pot.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_COCONUT_DIR||join(evidence,'t86-cottage-coconut-closeup');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-hive-observation');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-offered.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'cottage');assert.equal(saved.itemLoc.coconut,'inventory');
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
  async function command(cmd,gesture,{to,choice,reply}={}){
    const before=await state();await gesture();
    await waitFor(s=>s.turns>before.turns && s.lastCommand===cmd);
    let lines=[],s;
    if(choice){
      for(let i=0;i<30&&!await page.locator('#'+choice).isVisible();i++){
        const now=await state();assert.equal(now.mode,'dialogue',choice);lines.push(now.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator('#'+choice).isVisible(),choice);s=await state();lines.push(s.dialogue.text);
    }else ({s,lines}=await settle());
    assert.equal(s.room,to??before.room,cmd);
    if(to)assert.equal(s.navigation.arrival.fromRoom,before.room);
    assert.equal(s.turns,before.turns+1,cmd);assert.equal(s.score,saved.score,cmd);
    assert.deepEqual(s.inventory,before.inventory,cmd);
    if(reply)assert.match(lines.join(' '),reply,cmd);
    records.push({cmd,room:s.room,turns:s.turns,lines});return s;
  }
  async function route(to){
    const s=await state(),exit=s.exits.find(e=>e.target===to&&!e.locked);assert.ok(exit,s.room+' → '+to);
    for(let i=0;i<4;i++)await tick();
    if(to==='cottage'||s.room==='cottage')
      return command('enter front door',()=>tap(s.room+':front-threshold'),{to});
    return command(exit.dir,()=>point(exit.x,exit.y),{to});
  }
  async function lookHive(selected,cmd,reply,useF){
    const id='hive-'+selected;
    if(useF){
      await point(322,183);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-322,s.player.y-183)<9);
      await page.keyboard.down('w');await page.evaluate(()=>window.advanceTime(18));await page.keyboard.up('w');
      assert.equal((await state()).nearby,'蜂巢');
    }
    const hive=await command('examine hive',useF?()=>page.keyboard.press('f'):()=>tap('under_cliff:hive'),{choice:id,reply:/灰色.*蜂巢|gray mass/i});
    assert.ok(!hive.objects.some(o=>['bee','bees','cliff_bees','honey'].includes(o.kind)));
    await command(cmd,()=>button('#'+id),{reply});
  }
  async function reload(label){
    const before=await state();await page.reload();await button('#continue-save');await waitFor(s=>s.room===before.room&&s.turns===before.turns);const {s}=await settle();
    assert.deepEqual(s.inventory,before.inventory);assert.equal(s.score,saved.score);
    assert.deepEqual(s.cottageCage,before.cottageCage);records.push({reload:label,room:s.room,turns:s.turns});
  }
  async function save(label){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,input+'-'+label+'.json'),raw);
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await menu();
    await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room==='cottage'&&s.turns===saved.turns);await settle();
    const first=await state();assert.equal(first.cottageCage.magpie,true);assert.equal(first.cottageDoors.frontOpen,true);
    await command('examine cage',()=>tap('cottage:cage'),{choice:'cage-magpie'});
    await command('examine magpie',()=>button('#cage-magpie'),{choice:'magpie-listen'});
    await command('listen to magpie',()=>button('#magpie-listen'),{reply:/蜂蜜|honey/i});
    for(const via of ['chasms_brink','craters_edge']){
      await route('bluff');await route(via);await route('under_cliff');
      await shot('hive-'+via);await save('hive-'+via);
      if(via==='chasms_brink'){
        await reload('at-hive');
        await lookHive('opening','examine opening',/巢底.*黑洞|dark opening/i,!touch);
        await lookHive('bees','examine bees',/看不见蜜蜂|can.t see any bees/i,false);
        await lookHive('listen','listen to hive',/岩壁.*低鸣|frightening drone/i,false);
      }else{
        await lookHive('listen-bees','listen to bees',/耳朵发响|ears ring/i,!touch);
        await lookHive('smell','smell hive',/甜香|sweet odor/i,false);
      }
      await route(via);await route('bluff');await route('cottage');
    }
    await save('returned');await reload('returned');
    // Start a separate branch before the cage has ever been inspected. The
    // same visible cage now gives the empty-cage dialogue after the bird leaves.
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room==='cottage'&&s.turns===saved.turns&&s.mode!=='paused');await settle();
    const empty=await command('open cage',()=>tap('cottage:cage-door'),{reply:/喜鹊.*门|magpie/i});
    assert.equal(empty.cottageCage.magpie,false);assert.equal(empty.cottageCage.here,true);
    await command('examine cage',()=>tap('cottage:cage'),{choice:'cage-look-in'});
    assert.equal(await page.locator('#cage-magpie').count(),0);
    assert.equal(await page.locator('#magpie-listen').count(),0);
    await command('look in cage',()=>button('#cage-look-in'),{reply:/没什么特别|nothing special/i});
    await shot('empty-cage');await reload('released');
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
