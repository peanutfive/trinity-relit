import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-ranch-screen');
const sources=process.env.PLAYED_BATHROOM_DIR || fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t108t110-accepted/',import.meta.url));
const routeOnly=process.argv.includes('--route-only');
const roadTime=process.argv.includes('--road-time');
const cornerSources=process.env.PLAYED_NORTHWEST_DIR || fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t111t114-ui/',import.meta.url));
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function replay(touch) {
  const device=touch?'touch':'desktop',records=[];
  const checkpoint=roadTime?join(cornerSources,device+'-closed-gate-outside.json'):join(sources,device+'-bathroom-entry.json');
  const saved=JSON.parse(await readFile(checkpoint)).engine.state;
  assert.equal(saved.room,roadTime?'nw_ranch':'bathroom');assert.equal(saved.itemLoc.dead_lemming,'cage');
  reports.push({device,checkpoint,records});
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
  async function action(command,trigger,{to,entrance,screenshot,choice,turns=1}={}){
    const before=await state();await trigger();
    const after=await until(s=>s.lastCommand===command&&s.turns>before.turns,command);
    assert.equal(after.turns,before.turns+turns);assert.equal(after.score,before.score);
    assert.equal(after.room,to || before.room);
    assert.deepEqual(after.inventory,before.inventory);
    if(to){assert.equal(after.navigation.arrival?.fromRoom,before.room);if(entrance)assert.equal(after.navigation.arrival?.entrance,entrance);}
    if(screenshot){
      if(command.endsWith('through binoculars'))await until(s=>s.narrative.currentEvent==='ranch_focus' && s.narrative.elapsed>=1,'镜内取景',35);
      await shot(screenshot);
    }
    let s=after,pages=[];
    if(choice){
      for(let i=0;i<12&&!await page.locator(choice).isVisible();i++){
        s=await state();assert.equal(s.mode,'dialogue');pages.push(s.dialogue.text);await button('#next');
      }
      assert.ok(await page.locator(choice).isVisible(),choice);
      s=await state();pages.push(s.dialogue.text);
    }else ({s,pages}=await drain());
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
    assert.deepEqual(after.flags,before.flags);assert.deepEqual((await packet()).engine.state.itemLoc,data.engine.state.itemLoc);
    records.push({save:name,room:after.room,turn:after.turns});
  }
  async function road(dir,to,entrance,turns=1){
    const {exits}=await state();const exit=exits.find(e=>e.dir===dir&&e.target===to);assert.ok(exit,dir);
    await tick(550);await action(dir,()=>point(exit.x,exit.y),{to,entrance,turns});
  }


  const screen={slug:'screen-door',noun:'screen door',flag:'back_yard_screen_door_open'};
  const iron={slug:'iron-gate',noun:'iron gate',flag:'back_yard_iron_gate_open'};
  async function toggle(fixture,open){
    const before=await state(),id=before.room+':'+fixture.slug;
    assert.equal(before.flags.includes(fixture.flag),!open);
    const {s}=await action((open?'open ':'close ')+fixture.noun,()=>tapProp(id));
    assert.equal(s.flags.includes(fixture.flag),open);
    assert.equal(s.objects.some(o=>o.id===id+':opening'),open);
  }
  async function cross(fixture,dir,to,entrance){
    const id=(await state()).room+':'+fixture.slug+':opening';
    await action(dir,()=>tapProp(id),{to,entrance});
  }
  async function blocked(fixture,dir,key){
    const before=await state(),id=before.room+':'+fixture.slug;
    assert.ok(!before.flags.includes(fixture.flag));assert.ok(!before.objects.some(o=>o.id===id+':opening'));
    assert.ok(!before.exits.some(e=>e.dir===dir&&!e.locked));
    if(!touch){
      const start=before.room==='spare_room'?[77,163]:before.room==='nw_ranch'?[207,119]:
        fixture===iron?[117,88]:[375,168];
      await point(...start);await until(s=>!s.navigation.path.length,'靠近关闭的门');
      const moving=dir==='se'?['s','d']:dir==='nw'?['w','a']:[key];
      for(const direction of moving)await page.keyboard.down(direction);
      try{await tick(720);}finally{for(const direction of moving)await page.keyboard.up(direction);}
      const after=await state();assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
    }
    records.push({closed:fixture.noun,side:before.room,turn:before.turns});
  }
  async function inspectDoor(fixture){
    const before=await state(),open=before.flags.includes(fixture.flag);
    const id=before.room+':'+fixture.slug+':inspection',prefix=fixture===screen?'screen':'gate';
    const peek='#'+prefix+'-peek',listen='#'+prefix+'-listen';
    if(!touch)await approach(id);
    const inspected=await action('examine '+fixture.noun,touch?()=>tapProp(id):()=>page.keyboard.press('f'),
      {choice:peek,screenshot:before.room+'-'+prefix+'-'+(open?'open':'closed')});
    assert.match(inspected.pages.join(' '),open?/开着/:/关着/);
    const seen=await action('look through '+fixture.noun,()=>button(peek),{choice:listen});
    assert.match(seen.pages.join(' '),fixture===iron&&!open?/关着/:/看不清/);
    const heard=await action('listen to '+fixture.noun,()=>button(listen));
    assert.match(heard.pages.join(' '),/没有动静/);assert.equal(heard.s.flags.includes(fixture.flag),open);
  }
  async function insideWall(){
    const id='back_yard:stone-wall';
    for(const [cmd,buttonId,description] of [['look over stone wall','yard-wall-over',/三四英尺/],['climb stone wall','yard-wall-climb',/太窄/]]){
      if(!touch)await approach(id);
      const choice='#'+buttonId;
      const wall=await action('examine stone wall',touch?()=>point(240,28):()=>page.keyboard.press('f'),{choice,screenshot:'yard-wall'});
      assert.match(wall.pages.join(' '),/三四英尺/);
      const reply=await action(cmd,()=>button(choice));assert.match(reply.pages.join(' '),description);
    }
  }
  async function surveyCorner(){
    const points=[['road',[67,56],/公路.*高塔/],['wall',[334,119],/石墙/],['house',[357,201],/铁皮/]];
    for(const [key,coords,description] of points){
      const id='nw_ranch:'+key;
      if(!touch)await approach(id);
      const {pages}=await action('examine '+key,touch?()=>point(...coords):()=>page.keyboard.press('f'));
      assert.match(pages.join(' '),description);
    }
    if(touch){await menu();await button('#tab-controls');await button('#menu-bag');}else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    for(const first of [true,false]){
      if(!touch)await approach('nw_ranch:road');
      const {pages}=await action('look at road through binoculars',touch?()=>point(67,56):()=>page.keyboard.press('f'),
        {screenshot:first?'road-first-focus':'road-repeat-focus'});
      assert.match(pages.join(' '),/近了许多/);assert.equal(pages.join(' ').includes('调好焦距'),first);
    }
    await button('#clear-hand');
    const before=await state();await point(112,83);await until(s=>!s.navigation.path.length,'沿公路步行');
    const after=await state();assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
    assert.ok(Math.hypot(after.player.x-112,after.player.y-83)<9,'沿路面实走时应留在公路上');
  }
  try{
    await page.goto(url);await button('#start');await drain();await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(checkpoint);await until(s=>s.room===saved.room&&s.turns===saved.turns,'读取浴室进度');await drain();
    if(roadTime){
      await road('e','ne_ranch','w',20);await exportRoom('northeast-ranch-after-long-walk');
      await road('s','front_yard','n');await road('n','ne_ranch','s');await road('w','nw_ranch','e',20);
      await road('s','sw_ranch','n',20);await road('n','nw_ranch','s',20);
      await road('nw','shallow_crater','se',20);await exportRoom('shallow-crater-after-long-walk');
      await road('nw','base_of_tower','se',20);await road('se','shallow_crater','nw',20);
      await road('se','nw_ranch','nw',20);await exportRoom('returned-northwest');
      const last=(await packet()).engine.state;
      assert.equal(last.turns,saved.turns+162);assert.equal(last.score,saved.score);
      assert.deepEqual(last.itemLoc,saved.itemLoc);
      return;
    }
    await road('s','spare_room','n');await exportRoom('spare-room');
    await blocked(screen,'w','a');if(!routeOnly)await inspectDoor(screen);
    await toggle(screen,true);if(!routeOnly)await inspectDoor(screen);
    await cross(screen,'w','back_yard','e');await exportRoom('back-yard');if(!routeOnly){await inspectDoor(screen);await insideWall();}
    await toggle(screen,false);await blocked(screen,'e','d');await exportRoom('closed-screen-outside');if(!routeOnly)await inspectDoor(screen);await toggle(screen,true);
    await blocked(iron,'nw','a');if(!routeOnly)await inspectDoor(iron);
    await toggle(iron,true);if(!routeOnly)await inspectDoor(iron);await cross(iron,'nw','nw_ranch','se');
    if(!routeOnly)await inspectDoor(iron);await toggle(iron,false);await exportRoom('closed-gate-outside');await blocked(iron,'se','d');
    if(!routeOnly){await inspectDoor(iron);await surveyCorner();}await toggle(iron,true);await cross(iron,'se','back_yard','nw');await cross(screen,'e','spare_room','w');
    await road('n','bathroom','s');await exportRoom('returned-bathroom');
    const last=(await packet()).engine.state;
    assert.deepEqual(last.itemLoc,saved.itemLoc);assert.equal(last.score,saved.score);
  }catch(e){await shot('failure');records.push({failure:e.message,state:await state()});throw e;}
  finally{await page.close();}
}
try{
  for(const touch of [false,true])await replay(touch);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
