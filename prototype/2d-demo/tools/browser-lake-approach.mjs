// Start from an unmodified lake export of browser-smoke --lake-checkpoint.
// Import through the menu. No mutations to the engine, clock or storage.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'/tmp/trinity-lake';
const source=resolve(process.env.PLAYED_LONG_WATER_SAVE||out+'/long-water-played.json');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
  for(const [name,width,height,touch] of [['desktop',1200,740,false],['phone',390,844,true]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
    p.setDefaultTimeout(7500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const tick=ms=>p.evaluate(ms=>window.advanceTime(ms),ms);
    const key=k=>p.keyboard.press(k);
    const shot=async id=>p.screenshot({path:out+'/'+name+'-'+id+'.png'});
    const point=async(x,y)=>{
      const box=await p.locator('canvas').boundingBox();
      const coords=[box.x+x*box.width/480,box.y+y*box.height/288];
      if(touch)await p.touchscreen.tap(...coords);else await p.mouse.click(...coords);
    };
    async function settle(pages=[]){
      for(let i=0;i<110;i++){
        const s=await state();
        if(s.processing){await p.waitForTimeout(40);continue;}
        if(s.mode==='dialogue'){pages.push(s.dialogue.text);await key('f');continue;}
        if(s.narrative.busy||s.navigation.path.length){await tick(250);continue;}
        await tick(600);return state();
      }
      throw Error('Still moving');
    }
    async function saves(){
      await key('Escape');
      await p.getByRole('tab',{name:'探索进度'}).click();
    }
    async function shore(){
      await saves();
      await p.locator('#save-file').setInputFiles(source);
      await p.waitForFunction(()=>{
        const s=JSON.parse(window.render_game_to_text());
        return s.room==='long_water' && s.storyClock.phase===0 && !s.processing && s.mode!=='paused';
      });
      return settle();
    }
    await p.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await p.click('#start');await settle();
    await shore();
    for(const x of [273,375]){
      await point(x,x===273?172:207);
      const water=await settle();
      assert.equal(water.room,'wading',JSON.stringify([name,x,water.player,water.lastCommand]));
      assert.equal(water.storyClock.phase,1);
      await shore();
    }
    for(let i=0;i<2;i++){await key('r');await settle();}
    await point(280,62);
    const pages=[];
    const reveal=await settle(pages);
    assert.equal(reveal.lastCommand,'examine missile');
    assert.equal(reveal.storyClock.phase,3);
    assert.equal(pages.filter(t=>t.includes('导弹并非完全静止')).length,1);
    assert.ok(pages.some(t=>t.includes('白色的门')));
    await point(touch?337:320,122);
    const inspect=await settle();
    assert.equal(inspect.lastCommand,'examine door');
    await shot('bank');
    if(touch)await point(320,120);else await key('f');
    const wet=await settle();
    assert.equal(wet.room,'wading',JSON.stringify([name,wet.lastCommand,wet.nearby,wet.player]));
    assert.equal(wet.storyClock.phase,5);
    await point(278,202);
    const ready=await settle();
    assert.equal(ready.storyClock.phase,6);
    await shot('threshold');
    if(touch)await point(278,202);else await key('f');
    const finish=await settle();
    assert.equal(finish.room,'meadow');
    assert.ok(!finish.inventory.includes('gnomon'));
    await p.reload();
    await p.click('#continue-save');
    await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).room==='meadow');
    await settle();
    await saves();
    const back=p.locator('#return-to-garden');
    assert.ok(await back.isVisible());
    p.once('dialog',d=>d.dismiss());
    await back.click();
    assert.equal((await state()).room,'meadow');
    p.once('dialog',d=>d.accept());
    await back.click();
    await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).room==='lancaster_walk');
    const prior=await settle();
    assert.ok(!prior.flags.includes('in_pram')&&!prior.flags.includes('pram_broken'));
    assert.ok(prior.inventory.includes('gnomon')&&prior.inventory.includes('umbrella'));
    await shot('before-boarding');
    await saves();
    assert.ok(!await back.isVisible());
    assert.deepEqual(errors,[]);
    console.log(name,'PASS water, missile, door, meadow, reload, cancel and retry',prior.turns);
    await p.close();
  }
}finally{await browser.close();}
