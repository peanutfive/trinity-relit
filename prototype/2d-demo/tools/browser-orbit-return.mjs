// Continue the actual T78 crater playthrough: no orbital flags or items are
// injected. Legacy drift is checked with a separately recorded historical save.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter, setIslandDial } from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_MAGNET_AND_SPADE||join(evidence,'t78-crater-browser-final','desktop-rim-magnet-and-spade-played.json');
const legacy=process.env.LEGACY_ORBIT_SAVE||join(evidence,'t76-orbit-legacy','orbit-space-played.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-orbit-return');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const gate='waterfall:mushroom', dish='promontory:dish', approachingDoor='orbit:approaching-door';
const reports=[],errors=[];
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});

async function replay({name,file=source,touch=false,returnAge}) {
  const original=JSON.parse(await readFile(file,'utf8')).engine.state;
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  const records=[];
  reports.push({name,file,room:original.room,turns:original.turns,score:original.score,records});
  page.on('pageerror',err=>errors.push(name+': '+err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(name+': '+msg.text());});
  page.on('response',res=>{if(res.status()>=400)errors.push(name+': '+res.status()+' '+res.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const saves=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const prop=(s,id)=>s.objects.find(item=>item.id===id);
  const press=locator=>touch?locator.tap():locator.click();
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});

  async function until(test,label) {
    for(let frame=0;frame<200;frame++){
      const s=await state();
      if(test(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.orbit));
  }
  async function read(label) {
    const lines=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待场景反馈');
      if(s.mode==='dialogue'){
        lines.push(await page.locator('#text').innerText());
        if(label)await shot(label+'-'+lines.length);
        await press(page.locator('#next'));
      }else if(s.narrative.busy&&s.mode!=='ending')await tick(100);
      else return {s,lines};
    }
    throw Error('对白仍未结束');
  }
  async function click([x,y]) {
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }
  async function tap(id) {
    const target=typeof id==='object'?id:prop(await state(),id);
    assert.ok(target,'缺少实景触点 '+id);
    await click(target.pointerShape?pointerCenter(target):[target.x,target.y-5]);
  }
  async function act(command,action,{to,turns=1,points=0,ending=false,pages,motion}={}) {
    const before=await state();
    await action();
    await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room||s.mode==='dialogue'||s.dead),'执行 '+command);
    if(motion){
      await until(s=>s.narrative.currentEvent==='orbit_return','等候返程演出');
      await tick(360);
      assert.equal((await state()).narrative.currentEvent,'orbit_return');
      await shot(motion);
    }
    const {s,lines}=await read(pages);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to??before.room,command);
    if(turns!==null)assert.equal(s.turns,before.turns+turns,command);
    assert.equal(s.score,before.score+points,command);
    assert.equal(s.dead,ending);
    if(to&&s.navigation.arrival)assert.equal(s.navigation.arrival.fromRoom,before.room);
    records.push({from:before.room,to:s.room,command,delta:s.turns-before.turns,turns:s.turns,score:s.score,orbit:s.orbit,returnView:s.orbitReturn,giantFilm:s.giantFilm,metal:s.craterMetal,lines});
    return {s,lines};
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
    const commandOnProp=prop(before,id).actions[0].command;
    if(commandOnProp===command)return act(command,()=>tap(id),{to});
    if(!before.observed.includes(id))await act(commandOnProp,()=>tap(id));
    return act(command,()=>tap(id),{to});
  }
  async function reload(label) {
    const before=await state(),past=await saves();
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩 '+label);
    const {s}=await read();
    assert.equal(s.turns,before.turns,label);
    assert.equal(s.score,before.score,label);
    assert.deepEqual(s.inventory,before.inventory,label);
    assert.deepEqual(s.orbit,before.orbit,label);
    assert.deepEqual(s.orbitReturn,before.orbitReturn,label);
    assert.deepEqual(s.giantFilm,before.giantFilm,label);
    assert.equal((await saves()).engine.state.itemLoc.lump,past.engine.state.itemLoc.lump,label);
    records.push({reload:label,room:s.room,turns:s.turns,orbit:s.orbit,returnView:s.orbitReturn});
    return s;
  }
  async function hold(id,label) {
    const before=await state();
    if(touch){
      const box=await page.locator('canvas').boundingBox();
      const [earthX,earthY]=pointerCenter(prop(before,'orbit:earth'));
      const first={x:box.x+box.width*earthX/480,y:box.y+box.height*earthY/288,id:0};
      const second={x:first.x+box.width*.12,y:first.y,id:1};
      const input=await page.context().newCDPSession(page);
      try{
        await input.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first]});
        await tick(100);
        assert.equal((await state()).turns,before.turns,'第一指落在地球上尚未观察');
        await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first,second]});
        await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await input.detach();}
      const paused=await until(s=>s.mode==='paused','双指打开菜单');
      assert.equal(paused.turns,before.turns,'双指落在地球上不观察');
      assert.deepEqual(paused.orbit,before.orbit,'菜单不推进漂流或戳破泡膜');
      records.push({gesture:'two fingers on earth',room:paused.room,turns:paused.turns,orbit:paused.orbit});
      await shot('two-finger-menu-over-earth');
      await page.locator('#menu-bag').tap();
    }else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:label,exact:true}));
    const s=await state();
    assert.equal(s.heldItem,id);
    assert.equal(s.turns,before.turns);
    assert.deepEqual(s.orbit,before.orbit);
  }
  async function getFilm() {
    const before=await state();
    await tap(dish);
    const examined=await until(s=>!s.processing&&s.lastCommand==='examine dish'&&s.mode==='dialogue','端详岬角肥皂水碟');
    assert.equal(examined.turns,before.turns+1);
    const enter=page.locator('#dish-enter');
    while(!await enter.isVisible()&&(await state()).mode==='dialogue')await press(page.locator('#next'));
    assert.ok(await enter.isVisible());
    records.push({room:'promontory',command:examined.lastCommand,turns:examined.turns});
    await act('enter dish',()=>press(enter));
    for(let i=0;i<4&&!(await state()).giantFilm.wrapped;i++){
      assert.equal((await state()).giantFilm.inDish,true);
      await act('wait',()=>page.keyboard.press('f'));
    }
    const s=await state();
    assert.equal(s.giantFilm.wrapped,true);
    assert.ok(!s.inventory.includes('soap_bubble'));
    await shot('protected-on-the-ground');
  }
  async function pickAtOrbit() {
    const before=await state();
    const membrane=before.objects.find(object=>object.kind==='orbit_membrane');
    assert.ok(membrane,'能看到自己的泡膜');
    if(touch){
      const {kind,x,y,rx,innerRx}=membrane.pointerShape;
      assert.equal(kind,'annulus');
      await click([x-(rx+innerRx)/2,y]);
    }else await page.keyboard.press('f');
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));await read();
    await page.keyboard.press('Escape');
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===original.room&&s.mode!=='paused'&&!s.processing,'导入真实存档');
    let s=(await read()).s;
    assert.equal(s.turns,original.turns);
    assert.equal(s.score,original.score);

    if(name==='legacy-orbit'){
      assert.equal(s.orbit.modern,false);
      assert.ok(s.inventory.includes('axe')&&s.inventory.includes('soap_bubble'));
      await reload('old-orbit');
      await road('n','orbit_satellite');
      await hold('axe','斧头');
      await act('break bubble with axe',()=>page.keyboard.press('f'),{to:'waterfall',pages:'legacy-crossing'});
      await shot('legacy-returned');
      return;
    }
    assert.equal(s.room,'craters_edge');
    assert.ok(s.inventory.includes('lump')&&s.inventory.includes('spade'));
    assert.equal(s.craterMetal.cooled,true);
    await road('w','under_cliff');
    await road('sw','bottom_of_stairs');
    await passage('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(point,command)=>act(command,()=>click(point))},2);
    await passage('vertex:stairs','d','bottom_of_stairs');
    for(const [dir,to]of [['ne','under_cliff'],['w','chasms_brink'],['nw','promontory']])await road(dir,to);
    await getFilm();
    await road('s','north_bog');
    await road('sw','waterfall');
    const mushroom=prop(await state(),gate);
    assert.equal(mushroom.visualOptions.open,true);
    assert.ok((await state()).giantFilm.wrapped);
    ({s}=await act('in',()=>tap(gate),{to:'orbit_space',turns:0}));
    assert.equal(s.orbit.frozen,true);
    assert.equal(s.orbit.age,0);
    assert.ok(s.inventory.includes('lump')&&s.inventory.includes('spade'));

    if(name==='desktop-window-six'){
      await page.keyboard.press('h');
      assert.match((await state()).hint,/泡膜/);
      await page.keyboard.press('h');
      const visited=new Set();
      for(let i=0;i<s.objects.length;i++){
        await page.keyboard.press('Tab');
        visited.add((await state()).nearby);
      }
      assert.deepEqual(visited,new Set(s.objects.map(o=>o.label)));
      assert.equal((await state()).turns,s.turns);
      assert.equal((await state()).orbit.age,0);
      await shot('free-selection');
    }
    const lastAge=returnAge??(name==='too-early'?4:7);
    for(let age=1;age<=lastAge;age++){
      if(name==='desktop-window-six'&&age===6){
        await hold('spade','铲子');
        await tick(100);
        for(let i=0;i<6&&(await state()).nearby!=='群星';i++)await page.keyboard.press('Tab');
        assert.equal((await state()).nearby,'群星');
        assert.equal((await state()).orbit.age,5);
        assert.match(await page.locator('#hint').innerText(),/星空/);
        ({s}=await act('examine stars',()=>page.keyboard.press('f')));
        assert.equal(s.orbit.frozen,true,'持铲点星空仍只是观察');
      }else if(name==='touch-window-seven' && age===6){
        await hold('spade','铲子');
        ({s}=await act('examine stars',()=>tap('orbit:stars')));
        assert.equal(s.orbit.frozen,true,'持铲点星空仍只是观察');
      }else ({s}=await act('look',()=>page.keyboard.press('l')));
      assert.equal(s.orbit.age,age);
      if(age===1)assert.equal(s.orbit.doorVisible,false);
      if(age===2){
        assert.equal(s.orbit.satelliteVisible,true);
        await shot('satellite-revealed');
      }
      if(age===3){
        assert.ok(s.inventory.includes('lump'),'靠近时仍持有磁块');
        await shot('magnet-pulled');
      }
      if(age===4){
        assert.equal(s.orbitReturn.attached,true);
        assert.deepEqual([s.player.x,s.player.y],[309,99]);
        assert.ok(!s.inventory.includes('lump'),'磁块只留在外壳上');
        assert.equal((await saves()).engine.state.itemLoc.lump,'orbit_hull');
        await tick(1300);
        assert.equal((await state()).orbit.age,4);
        await shot('attached-to-satellite');
        await reload('attached-after-reload');
      }
      if(age===5){
        assert.equal(s.orbitReturn.doorAhead,true);
        assert.equal(s.orbitReturn.canReturn,false);
        await page.keyboard.press('h');
        assert.match((await state()).hint,/远处/);
        await page.keyboard.press('h');
        assert.equal((await state()).turns,s.turns);
        assert.ok(prop(s,approachingDoor));
        await shot('door-approaching');
      }
    }
    if(name==='missed-window'){
      const missed=await act('wait',()=>page.keyboard.press('r'),{turns:null,ending:true,pages:'missed-window'});
      assert.equal(missed.s.ending.phase,'bank');
      assert.equal(missed.s.score,original.score);
      await shot('missed-window-epilogue');
      return;
    }
    s=await reload('before-spade-action');
    assert.equal(s.orbitReturn.canReturn,name!=='too-early');
    await hold('spade','铲子');
    if(name==='too-early'){
      const early=await act('pop bubble with spade',pickAtOrbit,{pages:'premature-film'});
      assert.equal(early.s.room,'orbit_space');
      assert.equal(early.s.orbit.frozen,false);
      assert.equal(early.s.orbitReturn.spentFilm,true);
      await shot('premature-film-no-exit');
      return;
    }
    await page.keyboard.press('h');
    assert.match((await state()).hint,/铲尖/);
    await page.keyboard.press('h');
    assert.equal((await state()).turns,s.turns);
    const returned=await act('pop bubble with spade',pickAtOrbit,{to:'waterfall',pages:'return-through-white-door',motion:'return-midway'});
    assert.ok(returned.s.flags.includes('orbit_film_punctured'));
    assert.deepEqual([returned.s.player.x,returned.s.player.y,returned.s.player.facing],[350,180,'down']);
    assert.equal(returned.s.giantFilm.wrapped,false);
    assert.ok(returned.s.inventory.includes('spade'));
    assert.ok(!returned.s.inventory.includes('lump'));
    const afterGate=prop(returned.s,gate);
    assert.equal(afterGate?.visualOptions?.open,false);
    assert.equal(afterGate?.visualOptions?.gone,true);
    assert.ok(!returned.s.exits.some(e=>e.target==='orbit_space'));
    await shot('returned-to-waterfall');
    const resumed=await reload('waterfall-without-door');
    assert.equal(prop(resumed,gate)?.visualOptions?.gone,true);
    assert.ok(resumed.inventory.includes('spade'));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await writeFile(join(output,name+'-waterfall-returned-played.json'),JSON.stringify(await saves(),null,2));
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  await replay({name:'desktop-window-six',returnAge:6});
  await replay({name:'touch-window-seven',returnAge:7,touch:true});
  await replay({name:'too-early'});
  await replay({name:'missed-window'});
  await replay({name:'legacy-orbit',file:legacy});
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
