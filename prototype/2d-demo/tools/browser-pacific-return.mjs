// Continue from an exported west-shore save made after the dolphin's toss.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_COCONUT_DIR||join(evidence,'t83-island-handoff');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-pacific-return');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-coconut-carried.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'west_beach');assert.equal(saved.itemLoc.coconut,'inventory');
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
  function keep(s){assert.equal(s.inventory.filter(id=>id==='coconut').length,1);assert.equal(s.score,saved.score);}
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');await button('#start');await settle();await menu();
    await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room==='west_beach');await settle();
    for(const destination of ['south_beach','bottom_scaffold','scaffold','wabe_mesa']){
      const before=await state(),exit=before.exits.find(e=>e.target===destination&&!e.locked);
      assert.ok(exit,'出口 '+destination);
      if(destination==='wabe_mesa' && !touch){
        await point(163,144);
        await waitFor(s=>Math.hypot(s.player.x-163,s.player.y-144)<5&&!s.navigation.path.length);
        await page.keyboard.down('w');
        try{await waitFor(s=>s.nearby==='白门');}finally{await page.keyboard.up('w');}
        await page.keyboard.press('f');
      }else if(destination==='wabe_mesa')await point(163,72);
      else await point(exit.x,exit.y);
      await waitFor(s=>s.room===destination);
      const {s,lines}=await settle();keep(s);
      if(destination==='wabe_mesa')assert.equal(s.lastCommand,'enter white door');
      assert.equal(s.turns,before.turns+1,destination);assert.equal(s.navigation.arrival.fromRoom,before.room);
      records.push({room:s.room,turns:s.turns,score:s.score,watch:s.pacificWatch,inventory:s.inventory,lines});
    }
    const mesa=await state();assert.equal(mesa.mesaDoor.gone,true);assert.equal(mesa.pacificWatch.kind,'flashing');
    assert.ok(!mesa.exits.some(e=>e.target==='scaffold'));
    await page.reload();await button('#continue-save');await waitFor(s=>s.room==='wabe_mesa');await settle();
    if(touch){await menu();await button('#menu-bag');}else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'椰子',exact:true}));assert.equal((await state()).turns,mesa.turns);
    await button('#held-item');await waitFor(s=>s.lastCommand==='examine coconut');
    const {s,lines}=await settle();keep(s);assert.equal(s.turns,mesa.turns+1);
    assert.match(lines.join(' '),/饱满多汁|plump and juicy/);
    records.push({command:s.lastCommand,turns:s.turns,lines});
    await page.screenshot({path:join(output,input+'-returned.png')});
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,input+'-returned.json'),raw);
  }finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS desktop / touch');
}finally{await browser.close();}
