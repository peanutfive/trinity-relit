// Regression for the independent first play. Start from an empty browser;
// click the ordinary toy boat that was previously mistaken for a north exit.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.env.QA_OUTPUT||'/tmp/trinity-first-look';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
  for(const [name,width,height,touch] of [['desktop',1200,740,false],['narrow',390,844,true]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const state=()=>p.evaluate(()=>JSON.parse(window.render_game_to_text()));
    const tick=ms=>p.evaluate(ms=>window.advanceTime(ms),ms);
    const key=k=>p.keyboard.press(k);
    const shot=async id=>{await tick(5);await p.screenshot({path:out+'/'+name+'-'+id+'.png'});};
    const point=async(x,y)=>{
      const box=await p.locator('canvas').boundingBox();
      const coords=[box.x+x*box.width/480,box.y+y*box.height/288];
      if(touch)await p.touchscreen.tap(...coords);else await p.mouse.click(...coords);
    };
    async function settle(){
      for(let i=0;i<95;i++){
        const s=await state();
        if(s.processing){await p.waitForTimeout(40);continue;}
        if(s.mode==='dialogue'){await key('f');continue;}
        if(s.narrative.busy||s.navigation.path.length){await tick(250);continue;}
        await tick(600);return state();
      }
      throw Error('Still moving');
    }
    const walk=async(x,y,room)=>{
      await point(x,y);
      const s=await settle();
      assert.equal(s.room,room,JSON.stringify([x,y,s.room,s.player,s.lastCommand]));
    };
    await p.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await p.click('#start');await settle();
    const start=await state();
    await key('i');await key('x');
    assert.equal((await state()).mode,'exploring');
    await key('i');await key('f');
    assert.ok((await state()).heldItem);
    await key('i');await key('x');
    assert.equal((await state()).heldItem,null);
    assert.equal((await state()).turns,start.turns);
    await walk(251,88,'the_wabe');
    await walk(240,16,'round_pond');
    await shot('fleet');
    const before=await state();
    await point(238,104);
    const seen=await settle();
    assert.equal(seen.room,'round_pond');
    assert.equal(seen.lastCommand,'examine boats');
    assert.equal(seen.objects.filter(o=>o.kind==='paper_bird').length,1);
    assert.ok(!seen.inventory.includes('paper_bird'));
    await shot('bird');
    if(touch)await point(300,162);else await key('f');
    const got=await settle();
    assert.ok(got.inventory.includes('paper_bird'),got.lastCommand);
    assert.equal(got.objects.filter(o=>o.kind==='paper_bird'||o.kind==='paper_boat').length,0);
    await walk(24,46,'black_lion_gate');
    await walk(470,199,'inverness_terrace');
    await walk(468,98,'lancaster_gate');
    const hint=async()=>{
      const start=await state();
      await key('h');
      const result=await state();
      assert.equal(result.turns,start.turns);await key('Escape');
      return result.hint;
    };
    assert.match(await hint(),/妇人/);
    assert.doesNotMatch(await hint(),/树枝|花径|踢/);
    await key('h');await shot('before-gust');await key('Escape');
    await key('r');await settle();
    assert.match(await hint(),/树枝/);
    await key('h');await shot('after-gust');await key('Escape');
    await walk(240,273,'lancaster_walk');
    await walk(216,3,'lancaster_gate');
    await walk(240,273,'lancaster_walk');
    await walk(237,279,'flower_walk');
    const feet=(await state()).player;
    assert.ok(feet.y>=90 && feet.y<=110 && feet.x>=226 && feet.x<=255,JSON.stringify(feet));
    await shot('flower-arrival');
    await walk(245,22,'lancaster_walk');
    assert.deepEqual(errors,[]);
    console.log(name,'PASS',before.room,seen.lastCommand,got.lastCommand,'umbrella');
    await p.close();
  }
}finally{await browser.close();}
