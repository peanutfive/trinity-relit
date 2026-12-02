// Browser walkthrough from an actually played save with the occupied cage.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter } from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_TOME_UPSTREAM||join(evidence,'t73-cage-legacy','old-caged-played.json');
const paperback=process.env.PLAYED_PAPERBACK_SAVE||join(evidence,'t53-bookmark-new-game','book-held-before-reading.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-tome');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const tome='cottage:tome',pedestal='cottage:pedestal',leaf='cottage:tome-leaf';
const reports=[],errors=[];
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});

async function replay(name,file,touch) {
  const input=JSON.parse(await readFile(file,'utf8'));
  const legacy=input.engine.state;
  const records=[];
  reports.push({name,file,room:legacy.room,turns:legacy.turns,score:legacy.score,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',err=>errors.push(name+': '+err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(name+': '+msg.text());});
  page.on('response',res=>{if(res.status()>=400)errors.push(name+': '+res.status()+' '+res.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const get=(s,id)=>s.objects.find(item=>item.id===id);
  const press=locator=>touch?locator.tap():locator.click();
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});

  async function until(predicate,label){
    for(let frame=0;frame<180;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.player));
  }
  async function finish(visual){
    const text=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待读写');
      if(s.mode==='dialogue'){
        const body=page.locator('#text');
        assert.equal(await body.isVisible(),true);
        text.push(await body.innerText());
        if(visual&&text.length<=8)await shot(visual+'-'+text.length);
        await press(page.locator('#next'));
      }else if(s.narrative.busy)await tick(100);
      else return {s,text};
    }
    throw Error('对白仍未结束');
  }
  async function click([x,y]){
    const box=await page.locator('canvas').boundingBox();
    assert.ok(box);
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }
  async function tap(id){
    const target=get(await state(),id);
    assert.ok(target,'缺少实景触点 '+id);
    await click(target.pointerShape?pointerCenter(target):[target.x,target.y-5]);
  }
  async function standForTome(){
    const [x,y]=[333,211];
    await click([x,y]);
    const s=await until(s=>!s.navigation.path.length&&!s.processing,'走近书台');
    assert.equal(s.room,'cottage');
    assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<8,'书前要有可站的脚点');
    await page.keyboard.down('d');
    await tick(18);
    await page.keyboard.up('d');
  }
  async function act(command,action,{to,shotName}={}){
    const before=await state();
    await action();
    await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room),'执行 '+command);
    const {s,text}=await finish(shotName);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to??before.room);
    assert.equal(s.turns,before.turns+1,command);
    assert.equal(s.score,before.score,command);
    if(to)assert.equal(s.navigation.arrival.fromRoom,before.room,command);
    const history=(await saved()).engine.tomeInputs;
    records.push({from:before.room,to:s.room,command,turns:s.turns,score:s.score,tome:s.cottageTome,history,text});
    return {s,text,history};
  }

  async function road(dir,to){
    const s=await state();
    const exit=s.exits.find(e=>e.dir===dir&&e.target===to&&!e.locked);
    assert.ok(exit,s.room+'→'+to);
    await tick(550);
    return act(dir,()=>click([exit.x,exit.y]),{to});
  }
  async function throughBack(to){
    const s=await state();
    assert.equal(s.cottageDoors.backOpen,true);
    return act('enter back door',()=>tap(s.room+':back-threshold'),{to});
  }
  async function reload(label){
    const before=await state(),old=await saved();
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩 '+label);
    const {s}=await finish();
    const current=await saved();
    assert.equal(s.turns,before.turns,label);
    assert.equal(s.score,before.score,label);
    assert.deepEqual(s.cottageTome,before.cottageTome,label);
    assert.deepEqual(s.cottageCage,before.cottageCage,label);
    assert.deepEqual(current.engine.tomeInputs,old.engine.tomeInputs,label);
    records.push({reload:label,room:s.room,turns:s.turns,tome:s.cottageTome,history:current.engine.tomeInputs});
    return s;
  }
  async function useEnglish(){
    await page.keyboard.press('Escape');
    const language=page.locator('#language');
    for(let i=0;i<3&&await language.textContent()!=='英文';i++)await press(language);
    assert.equal(await language.textContent(),'英文');
    await page.keyboard.press('Escape');
  }
  async function exportPlayed(label){
    const save=await saved();
    await writeFile(join(output,name+'-'+label+'-played.json'),JSON.stringify(save,null,2));
  }

  const historyValues=text=>text.join('\n').split('\n').map(line=>line.trim().match(/^(?:→|➜|>|＞|⟶)\s*(.+)$/)?.[1]).filter(Boolean).map(line=>line.trim().toLowerCase());
  function checkRead(result,reads,commands,heading){
    assert.equal(result.s.cottageTome.read,true);
    assert.equal(result.s.cottageTome.reads,reads);
    assert.deepEqual(result.history.slice(-3),commands);
    assert.deepEqual(historyValues(result.text),commands,'实景正文展示三条最近输入，且包括本次阅读');
    assert.match(result.text.join(' '),heading,'页题与阅读阶段应一致');
    return result.s;
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));
    await finish();
    await page.keyboard.press('Escape');
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===legacy.room&&s.mode!=='paused'&&!s.processing,'恢复已玩存档');
    let s=(await finish()).s;
    assert.equal(s.turns,legacy.turns);
    assert.equal(s.score,legacy.score);

    if(name==='portable-book'){
      assert.ok(s.inventory.includes('paperback'));
      await page.keyboard.press('i');
      await press(page.getByRole('button',{name:'平装书',exact:true}));
      assert.equal((await state()).heldItem,'paperback');
      const read=await act('read book',()=>press(page.locator('#held-item')),{shotName:'portable-reading'});
      assert.equal(read.s.cottageTome.reads,0);
      assert.ok(read.s.objects.some(item=>item.itemId==='slip'));
      assert.equal((await saved()).engine.state.itemLoc.paperback,'inventory');
      assert.ok(!get(read.s,tome));
      return;
    }

    if(s.room==='cliff_edge'){
      assert.equal(s.cottageCage.lemming,true);
      assert.equal(s.cottageCage.open,false);
      await road('sw','tundra_4');
      await road('sw','under_platform');
      await act('u',()=>tap('under_platform:passage:u'),{to:'platform'});
      ({s}=await act('enter white door',()=>tap('platform:passage:s'),{to:'herb_garden'}));
      assert.equal(s.tundraDoor.gone,true);
    }
    assert.equal(s.room,'herb_garden');
    assert.equal(s.cottageCage.lemming,true);
    await exportPlayed('returned-garden');
    if(touch)await useEnglish();
    ({s}=await throughBack('cottage'));
    assert.equal(s.cottageTome.read,false);
    assert.equal(s.cottageTome.reads,0);
    assert.equal(s.navigation.arrival.entrance,'e');
    assert.ok(get(s,tome)&&get(s,pedestal)&&get(s,leaf));
    assert.ok(!s.inventory.includes('tome'));
    await shot('book-on-pedestal');

    const examined=await act('examine pedestal',()=>tap(pedestal),{shotName:'pedestal'});
    assert.match(examined.text.join(' '),touch?/bend|staggers|burden|strain|weight|bow/i:/弯|压|重/);
    if(!touch)await standForTome();
    const readInput=touch?()=>tap(tome):()=>page.keyboard.press('f');
    const observed=await act('examine tome',readInput,{shotName:'book-inspection'});
    assert.match(observed.text.join(' '),touch?/parchment|vellum|sheep|arm|bindings/i:/书页|羊皮|双臂/);
    await exportPlayed('unread');
    await reload('unread');
    if(touch)await useEnglish();
    if(touch)await act('turn page',()=>tap(leaf),{shotName:'turn-before-first-read'});
    assert.equal((await state()).cottageTome.reads,0);
    s=checkRead(await act('read tome',readInput,{shotName:'first-reading'}),1,
      touch?['examine tome','turn page','read tome']:['examine pedestal','examine tome','read tome'],
      touch?/happens upon a Book of Hours/i:/偶遇一本《时祷书》/);
    await exportPlayed('first-reading');
    await reload('after-first-reading');

    await act('turn page',()=>tap(leaf),{shotName:'turn-after-first-read'});
    assert.equal((await state()).cottageTome.reads,1);
    const beforeMenu=await saved();
    await page.keyboard.press('Escape');
    assert.equal((await state()).mode,'paused');
    await page.keyboard.press('Escape');
    assert.equal((await state()).mode,'exploring');
    assert.deepEqual((await saved()).engine.tomeInputs,beforeMenu.engine.tomeInputs);
    if(touch)await useEnglish();
    else await standForTome();
    s=checkRead(await act('read tome',readInput,{shotName:'second-reading'}),2,
      ['read tome','turn page','read tome'],touch?/puzzles over the Book of Hours/i:/苦思《时祷书》/);
    await exportPlayed('second-reading');
    await reload('after-second-reading');

    await throughBack('herb_garden');
    await throughBack('cottage');
    s=checkRead(await act('read tome',()=>tap(tome),{shotName:'reading-after-revisit'}),3,
      ['enter back door','enter back door','read tome'],/Book of Hours|时祷书/i);
    assert.equal(s.cottageCage.lemming,true);
    assert.equal(s.cottageCage.open,false);
    assert.equal((await saved()).engine.state.itemLoc.lemming,'cage');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);

    if(!touch){
      await page.keyboard.press('i');
      await page.keyboard.press('i');
      assert.equal((await state()).turns,s.turns);
      assert.deepEqual((await saved()).engine.tomeInputs,['enter back door','read tome','inventory']);
      await page.keyboard.press('Escape');
      await press(page.getByRole('tab',{name:'探索进度'}));
      await press(page.locator('#save-now'));
      const manuallySaved=(await saved()).engine.tomeInputs;
      assert.deepEqual(manuallySaved,['read tome','inventory','save']);
      const [download]=await Promise.all([page.waitForEvent('download'),press(page.locator('#export-save'))]);
      assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')).engine.tomeInputs,manuallySaved);
      assert.deepEqual((await saved()).engine.tomeInputs,manuallySaved);
      await page.keyboard.press('Escape');
      assert.equal((await state()).turns,s.turns);
      await reload('manual-save');
      checkRead(await act('read tome',()=>tap(tome),{shotName:'reading-after-manual-save'}),4,
        ['inventory','save','read tome'],/时祷书/);
    }
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null),save:await saved().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  await replay('desktop-tome',source,false);
  await replay('touch-tome',source,true);
  await replay('portable-book',paperback,false);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
