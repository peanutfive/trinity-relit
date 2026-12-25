// Live input only after importing a recorded exploration save. The optional
// baseline run also records an authentic legacy chapter checkpoint.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter, setIslandDial } from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_ORBIT_UPSTREAM||join(evidence,'t60-vertex-regression','hd2d-export.json');
const old=process.env.LEGACY_ORBIT_SAVE||join(evidence,'t76-orbit-legacy','orbit-space-played.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-waterfall-orbit');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const recordLegacy=process.argv.includes('--record-legacy');
const testProtected=process.argv.includes('--protected');
const waterfallGate='waterfall:mushroom',dish='promontory:dish',retreatingDoor='orbit:retreating-door';
const reports=[],errors=[];
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});

async function replay(name,file,touch=false) {
  const original=JSON.parse(await readFile(file,'utf8')).engine.state;
  const records=[];
  reports.push({name,file,room:original.room,turns:original.turns,score:original.score,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',err=>errors.push(name+': '+err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(name+': '+msg.text());});
  page.on('response',res=>{if(res.status()>=400)errors.push(name+': '+res.status()+' '+res.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const saveData=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const get=(s,id)=>s.objects.find(item=>item.id===id);
  const press=locator=>touch?locator.tap():locator.click();
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});

  async function until(predicate,label) {
    for(let frame=0;frame<200;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.orbit));
  }
  async function dialogue(label) {
    const text=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待场景反馈');
      if(s.mode==='dialogue'){
        text.push(await page.locator('#text').innerText());
        if(label)await shot(label+'-'+text.length);
        await press(page.locator('#next'));
      }else if(s.narrative.busy&&s.mode!=='ending')await tick(100);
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
  async function act(command,action,{to,turns=1,score=0,pages,ending=false}={}) {
    const before=await state();
    await action();
    await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room||s.mode==='dialogue'||s.dead),'执行 '+command);
    const {s,text}=await dialogue(pages);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to??before.room);
    if(turns!==null)assert.equal(s.turns,before.turns+turns,command);
    assert.equal(s.score,before.score+score,command);
    if(to&&s.navigation.arrival)assert.equal(s.navigation.arrival.fromRoom,before.room,command);
    assert.equal(s.dead,ending);
    records.push({from:before.room,to:s.room,command,delta:s.turns-before.turns,turns:s.turns,score:s.score,orbit:s.orbit,giantFilm:s.giantFilm,ending:s.ending,text});
    return {s,text};
  }
  async function road(dir,to) {
    const s=await state();
    const exit=s.exits.find(e=>e.dir===dir&&e.target===to&&!e.locked);
    assert.ok(exit,s.room+' '+dir+'→'+to);
    await tick(550);
    return act(dir,()=>click([exit.x,exit.y]),{to});
  }
  async function pass(id,dir,to) {
    const before=await state();
    await tap(id);
    const next=await until(s=>!s.processing&&(s.room!==before.room||s.turns>before.turns||s.mode==='dialogue'),id);
    if(next.lastCommand===dir){
      const {s,text}=await dialogue();
      assert.equal(s.room,to);
      assert.equal(s.score,before.score);
      records.push({from:before.room,to:s.room,command:dir,delta:s.turns-before.turns,turns:s.turns,text});
      return s;
    }
    const read=await dialogue();
    assert.match(read.s.lastCommand,/^(look|examine )/);
    assert.equal(read.s.room,before.room);
    return (await act(dir,()=>tap(id),{to})).s;
  }
  async function reload(label) {
    const before=await state();
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩 '+label);
    const {s}=await dialogue();
    assert.equal(s.turns,before.turns,label);
    assert.equal(s.score,before.score,label);
    assert.deepEqual(s.inventory,before.inventory,label);
    assert.deepEqual(s.orbit,before.orbit,label);
    assert.deepEqual(s.giantFilm,before.giantFilm,label);
    records.push({reload:label,room:s.room,turns:s.turns,orbit:s.orbit});
    return s;
  }
  async function exportPlayed(label) {
    const save=await saveData();
    await writeFile(join(output,label+'-played.json'),JSON.stringify(save,null,2));
  }
  async function fixedSecond() {
    await pass('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(point,command)=>act(command,()=>click(point))},2);
    await shot('second-symbol-fixed');
    await pass('vertex:stairs','d','bottom_of_stairs');
  }
  async function settleAtWaterfall() {
    const s=await state(),gate=get(s,waterfallGate);
    assert.ok(gate&&gate.visualOptions?.open,'第二符号应打开此处白门');
    assert.equal(s.room,'waterfall');
    if(!s.giantFilm.wrapped&&!s.observed.includes(waterfallGate)){
      const command=gate.actions.find(action=>/^(look|examine )/.test(action.command)).command;
      await act(command,()=>tap(gate));
    }
    await shot('waterfall-threshold');
  }

  async function oldEntrant() {
    // The old build's film was picked up in the cottage. This route is only
    // used against the historical build while generating compatibility data.
    await road('s','trellises');
    await road('se','arborvitaes_n');
    await road('w','arboretum');
    await road('n','north_arbor');
    await road('u','top_of_arbor');
    const axe=(await state()).objects.find(o=>o.itemId==='axe');
    await act('examine axe',()=>tap(axe));
    await act('take axe',()=>tap(axe));
    for(const [dir,to]of [['n','north_arbor'],['d','arboretum'],['e','arborvitaes_n'],['nw','trellises'],['n','bottom_of_stairs']])
      await road(dir,to);
    assert.equal((await state()).flipped,false);
    for(const [dir,to]of [['ne','under_cliff'],['e','craters_edge'],['nw','bluff']])await road(dir,to);
    const door=get(await state(),'bluff:front-door');
    if(!(await state()).observed.includes(door.id))await act('examine front door',()=>tap(door));
    await act('open front door',()=>tap(door));
    await act('enter front door',()=>tap('bluff:front-threshold'),{to:'cottage'});
    const bubble=(await state()).objects.find(o=>o.itemId==='soap_bubble');
    assert.ok(bubble);
    await act('examine soap bubble',()=>tap(bubble));
    const {s}=await act('take soap bubble',()=>tap(bubble));
    assert.ok(s.inventory.includes('soap_bubble'));
    await act('enter front door',()=>tap('cottage:front-threshold'),{to:'bluff'});
    for(const [dir,to]of [['se','craters_edge'],['w','under_cliff'],['w','chasms_brink'],['w','north_bog'],['sw','waterfall']])
      await road(dir,to);
    await settleAtWaterfall();
    await act('in',()=>tap(waterfallGate),{to:'orbit_satellite'});
    await road('e','orbit_space');
    await shot('historical-orbit');
    await exportPlayed('orbit-space');
  }

  async function continueOld(s) {
    assert.equal(original.room,'orbit_space');
    assert.ok(!original.flags.includes('orbit_free_arrival'));
    assert.ok(s.inventory.includes('soap_bubble')&&s.inventory.includes('axe'));
    assert.equal(s.orbit.modern,false);
    await reload('legacy-in-space');
    await act('look',()=>page.keyboard.press('l'));
    await act('look',()=>page.keyboard.press('l'));
    assert.equal((await state()).room,'orbit_space');
    assert.equal((await state()).dead,false);
    await road('n','orbit_satellite');
    await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'斧头',exact:true}));
    const {s:back}=await act('break bubble with axe',()=>page.keyboard.press('f'),{to:'waterfall',pages:'legacy-bubble-return'});
    assert.ok(back.inventory.includes('axe'));
    assert.ok(!back.inventory.includes('soap_bubble'));
    await shot('legacy-returned-to-waterfall');
  }

  async function protectedApproach() {
    for(const [dir,to]of [['ne','under_cliff'],['w','chasms_brink'],['nw','promontory']])await road(dir,to);
    const before=await state();
    await tap(dish);
    const examined=await until(s=>!s.processing&&s.lastCommand==='examine dish'&&s.mode==='dialogue','端详岬角肥皂水碟');
    assert.equal(examined.turns,before.turns+1);
    const enter=page.locator('#dish-enter');
    while(!await enter.isVisible()&&(await state()).mode==='dialogue')await press(page.locator('#next'));
    assert.ok(await enter.isVisible());
    records.push({room:'promontory',command:examined.lastCommand,turns:examined.turns});
    await act('enter dish',()=>press(enter));
    for(let i=0;i<4&&!(await state()).giantFilm?.wrapped;i++){
      assert.equal((await state()).giantFilm?.inDish,true);
      await act('wait',()=>page.keyboard.press('f'));
    }
    assert.ok((await state()).giantFilm?.wrapped);
    assert.ok(!(await state()).inventory.includes('soap_bubble'),'泡膜不能成为随身物品');
    await shot('inside-giant-film');
    await exportPlayed('promontory-giant-film');
    await act('wait',()=>page.keyboard.press('r'));
    await road('s','north_bog');
    await tick(550);
    await act('sw',()=>click([15.6,266]),{to:'waterfall'});
    assert.equal((await state()).giantFilm.age,3);
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));await dialogue();
    await page.keyboard.press('Escape');
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===original.room&&s.mode!=='paused'&&!s.processing,'导入实际存档');
    let s=(await dialogue()).s;
    assert.equal(s.turns,original.turns);
    assert.equal(s.score,original.score);
    if(name==='legacy-orbit'){await continueOld(s);return;}
    assert.equal(s.room,'bottom_of_stairs');
    assert.ok(!original.visited.includes('orbit_space')&&!original.visited.includes('orbit_satellite'));
    await fixedSecond();
    if(recordLegacy){await oldEntrant();return;}

    const protectedFilm=name==='protected-film';
    if(protectedFilm)await protectedApproach();
    else{
      await road('w','south_bog');
      await road('w','waterfall');
      assert.ok(!(await state()).inventory.includes('soap_bubble'));
      if(name==='bare-desktop'){
        await road('ne','north_bog');
        const beforeHint=await state();
        await page.keyboard.press('h');
        assert.match((await state()).hint,/往北.*岬角/);
        assert.equal((await state()).turns,beforeHint.turns);
        await shot('find-air');
        await page.keyboard.press('h');
        await road('sw','waterfall');
      }
    }
    await settleAtWaterfall();
    await exportPlayed(name+'-before-white-door');
    const atGate=await saveData();
    ({s}=await act('in',touch||protectedFilm?()=>tap(waterfallGate):()=>page.keyboard.press('f'),{to:'orbit_space',turns:0,pages:'entry'}));
    assert.equal(s.orbit.modern,true);
    assert.deepEqual((await saveData()).portalDeparture.engine.state,atGate.engine.state);
    assert.equal(s.orbit.protected,protectedFilm);
    assert.equal(s.orbit.frozen,protectedFilm);
    assert.equal(s.orbit.age,0);
    assert.equal(s.orbit.doorVisible,true);
    assert.ok(get(s,retreatingDoor));
    assert.equal(s.player.animation.airborne,true);
    await shot('door-receding');
    await exportPlayed(name+'-first-arrival');
    const floating=await reload('first-arrival-with-door');
    assert.equal(floating.exits.length,0);
    await click([467,175]);
    await page.keyboard.down('d');
    await tick(750);
    await page.keyboard.up('d');
    const stationary=await state();
    assert.deepEqual([stationary.player.x,stationary.player.y],[floating.player.x,floating.player.y]);
    assert.equal(stationary.turns,floating.turns);
    assert.equal(stationary.orbit.age,0);
    records.push({blocked:'free-floating without propulsion',room:stationary.room,turns:stationary.turns});
    const before=stationary.turns;
    await page.keyboard.press('m');
    assert.equal((await state()).map.chapter,'orbit');
    await tick(1800);
    await page.keyboard.press('m');
    await page.keyboard.press('i');
    await page.keyboard.press('i');
    assert.equal((await state()).turns,before);
    assert.equal((await state()).orbit.age,0);

    const first=await act(touch?'examine white door':'examine earth',
      touch?()=>tap(retreatingDoor):()=>page.keyboard.press('f'),{pages:'first-orbital-action'});
    assert.equal(first.s.orbit.age,1);
    assert.equal(first.s.orbit.doorVisible,false);
    assert.ok(!get(first.s,retreatingDoor));
    assert.match(first.text.join(' '),/消失|不见|隐没|无影/);
    await shot('door-gone');
    await reload('door-gone');
    if(protectedFilm){
      ({s}=await act('look',()=>page.keyboard.press('l')));
      assert.equal(s.orbit.protected,true);
      assert.equal(s.orbit.frozen,true);
      assert.equal(s.ending,null);
      await shot('film-survives');
      await reload('protected-resume');
    }else{
      const final=await act('look',()=>page.keyboard.press('l'),{turns:null,pages:'unprotected-darkening',ending:true});
      assert.equal(final.s.ending.phase,'bank');
      assert.match(final.text.join(' '),/眼|气|黑|白光|亮光/);
      assert.equal(final.s.ending.score,original.score);
      assert.equal((await saveData()).engine.state.turns,first.s.turns);
      await shot('epilogue-bank');
      for(let i=0;i<3;i++)await press(page.locator('#ending-next'));
      assert.equal((await state()).ending.phase,'menu');
      await shot('retry-menu');
      page.once('dialog',d=>d.accept());
      await press(page.locator('#ending-portal'));
      await until(s=>s.room==='waterfall'&&!s.processing&&!s.ending,'回到穿门前');
      await dialogue();
      const retried=await saveData();
      assert.equal(retried.portalDeparture,undefined);
      for(const field of ['turns','score','itemLoc','counters','flags'])
        assert.deepEqual(retried.engine.state[field],atGate.engine.state[field],field);
      await shot('retry-waterfall');
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  if(recordLegacy)await replay('record-legacy',source);
  else if(testProtected)await replay('protected-film',source);
  else{
    await replay('bare-desktop',source);
    await replay('bare-touch',source,true);
    await replay('legacy-orbit',old);
  }
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
