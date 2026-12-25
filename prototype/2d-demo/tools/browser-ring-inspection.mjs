// From the unmodified export made by browser-vertex-gnomon.mjs.
// Select a physical marking without advancing time until confirmation.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'/tmp/trinity-hd2d-qa';
const browser=await chromium.launch({headless:true});
try{
  for(const [name,width,height,touch] of [['desktop',1280,820,false],['narrow',390,844,true],['landscape',844,390,true]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const key=k=>p.keyboard.press(k);
    const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const shot=async id=>p.screenshot({path:resolve(out,name+'-ring-'+id+'.png')});
    const point=async(x,y)=>{
      const box=await p.locator('canvas').boundingBox();
      const coords=[box.x+x*box.width/480,box.y+y*box.height/288];
      if(touch)await p.touchscreen.tap(...coords);else await p.mouse.click(...coords);
    };
    await p.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await p.click('#start');
    await key('Escape');await p.getByRole('tab',{name:'探索进度'}).click();
    await p.locator('#save-file').setInputFiles(resolve(out,'vertex-installed.json'));
    await p.waitForFunction(()=>{
      const s=JSON.parse(window.render_game_to_text());
      return s.room==='vertex'&&!s.processing&&s.mode!=='paused';
    });
    for(let i=0;i<12 && (await state()).mode==='dialogue';i++)await key('f');
    assert.equal((await state()).mode,'exploring');
    await point(286,132);
    const inspect=async()=>{
      await p.waitForFunction(()=>JSON.parse(window.render_game_to_text()).mode==='dialogue',null,{timeout:5000});
      for(let i=0;i<4&&!(await state()).dialInspection;i++)await key('f');
      const s=await state();
      assert.ok(s.dialInspection,s.lastCommand);
      return s;
    };
    const before=await inspect();
    assert.equal(before.lastCommand,'examine ring');
    const {x,y,radius}=before.dialInspection.box;
    await shot('before');
    if(!touch){
      await key('ArrowLeft');
      assert.equal((await state()).dialInspection.selection,before.dialInspection.symbol%7+1);
      await key('Escape');
    }else{
      await point(x,y-radius*.77);
      assert.equal((await state()).dialInspection.selection,1);
      await point(x,y);
    }
    assert.equal((await state()).dialInspection.selection,0);
    await point(x+radius*.60,y-radius*.48);
    assert.equal((await state()).dialInspection.selection,7);
    if(!touch){await key('a');await key('ArrowRight');}
    assert.equal((await state()).turns,before.turns);
    assert.equal((await state()).sundialSymbol,before.sundialSymbol);
    await shot('preview');
    if(touch)await p.tap('#next');else await key('f');
    const after=await inspect();
    assert.equal(after.lastCommand,'turn ring to seventh symbol');
    assert.equal(after.turns,before.turns+1);
    assert.equal(after.dialInspection.symbol,7);
    assert.equal(after.dialInspection.selection,0);
    await p.waitForTimeout(600);await shot('after');
    await key('f');
    assert.equal((await state()).mode,'exploring');
    assert.equal((await state()).dialInspection,null);
    assert.deepEqual(errors,[]);
    console.log(name,'PASS',before.turns,after.turns,after.lastCommand);
    await p.close();
  }
}finally{await browser.close();}
