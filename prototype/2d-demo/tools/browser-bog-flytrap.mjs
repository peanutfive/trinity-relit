// Real cottage saves from the two honey outcomes exercise the same returning bee.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_HONEY_DIR||join(evidence,'t88-t89-hand-final');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-bog-flytrap');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+(touch?'-honey-at-cottage.json':'-honey-offered.json'));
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
  const trap='north_bog:flytrap';
  const advance=ms=>page.evaluate(n=>window.advanceTime(n),ms);
  const bee=s=>s.objects.filter(o=>o.id.endsWith(':hive-bee'));
  async function act(cmd,input,{to,reply,choice}={}){
    const before=await state();await input();
    await waitFor(s=>s.lastCommand===cmd&&s.turns>before.turns);
    if(to==='north_bog' && !before.northBogTrap.beeCaught && (await state()).northBogTrap.beeCaught){
      await advance(370);await shot('bee-approaching');
      await advance(455);await shot('bee-over-jaws');
      await advance(385);await shot('jaws-catching');
    }
    let lines=[],s;
    if(choice){
      for(let i=0;i<30&&!await page.locator('#'+choice).isVisible();i++){
        const now=await state();assert.equal(now.mode,'dialogue',choice);lines.push(now.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator('#'+choice).isVisible(),choice);s=await state();lines.push(s.dialogue.text);
    }else ({s,lines}=await settle());
    assert.equal(s.room,to??before.room,cmd);assert.equal(s.score,before.score,cmd);
    assert.equal(s.turns,before.turns+1,cmd);assert.deepEqual(s.inventory,before.inventory,cmd);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room,cmd);
    if(reply)assert.match(lines.join(' '),reply,cmd);
    if(s.northBogTrap.beeCaught){assert.equal(s.hiveOpening.beeVisible,false);assert.equal(bee(s).length,0);}
    records.push({command:cmd,room:s.room,turns:s.turns,score:s.score,trap:s.northBogTrap,lines});
    return s;
  }
  async function travel(to){
    const s=await state(),e=s.exits.find(e=>e.target===to&&!e.locked);assert.ok(e,s.room+' → '+to);
    for(let i=0;i<4;i++)await tick();
    if(to==='cottage'||s.room==='cottage')return act('enter front door',()=>tap(s.room+':front-threshold'),{to});
    return act(e.dir,()=>point(e.x,e.y),{to});
  }
  async function backup(label){
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    const path=join(output,input+'-'+label+'.json');await writeFile(path,raw);return path;
  }
  async function importSave(path){
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(path);
    const expected=JSON.parse(await readFile(path)).engine.state;
    await waitFor(s=>s.room===expected.room&&s.turns===expected.turns&&s.mode!=='paused');const {s}=await settle();
    assert.equal(s.score,expected.score);records.push({loaded:s.room,turns:s.turns,trap:s.northBogTrap});
  }
  async function reload(label){
    const before=await state();await page.reload();await button('#continue-save');await waitFor(s=>s.room===before.room&&s.turns===before.turns);
    const {s}=await settle();assert.deepEqual(s.northBogTrap,before.northBogTrap);assert.deepEqual(s.inventory,before.inventory);
    assert.deepEqual(s.hiveOpening,before.hiveOpening);records.push({reload:label,turns:s.turns,trap:s.northBogTrap});
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await importSave(file);
    assert.equal((await state()).inventory.includes('honey'),touch);
    await travel('bluff');const brink=await travel('chasms_brink');
    assert.equal(brink.hiveOpening.beeVisible,true);assert.equal(bee(brink).length,1);
    const caught=await travel('north_bog');
    assert.equal(caught.northBogTrap.beeCaught,true);
    assert.equal(caught.northBogTrap.remaining,10);assert.equal(caught.northBogTrap.open,false);
    const stored=await backup('caught');await reload('caught');
    await advance(2200);await shot('closed');
    if(!touch){
      await point(284,154);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-284,s.player.y-154)<8);
      await page.keyboard.down('w');await advance(24);await page.keyboard.up('w');
      assert.equal((await state()).nearby,'捕蝇草');
    }
    for(let n=1;n<=10;n++){
      const s=await act('examine flytrap',touch?()=>tap(trap):()=>page.keyboard.press('f'),{reply:/紧闭.*双颚|tightly closed/i});
      assert.equal(s.northBogTrap.remaining,10-n);assert.equal(s.northBogTrap.open,n===10);
      if(n===5)await reload('half-time');
      if(n===10)assert.match(records.at(-1).lines.join(' '),/慢慢重新张开|slowly reopen/i);
    }
    await point(257,163);await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-257,s.player.y-163)<8);
    await advance(1400);await shot('reopened');
    const back=await travel('chasms_brink');assert.equal(back.hiveOpening.beeVisible,false);
    if(touch){await travel('under_cliff');await travel('craters_edge');}
    await travel('bluff');await travel('cottage');await backup('safe-at-cottage');
    await importSave(stored);await travel('chasms_brink');await travel('north_bog');
    const resumed=await state();assert.equal(resumed.northBogTrap.remaining,8);
    assert.equal(resumed.inventory.includes('coconut'),true);
    await backup('safe-at-bog');
    // An undisturbed hive checkpoint from the preceding chapter provides the
    // independent control. Its player never brought a bee to the bog.
    const quiet=join(evidence,'t87-hive-final',input+'-hive-chasms_brink.json');
    await importSave(quiet);await travel('chasms_brink');const calm=await travel('north_bog');
    assert.equal(calm.northBogTrap.open,true);assert.equal(calm.northBogTrap.beeCaught,false);
    await act('examine flytrap',()=>tap(trap),{choice:'flytrap-touch',reply:/张开的双颚|open jaws/i});
    const touched=await act('touch flytrap',()=>button('#flytrap-touch'),{reply:/合拢|snap shut/i});
    assert.equal(touched.northBogTrap.remaining,9);
    for(let n=1;n<=9;n++){
      const s=await act('examine flytrap',()=>tap(trap));assert.equal(s.northBogTrap.remaining,9-n);
      assert.equal(s.northBogTrap.open,n===9);assert.equal(s.northBogTrap.beeCaught,false);
    }
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
