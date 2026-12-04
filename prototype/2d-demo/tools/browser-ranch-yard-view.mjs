import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-yard-view');
const checkpoint=process.env.PLAYED_SOUTH_BANK || fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t104-final-portrait-optics/south-bank-played.json',import.meta.url));
const saved=JSON.parse(await readFile(checkpoint)).engine.state;
const routeOnly=process.argv.includes('--route-only');
assert.equal(saved.room,'south_reservoir');
assert.equal(saved.itemLoc.binoculars,'inventory');
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function replay(touch) {
  const device=touch?'touch':'desktop',records=[];
  reports.push({device,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const press=locator=>touch?locator.tap():locator.click();
  const button=id=>press(page.locator(id));
  const shot=name=>page.screenshot({path:join(output,device+'-'+name+'.png')});
  const packet=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  async function until(test,label,ms=60) {
    for(let i=0;i<290;i++){const s=await state();if(!s.processing&&test(s))return s;await tick(ms);}
    const s=await state();throw Error(label+' '+JSON.stringify([s.room,s.mode,s.lastCommand,s.player,s.nearby,s.narrative]));
  }
  async function drain(){
    const pages=[];
    for(let i=0;i<150;i++){
      const s=await until(()=>true,'操作中');
      if(s.narrative.busy)await tick(100);
      else if(s.mode==='dialogue'){pages.push(s.dialogue.text);await button('#next');}
      else return {s,pages};
    }
    throw Error('叙事未结束');
  }
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+x*b.width,y:b.y+b.height*.45}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  async function openBag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await button('#tab-controls');await button('#menu-bag');
  }
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox(),at=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at);
  }
  async function prop(id){const s=await state();const o=s.objects.find(o=>o.id===id);assert.ok(o,id);return o;}
  async function tapProp(id){const o=await prop(id);await point(...pointerCenter(o));}
  async function keyFace(key,ms=16){await page.keyboard.down(key);try{await tick(ms);}finally{await page.keyboard.up(key);}}
  async function approach(id,look){
    const o=await prop(id);
    await point(o.x,o.y);
    await until(s=>!s.navigation.path.length,'走近 '+id);
    if(look)await keyFace(look);
    assert.equal((await state()).nearby,o.label,'F 锁定 '+id);
  }
  async function action(command,trigger,{to,entrance,screenshot,ramp}={}){
    const before=await state();await trigger();
    const after=await until(s=>s.lastCommand===command&&s.turns>before.turns,command);
    assert.equal(after.turns,before.turns+1);assert.equal(after.score,before.score);
    assert.equal(after.room,to || before.room);assert.deepEqual(after.inventory,before.inventory);
    if(to){assert.equal(after.navigation.arrival?.fromRoom,before.room);if(entrance)assert.equal(after.navigation.arrival?.entrance,entrance);}
    if(ramp && !routeOnly){
      for (const [seconds,label,scene] of [[.45,'depart',before.room],[1.55,'arrive',to]]) {
        const motion=await until(s=>s.narrative.currentEvent==='ranch_yard_ramp' && s.narrative.elapsed>=seconds,ramp,25);
        assert.equal(motion.narrative.sceneRoom,scene);
        await shot(ramp+'-'+label);records.push({ramp,event:motion.narrative.currentEvent,elapsed:motion.narrative.elapsed,scene});
      }
    }
    if(screenshot)await shot(screenshot);
    const {s,pages}=await drain();
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,pages,arrival:s.navigation.arrival});
    return {s,pages};
  }
  async function exportRoom(name){
    const before=await state();await menu();await press(page.getByRole('tab',{name:'探索进度'}));await button('#save-now');
    const data=await packet();assert.equal(data.engine.state.room,before.room);assert.equal(data.engine.state.turns,before.turns);
    const download=page.waitForEvent('download');await button('#export-save');await (await download).saveAs(join(output,device+'-'+name+'.json'));
    await page.reload();await button('#continue-save');
    const after=await until(s=>s.room===before.room&&s.turns===before.turns,'存档恢复');await drain();
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    records.push({save:name,room:after.room,turn:after.turns});
  }
  async function road(dir,to,entrance){
    const {exits}=await state();const exit=exits.find(e=>e.dir===dir&&e.target===to);assert.ok(exit,dir);
    await tick(550);await action(dir,()=>point(exit.x,exit.y),{to,entrance});
  }
  async function ramp(dir,to,entrance){
    const room=(await state()).room,id=room+':passage:'+dir;
    await action(dir,()=>tapProp(id),{to,entrance,ramp:dir==='w'?'ramp-up':'ramp-down'});
  }
  async function exploreYard(){
    const spots=[
      ['house',[29,86],/土坯|铁皮/],['wall',[142,215],/三四英尺/],
      ['reservoir',[336,145],/混凝土池壁/],['water',[403,125],/浑浊/],
    ];
    for(const [name,hit,description] of spots){
      const id='front_yard:'+name;
      if(!touch)await approach(id);
      const {pages}=await action('examine '+name,touch?()=>point(...hit):()=>page.keyboard.press('f'));
      assert.match(pages.join(' '),description);
    }
    await openBag();
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    for(const [name,hit] of spots){
      const id='front_yard:'+name,cmd='look at '+name+' through binoculars';
      if(!touch)await approach(id);
      const before=await state();
      if(touch)await point(...hit);else await page.keyboard.press('f');
      const view=await until(s=>s.lastCommand===cmd&&s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=.95,cmd,35);
      assert.equal(view.turns,before.turns+1);assert.deepEqual(view.inventory,before.inventory);
      await shot('lens-'+name);
      const {s,pages}=await drain();assert.equal(s.score,before.score);
      assert.equal(pages.some(line=>line.includes('调好焦距')),name!=='water');
      records.push({command:cmd,room:s.room,turn:s.turns,pages});
    }
    await button('#clear-hand');
  }
  async function readDoor(open,{listen=false}={}){
    const writing='front_deck:writing';
    if(!touch)await approach(writing);
    const before=await state();
    if(touch)await point(...(open?[109,53]:[101,57]));else await page.keyboard.press('f');
    const read=await until(s=>s.lastCommand==='read right door'&&s.turns===before.turns+1,'辨认右门字迹');
    assert.equal(read.room,'front_deck');assert.equal(read.score,before.score);assert.deepEqual(read.inventory,before.inventory);
    assert.equal(read.flags.includes('front_deck_right_door_open'),open);
    assert.match(read.dialogue.text,/擦净鞋底/);assert.ok(read.dialogue.text.includes(open?'开着':'关着'));
    await shot(open?'open-door-inscription':'closed-door-inscription');
    records.push({command:read.lastCommand,turn:read.turns,open,text:read.dialogue.text});
    if(listen){
      const choice=page.locator('#yard-listen');assert.ok(await choice.isVisible());
      const heard=await action('listen to right door',()=>press(choice));
      assert.match(heard.pages.join(' '),/没有动静/);
    }else await drain();
  }
  async function enterAndRetreat(){
    const before=await state();assert.ok(!before.flags.includes('front_deck_right_door_open'));
    await readDoor(false,{listen:true});
    await action('open right door',()=>point(102,75));
    await readDoor(true);
    const {s:inside}=await action('nw',()=>tapProp('front_deck:right-door:opening'),{to:'assembly_room',entrance:'e'});
    assert.equal(inside.closet.snake,'warning');assert.equal(inside.cottageCage.open,false);
    await exportRoom('assembly-room-played');
    const afterReload=await state();assert.deepEqual(afterReload.closet,inside.closet);
    await tick(3200);assert.equal((await state()).turns,inside.turns);
    const inner=await packet();assert.equal(inner.engine.state.itemLoc.dead_lemming,'cage');
    await shot('snake-warning');
    const {s:outside}=await action('e',()=>tapProp('assembly_room:front-door:opening'),{to:'front_deck',entrance:'nw'});
    assert.equal(outside.dead,false);assert.ok(!outside.flags.includes('ranch_snake_bitten'));
    assert.equal((await packet()).engine.state.itemLoc.dead_lemming,'cage');
    const {s:again}=await action('nw',()=>tapProp('front_deck:right-door:opening'),{to:'assembly_room',entrance:'e'});
    assert.equal(again.closet.snake,'warning');
    const {s:after}=await action('e',()=>tapProp('assembly_room:front-door:opening'),{to:'front_deck',entrance:'nw'});
    assert.ok(!after.flags.includes('ranch_snake_bitten'));
    if(process.argv.includes('--bird-exchange')){
      const {checkBirdExchange}=await import('./ranch-bird-exchange-check.mjs');
      await checkBirdExchange({page,state,openBag,press,button,point,until,drain,packet,shot,exportRoom,records});
    }
  }
  try {
    await page.goto(url);await button('#start');await drain();await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(checkpoint);await until(s=>s.room===saved.room&&s.turns===saved.turns,'导入南岸');await drain();
    await road('nw','front_yard','se');await exportRoom('front-yard-played');await shot('yard');
    if(!routeOnly)await exploreYard();
    await ramp('w','front_deck','e');await exportRoom('front-deck-played');await shot('deck');
    if(!routeOnly)await enterAndRetreat();
    await ramp('e','front_yard','w');await road('se','south_reservoir','nw');await exportRoom('returned-south-bank');
  } catch(error){await shot('failure');const s=await state();records.push({failure:error.message,state:s});throw error;}
  finally{await page.close();}
}
try{for(const touch of [false,true])await replay(touch);assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({checkpoint,reports,errors},null,2));}
catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({message:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
