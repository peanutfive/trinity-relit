// Run after browser-vertex-gnomon with the same QA_OUTPUT. Reuse the
// unmodified save exported during the played route, not a staged puzzle.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'/tmp/trinity-hd2d-qa';
const saved=resolve(out,'vertex-mismatched.json');
const turns=JSON.parse(await readFile(saved)).engine.state.turns;
const browser=await chromium.launch({headless:true});
try{
  for(const [name,width,height] of [['desktop',1280,820],['narrow',390,844]]){
    const page=await browser.newPage({viewport:{width,height}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const key=k=>page.keyboard.press(k);
    const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const shot=async id=>page.screenshot({path:resolve(out,name+'-'+id+'.png')});
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await page.click('#start');
    await key('Escape');await page.getByRole('tab',{name:'探索进度'}).click();
    await page.locator('#save-file').setInputFiles(saved);
    await page.waitForFunction(()=>{
      const s=JSON.parse(window.render_game_to_text());
      return s.room==='vertex' && !s.processing && s.mode!=='paused';
    });
    for(let i=0;i<12 && (await state()).mode==='dialogue';i++)await key('f');
    assert.equal((await state()).mode,'exploring');
    await key('h');
    assert.match((await state()).hint,/方向正好相反/);
    await shot('thread-help');
    await key('Escape');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).player.y<=190);
    await page.keyboard.up('w');
    const before=await state();
    await key('Tab');
    assert.notEqual((await state()).nearby,before.nearby);
    await key('Shift+Tab');
    assert.equal((await state()).nearby,before.nearby);
    for(let n=0;n<5&&(await state()).nearby!=='螺纹孔';n++)await key('Tab');
    assert.equal((await state()).nearby,'螺纹孔');
    await key('i');
    await page.getByRole('button',{name:'日晷指针',exact:true}).click();
    assert.equal((await state()).turns,turns);
    assert.match(await page.locator('#hint').innerText(),/装入指针/);
    await shot('socket');
    await key('f');
    await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='dialogue');
    const result=await state();
    assert.match(result.dialogue.text,/螺纹对不上/);
    assert.ok(result.inventory.includes('gnomon'));
    assert.equal(result.score,before.score);
    await page.waitForTimeout(510);
    await shot('threads');
    assert.deepEqual(errors,[]);
    console.log(name,'PASS',result.room,result.lastCommand,result.turns);
    await page.close();
  }
}finally{await browser.close();}
