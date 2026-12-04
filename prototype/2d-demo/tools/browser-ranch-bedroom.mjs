import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-ranch-bedroom');
const sources=process.env.PLAYED_FRONT_DECK_DIR || fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t107-final-ui/',import.meta.url));
const routeOnly=process.argv.includes('--route-only');
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function replay(touch) {
  const device=touch?'touch':'desktop',records=[];
  const checkpoint=join(sources,device+'-front-deck-played.json');
  const saved=JSON.parse(await readFile(checkpoint)).engine.state;
  assert.equal(saved.room,'front_deck');assert.equal(saved.itemLoc.dead_lemming,'cage');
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
  async function action(command,trigger,{to,entrance,screenshot,take,place,choice,sampleAfter=0}={}){
    const before=await state();await trigger();
    const after=await until(s=>s.lastCommand===command&&s.turns>before.turns,command);
    assert.equal(after.turns,before.turns+1);assert.equal(after.score,before.score);
    assert.equal(after.room,to || before.room);
    const expected=before.inventory.filter(id=>id!==place);if(take)expected.push(take);
    assert.deepEqual(after.inventory.toSorted(),expected.toSorted());
    if(to){assert.equal(after.navigation.arrival?.fromRoom,before.room);if(entrance)assert.equal(after.navigation.arrival?.entrance,entrance);}
    if(sampleAfter)await tick(sampleAfter);
    if(screenshot)await shot(screenshot);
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
  async function road(dir,to,entrance){
    const {exits}=await state();const exit=exits.find(e=>e.dir===dir&&e.target===to);assert.ok(exit,dir);
    await tick(550);await action(dir,()=>point(exit.x,exit.y),{to,entrance});
  }

  const outside='ne_yard_outside_door_open';
  async function door(open,listenOrPeek) {
    const room=(await state()).room,id=room+':outside-door',command=(open?'open ':'close ')+'outside door';
    assert.equal((await state()).flags.includes(outside),!open);
    const choice=listenOrPeek==null?null:'#outside-'+listenOrPeek;
    const {s}=await action(command,()=>tapProp(id),{choice});
    assert.equal(s.flags.includes(outside),open);
    assert.equal(s.objects.some(o=>o.id===id+':opening'),open);
    if(choice){
      const listen=listenOrPeek==='listen';
      const {pages}=await action(listen?'listen to door':'look through door',()=>button(choice));
      assert.match(pages.join(' '),listen?/没有动静/:open?/看不清/:/关着/);
    }
  }
  async function floorMark({looseCage=false}={}){
    const id='bedroom:mattress-mark';
    if(!touch){
      await point(146,121);await until(s=>!s.navigation.path.length,'靠近地板印迹');
      await keyFace('w');assert.equal((await state()).nearby,(await prop(id)).label);
    }
    const {pages}=await action('examine corner',touch?()=>point(121,87):()=>page.keyboard.press('f'),
      {screenshot:'floor-mark',choice:'#bedroom-floor'});
    assert.match(pages.join(' '),/浅|矩形|床垫/);
    if(looseCage)assert.match(pages.join(' '),/溺死|死旅鼠/);
    const floor=await action('examine floor',()=>button('#bedroom-floor'));
    assert.match(floor.pages.join(' '),/走鹃/);
    assert.equal(floor.pages.join(' ').includes('鸟笼'),looseCage);
    assert.doesNotMatch(floor.pages.join(' '),/死旅鼠|溺死/);
  }
  async function dropAndCheckCage(){
    await equip('鸟笼');await openBag();
    await action('drop cage',()=>button('#inventory-drop'),{place:'cage'});
    await floorMark({looseCage:true});
    if(!touch)await approach('bedroom:floor');
    const boards=await action('examine floor',touch?()=>point(104,255):()=>page.keyboard.press('f'));
    assert.match(boards.pages.join(' '),/鸟笼/);assert.match(boards.pages.join(' '),/走鹃/);
    const s=await state(),cage=s.objects.find(o=>o.itemId==='cage'&&o.actions.some(a=>a.command==='take cage'));
    assert.ok(cage,'地板上的闭笼需要可拿回');
    await action('take cage',()=>tapProp(cage.id),{take:'cage'});
    assert.equal((await packet()).engine.state.itemLoc.dead_lemming,'cage');
    await floorMark();
  }
  async function openBag(){
    if(touch){await menu();await button('#tab-controls');await button('#menu-bag');}
    else await page.keyboard.press('i');
  }
  async function equip(label){
    await openBag();
    await press(page.getByRole('button',{name:label,exact:true}));
  }
  async function yardViews(){
    for(const [id,cmd,x,y,expected] of [
      ['ne_yard:stone-wall','examine stone wall',260,42,/三四英尺/],
      ['ne_yard:deck','examine deck',218,209,/看不清/]]){
      if(!touch)await approach(id);
      const {pages}=await action(cmd,touch?()=>point(x,y):()=>page.keyboard.press('f'),{screenshot:id.split(':')[1]});
      assert.match(pages.join(' '),expected);
    }
  }
  async function tryDrainBranch(){
    const path=join(output,device+'-bathroom-entry.json');
    const original=JSON.parse(await readFile(path)).engine.state;
    assert.equal(original.itemLoc.watch,'worn');
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(path);
    await until(s=>s.room==='bathroom'&&s.turns===original.turns,'读回单独的浴室进度');await drain();
    if(!touch)await approach('bathroom:ranch_sink');
    await equip('手表');
    const used=await action('put watch in sink',touch?()=>point(199,80):()=>page.keyboard.press('f'),
      {place:'watch',screenshot:'watch-sliding',sampleAfter:480});
    assert.match(used.pages.join(' '),/排水口/);
    assert.equal((await packet()).engine.state.itemLoc.watch,'destroyed');
    await exportRoom('watch-lost');
    if((await state()).heldItem)await button('#clear-hand');
    const empty=await action('examine sink',touch?()=>point(199,80):()=>page.keyboard.press('f'));
    assert.ok(!empty.pages.join(' ').includes('手表'));
    const main=JSON.parse(await readFile(join(output,device+'-returned-front-deck.json'))).engine.state;
    assert.equal(main.itemLoc.watch,'worn');
  }
  async function basinVisit(){
    await road('w','spare_room','e');await road('n','bathroom','s');await exportRoom('bathroom-entry');
    const sink='bathroom:ranch_sink';
    if(!touch)await approach(sink);
    const use=()=>touch?point(199,80):page.keyboard.press('f');
    const empty=await action('examine sink',use);
    assert.match(empty.pages.join(' '),/霉斑/);assert.doesNotMatch(empty.pages.join(' '),/望远镜/);
    await equip('望远镜');
    await action('put binoculars in sink',use,{place:'binoculars'});
    await exportRoom('binoculars-in-basin');
    assert.equal((await packet()).engine.state.itemLoc.binoculars,'ranch_basin');
    await equip('鸟笼');
    const refused=await action('put cage in sink',use);
    assert.match(refused.pages.join(' '),/放不下|空间/);
    const after=(await packet()).engine.state.itemLoc;
    assert.equal(after.cage,'inventory');assert.equal(after.dead_lemming,'cage');
    assert.equal(after.binoculars,'ranch_basin');
    if((await state()).heldItem)await button('#clear-hand');
    const take='#basin-take-binoculars';
    const inspection=await action('examine sink',use,{choice:take});
    assert.match(inspection.pages.join(' '),/望远镜/);
    await shot('basin-contents');
    await action('take binoculars from sink',()=>button(take),{take:'binoculars'});
    assert.equal((await packet()).engine.state.itemLoc.binoculars,'inventory');
    await road('s','spare_room','n');await road('e','bedroom','w');
  }
  try {
    await page.goto(url);await button('#start');await drain();await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(checkpoint);
    await until(s=>s.room===saved.room && s.turns===saved.turns,'导入前平台进度');await drain();
    await road('n','ne_yard','s');await exportRoom('northeast-yard');
    if(!routeOnly)await yardViews();
    await door(true,'peek');
    await action('w',()=>tapProp('ne_yard:outside-door:opening'),{to:'bedroom',entrance:'e'});
    await exportRoom('bedroom-entry');await shot('bedroom');
    if(!routeOnly){await dropAndCheckCage();await basinVisit();}
    await door(false,'peek');await exportRoom('bedroom-closed');
    await door(true,'listen');
    await action('e',()=>tapProp('bedroom:outside-door:opening'),{to:'ne_yard',entrance:'w'});
    await road('s','front_deck','n');await exportRoom('returned-front-deck');
    const end=(await packet()).engine.state;
    assert.equal(end.itemLoc.dead_lemming,'cage');assert.equal(end.itemLoc.binoculars,'inventory');
    assert.equal(end.score,saved.score);
    if(!routeOnly)await tryDrainBranch();
  } catch(e){await shot('failure');records.push({error:e.message,state:await state()});throw e;}
  finally{await page.close();}
}
try{
  for(const touch of [false,true])await replay(touch);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
