// Both starting saves were earned through the regular T69 browser routes.
// Remaining movement and puzzle actions are performed in the browser.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter } from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const desktop=process.env.PLAYED_SPADE_ICE||join(evidence,'t69-ice-icicle-browser-release','desktop-spade-ice-held-played.json');
const mobile=process.env.PLAYED_UMBRELLA_ICE||join(evidence,'t69-ice-icicle-browser-release','mobile-umbrella-ice-held-played.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-crater-metal');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const metal='crater:metal', caveExit='ice_cavern:exit', descent='craters_edge:descent', ascent='crater:ascent';
const reports=[],errors=[];
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});

async function replay(name,file,touch=false) {
  const original=JSON.parse(await readFile(file,'utf8')).engine.state;
  assert.equal(original.itemLoc.icicle,'inventory');
  assert.equal(original.room,'ice_cavern');
  if(!touch)assert.equal(original.itemLoc.spade,'inventory');
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',err=>errors.push(name+': '+err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(name+': '+msg.text());});
  page.on('response',res=>{if(res.status()>=400)errors.push(name+': '+res.status()+' '+res.url());});
  const records=[];
  reports.push({name,file,score:original.score,turns:original.turns,records});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const saveData=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const get=(s,id)=>s.objects.find(item=>item.id===id);
  const clumps=s=>s.objects.filter(item=>item.itemId==='lump'&&item.visual!==false);
  const press=locator=>touch?locator.tap():locator.click();
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});

  async function until(predicate,label) {
    for(let frame=0;frame<200;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.player));
  }
  async function readDialogue(label) {
    const text=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待场景反馈');
      if(s.mode==='dialogue'){
        text.push(await page.locator('#text').innerText());
        if(label)await shot(label+'-'+text.length);
        await press(page.locator('#next'));
      }else if(s.narrative.busy)await tick(100);
      else return {s,text};
    }
    throw Error('对白仍未结束');
  }
  async function click([x,y]) {
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }
  async function tap(id) {
    const target=typeof id==='object'?id:get(await state(),id);
    assert.ok(target,'缺少实景触点 '+id);
    await click(target.pointerShape?pointerCenter(target):[target.x,target.y-5]);
  }
  async function act(command,action,{to,score=0,pages,motion,turns=1}={}) {
    const before=await state();
    await action();
    await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room||s.mode==='dialogue'),'执行 '+command);
    if(motion){
      await tick(500);
      assert.equal((await state()).craterSteam,true);
      await shot(motion);
    }
    const {s,text}=await readDialogue(pages);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to??before.room);
    assert.equal(s.turns,before.turns+turns,command);
    assert.equal(s.score,before.score+score,command);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room,command);
    assert.equal(s.dead,false);
    records.push({from:before.room,to:s.room,command,turns:s.turns,score:s.score,icicle:s.icicle,metal:s.craterMetal,text});
    return {s,text};
  }
  async function road(dir,to) {
    const s=await state();
    const exit=s.exits.find(e=>e.dir===dir&&e.target===to&&!e.locked);
    assert.ok(exit,s.room+' '+dir+'→'+to);
    await tick(550);
    return act(dir,()=>click([exit.x,exit.y]),{to});
  }
  async function passage(id,command,to) {
    const before=await state();
    await tap(id);
    const first=await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room||s.mode==='dialogue'),id);
    const {s,text}=await readDialogue();
    records.push({from:before.room,to:s.room,command:s.lastCommand,turns:s.turns,score:s.score,icicle:s.icicle,metal:s.craterMetal,text});
    if(first.lastCommand===command){
      assert.equal(s.room,to);
      assert.equal(s.turns,before.turns+1);
      assert.equal(s.score,before.score);
      assert.equal(s.navigation.arrival?.fromRoom,before.room);
      return {s,text};
    }
    assert.match(first.lastCommand,/^(look|examine )/);
    assert.equal(s.room,before.room);
    return act(command,()=>tap(id),{to});
  }
  async function holdItem(id,name) {
    if((await state()).heldItem===id)return;
    if(touch){
      const box=await page.locator('canvas').boundingBox();
      const input=await page.context().newCDPSession(page);
      try{
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
          {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1},
        ]});
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await input.detach();}
      await page.locator('#menu-bag').tap();
    }else await page.keyboard.press('i');
    await press(page.getByRole('button',{name,exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  async function reload(label) {
    const before=await state();
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩 '+label);
    const {s}=await readDialogue();
    assert.equal(s.turns,before.turns,label);
    assert.equal(s.score,before.score,label);
    assert.deepEqual(s.inventory,before.inventory,label);
    assert.deepEqual(s.icicle,before.icicle,label);
    assert.deepEqual(s.craterMetal,before.craterMetal,label);
    records.push({reload:label,room:s.room,turns:s.turns,icicle:s.icicle,metal:s.craterMetal});
    return s;
  }
  async function exportPlayed(label) {
    const save=await saveData();
    assert.equal(save.engine.state.itemLoc.lump,'inventory');
    assert.equal(save.engine.state.itemLoc.spade,'inventory');
    await writeFile(join(output,label+'-played.json'),JSON.stringify(save,null,2));
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));await readDialogue();
    await page.keyboard.press('Escape');
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===original.room&&s.mode!=='paused'&&!s.processing,'导入真实取冰档');
    let s=(await readDialogue()).s;
    assert.equal(s.turns,original.turns);
    assert.equal(s.score,original.score);
    assert.equal(s.icicle.warmTurns,0);
    const outside=get(s,caveExit);
    assert.ok(outside);
    ({s}=await passage(caveExit,outside.actions[0].command,'waterfall'));
    assert.equal(s.icicle.warmTurns,1);
    ({s}=await road('e','south_bog'));
    assert.equal(s.icicle.warmTurns,2);
    ({s}=await road(s.flipped?'w':'e','bottom_of_stairs'));
    assert.equal(s.icicle.warmTurns,3);
    if(name!=='no-refreeze'){
      const summit=await passage('bottom_of_stairs:stairs','u','vertex');
      assert.equal(summit.s.icicle.warmTurns,0);
      assert.match(summit.text.join(' '),/冻硬|变硬/);
      await shot('ice-refrozen-on-summit');
      await reload('refrozen');
      ({s}=await passage('vertex:stairs','d','bottom_of_stairs'));
      // One 2D staircase input crosses two temperatures along its descent.
      assert.equal(s.icicle.warmTurns,2);
    }
    await road('ne','under_cliff');
    await road('e','craters_edge');
    const floor=await passage(descent,'d','crater');
    s=floor.s;
    assert.equal(s.craterMetal.hot,true);
    assert.equal(clumps(s).length,1);
    assert.ok(!s.inventory.includes('lump'));
    await shot('hot-lump');
    if(name==='no-refreeze'){
      assert.equal(s.icicle.melted,true);
      assert.match(floor.text.join(' '),/粉碎|碎/);
      await reload('crater-without-ice');
      return;
    }
    assert.equal(s.icicle.warmTurns,5);
    assert.equal(s.icicle.carried,true);
    await reload('warm-ice-on-crater-floor');
    if(name==='bare-hand'){
      assert.notEqual((await state()).heldItem,'icicle');
      const result=await act('examine lump',()=>tap(metal),{pages:'bare-hand-ice-shatters'});
      assert.match(result.text.join(' '),/粉碎|碎/);
      assert.equal(result.s.icicle.melted,true);
      const trying=await act('touch lump',()=>page.keyboard.press('f'),{pages:'bare-hand-burn'});
      assert.match(trying.text.join(' '),/烫|灼/);
      assert.equal(trying.s.craterMetal.hot,true);
      assert.equal(clumps(trying.s).length,1);
      assert.ok(!trying.s.inventory.includes('lump'));
      await reload('burned-and-ice-shattered');
      return;
    }

    const beforeHolding=(await state()).turns;
    await holdItem('icicle','冰锥');
    assert.equal((await state()).turns,beforeHolding);
    const chill=await act('put icicle on lump',()=>tap(metal),{score:3,pages:'cooling',motion:'steam-midway'});
    assert.equal(chill.s.icicle.melted,true);
    assert.equal(chill.s.craterMetal.hot,false);
    assert.equal(chill.s.craterMetal.cooled,true);
    assert.equal(clumps(chill.s).length,1);
    assert.ok(!chill.s.inventory.includes('lump'));
    await tick(1300);
    assert.equal((await state()).craterSteam,false);
    await shot('cooled-on-floor');
    await reload('cold-metal-before-pickup');
    ({s}=await act('take lump',()=>tap(metal),{score:1}));
    assert.equal(s.inventory.filter(id=>id==='lump').length,1);
    assert.equal(s.craterMetal.held,true);
    assert.equal(clumps(s).length,0);
    assert.equal(s.score,original.score+4);
    await reload('carrying-cold-metal');
    if(!touch){
      await holdItem('lump','金属块');
      await page.keyboard.press('i');
      const dropped=await act('drop lump',()=>press(page.locator('#inventory-drop')));
      assert.equal(dropped.s.craterMetal.embedded,false);
      assert.equal(clumps(dropped.s).length,1);
      const placed=clumps(dropped.s)[0];
      const restored=await reload('dropped-metal');
      assert.deepEqual(clumps(restored).map(o=>[o.id,o.x,o.y]),[[placed.id,placed.x,placed.y]]);
      await act('take lump',()=>tap(placed.id));
    }
    await shot('magnet-carried');
    if(!touch)await exportPlayed('desktop-crater-magnet-and-spade');
    ({s}=await passage(ascent,'u','craters_edge'));
    assert.ok(s.inventory.includes('lump'));
    assert.equal(s.score,original.score+4);
    if(!touch)await exportPlayed('desktop-rim-magnet-and-spade');
    else assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  await replay('desktop-cool',desktop);
  await replay('touch-cool',mobile,true);
  await replay('bare-hand',desktop);
  await replay('no-refreeze',desktop);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
