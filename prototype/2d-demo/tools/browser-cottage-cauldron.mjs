// Real back-door travel from T74's played book save. The optional baseline run
// exports genuine held and dropped garlic saves from the pre-refuse build.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter } from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_CAULDRON_UPSTREAM||join(evidence,'t74-cottage-tome-final','desktop-tome-second-reading-played.json');
const old=process.env.LEGACY_CAULDRON_DIR||join(evidence,'t75-cauldron-legacy');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-cauldron');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const recordLegacy=process.argv.includes('--record-legacy');
const refuse='herb_garden:refuse',pot='cottage:cauldron',rim='cottage:cauldron-rim',steam='cottage:steam';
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
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const get=(s,id)=>s.objects.find(item=>item.id===id);
  const garlic=s=>s.objects.filter(item=>item.itemId==='garlic'&&item.visual!==false);
  const press=locator=>touch?locator.tap():locator.click();
  const shot=label=>page.screenshot({path:join(output,name+'-'+label+'.png')});

  async function until(predicate,label) {
    for(let frame=0;frame<180;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.player));
  }
  async function dialogue(label) {
    const text=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待场景反馈');
      if(s.mode==='dialogue'){
        text.push(await page.locator('#text').innerText());
        if(label&&text.length===1)await shot(label);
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
    const target=get(await state(),id);
    assert.ok(target,'缺少实景触点 '+id);
    await click(target.pointerShape?pointerCenter(target):[target.x,target.y-5]);
  }
  async function stand([x,y],face) {
    const room=(await state()).room;
    await click([x,y]);
    const s=await until(s=>!s.navigation.path.length&&!s.processing,'走到 '+x+','+y);
    assert.equal(s.room,room);
    assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<9,'没有可站的脚点');
    await page.keyboard.down(face);
    await tick(14);
    await page.keyboard.up(face);
  }
  const F=()=>page.keyboard.press('f');

  async function act(command, action,{to,score=0,turns=1,lookShot,motionShot}={}) {
    const before=await state();
    await action();
    await until(s=>!s.processing&&(s.turns>before.turns||s.room!==before.room||s.mode==='dialogue'),'执行 '+command);
    if(motionShot){
      await tick(260);
      assert.equal((await state()).cauldronSteam,'surge');
      await shot(motionShot);
    }
    const {s,text}=await dialogue(lookShot);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to??before.room);
    assert.equal(s.turns,before.turns+turns,command);
    assert.equal(s.score,before.score+score,command);
    if(to)assert.equal(s.navigation.arrival.fromRoom,before.room,command);
    const {itemLoc,flags}=(await saved()).engine.state;
    records.push({from:before.room,to:s.room,command,turns:s.turns,score:s.score,garlic:itemLoc.garlic,flags:flags.filter(f=>/garlic|refuse/.test(f)),text});
    return {s,text};
  }
  async function cross(to) {
    const s=await state();
    assert.equal(s.cottageDoors.backOpen,true);
    return act('enter back door',()=>tap(s.room+':back-threshold'),{to});
  }
  async function openBag() {
    if(!touch){await page.keyboard.press('i');return;}
    const box=await page.locator('canvas').boundingBox();
    const input=await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1},
      ]});
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally {await input.detach();}
    await page.locator('#menu-bag').tap();
  }
  async function holdGarlic() {
    if((await state()).heldItem==='garlic')return;
    await openBag();
    await press(page.getByRole('button',{name:/^(?:蒜瓣|大蒜)$/}));
    assert.equal((await state()).heldItem,'garlic');
  }
  async function dropGarlic() {
    await holdGarlic();
    await openBag();
    return act('drop garlic',()=>press(page.locator('#inventory-drop')));
  }
  async function reload(label) {
    const before=await state(),beforeSave=await saved();
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩 '+label);
    const {s}=await dialogue();
    const current=await saved();
    assert.equal(s.turns,before.turns,label);
    assert.equal(s.score,before.score,label);
    assert.deepEqual(s.cottageCage,before.cottageCage,label);
    assert.deepEqual(s.cottageDoors,before.cottageDoors,label);
    assert.equal(current.engine.state.itemLoc.garlic,beforeSave.engine.state.itemLoc.garlic,label);
    assert.deepEqual(garlic(s).map(x=>[x.id,x.x,x.y]),garlic(before).map(x=>[x.id,x.x,x.y]),label);
    records.push({reload:label,room:s.room,turns:s.turns,garlic:current.engine.state.itemLoc.garlic});
    return s;
  }
  async function exportPlayed(label) {
    await writeFile(join(output,label+'-played.json'),JSON.stringify(await saved(),null,2));
  }
  async function takeGarlic(score) {
    const s=await state();
    assert.equal(garlic(s).length,1);
    const id=garlic(s)[0].id;
    if(!garlic(s)[0].visualOptions?.onPile && !s.observed.includes(id) && garlic(s)[0].actions.some(a=>a.command==='examine garlic'))
      await act('examine garlic',()=>tap(id));
    const result=await act('take garlic',()=>tap(id),{score});
    assert.equal(result.s.inventory.filter(item=>item==='garlic').length,1);
    assert.equal(garlic(result.s).length,0);
    return result.s;
  }
  async function addToPot() {
    await holdGarlic();
    if(!touch)await stand([240,194],'w');
    const {s,text}=await act('put garlic in cauldron',touch?()=>tap(rim):F,{score:1,motionShot:'garlic-steam'});
    assert.match(text.join(' '),/蒸汽|蒸气|汽团/);
    assert.ok(!s.inventory.includes('garlic'));
    assert.notEqual(s.heldItem,'garlic');
    assert.equal((await saved()).engine.state.itemLoc.garlic,'destroyed');
    assert.equal((await reload('garlic-consumed')).cauldronSteam,'idle');
    await act('look in cauldron',()=>tap(rim));
    assert.equal((await saved()).engine.state.itemLoc.garlic,'destroyed');
    return s;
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
    assert.equal(s.cottageCage.lemming,true);
    assert.equal(s.cottageCage.open,false);
    if(recordLegacy){
      assert.equal(s.room,'cottage');
      await cross('herb_garden');
      await takeGarlic(0);
      await dropGarlic();
      assert.equal(garlic(await state()).length,1);
      await exportPlayed('old-garlic-dropped');
      await takeGarlic(0);
      await cross('cottage');
      await exportPlayed('old-garlic-carried');
      return;
    }
    if(name==='legacy-carried') {
      assert.equal(original.itemLoc.garlic,'inventory');
      assert.ok(!original.flags.includes('garden_garlic_rules'));
      assert.equal(s.room,'cottage');
      assert.equal(s.inventory.filter(item=>item==='garlic').length,1);
      await addToPot();
      return;
    }
    if(name==='legacy-dropped'){
      assert.equal(original.itemLoc.garlic,'herb_garden');
      assert.ok(!original.flags.includes('garden_garlic_rules'));
      assert.equal(s.room,'herb_garden');
      assert.equal(garlic(s).length,1);
      await reload('legacy-keeps-dropped-garlic');
      await takeGarlic(0);
      await cross('cottage');
      await addToPot();
      return;
    }

    assert.equal(s.room,'cottage');
    assert.ok(get(s,pot)&&get(s,rim)&&get(s,steam));
    assert.equal(s.cottageTome.read,true);
    if(!touch)await stand([239,196],'w');
    const body=await act('examine cauldron',touch?()=>tap(pot):F,{lookShot:'pot-body'});
    assert.match(body.text.join(' '),/锅|铁|汽/);
    const inside=await act('look in cauldron',()=>tap(rim),{lookShot:'pot-interior'});
    assert.match(inside.text.join(' '),/沸|黑|暗/);
    const rising=await act('examine steam',()=>tap(steam),{lookShot:'ordinary-steam'});
    assert.match(rising.text.join(' '),/汽|气|扭/);

    ({s}=await cross('herb_garden'));
    assert.ok(get(s,refuse));
    assert.equal(garlic(s).length,0);
    await shot('untouched-refuse');
    if(!touch)await stand([430,147],'a');
    const inspect=touch?()=>tap(refuse):F;
    ({s}=await act('examine refuse',inspect,{lookShot:'inspected-refuse'}));
    assert.equal(garlic(s).length,0,'普通观察不能揭开蒜');
    assert.equal((await saved()).engine.state.itemLoc.garlic,'cottage_refuse');
    ({s}=await act('search refuse',inspect));
    assert.equal(garlic(s).length,1);
    assert.equal((await saved()).engine.state.itemLoc.garlic,'herb_garden');
    await shot('garlic-revealed');
    await reload('previous-search');
    ({s}=await act('search refuse',()=>tap(refuse)));
    assert.equal(garlic(s).length,1,'重复翻找不能再生一瓣');
    await takeGarlic(1);
    if(!touch){
      await holdGarlic();
      ({s}=await act('put garlic on pile',()=>tap(refuse)));
      assert.equal(garlic(s).length,1);
      assert.equal(garlic(s)[0].visualOptions.onPile,true);
      await takeGarlic(0);
    }
    ({s}=await dropGarlic());
    assert.equal(garlic(s).length,1);
    await shot('garlic-dropped');
    await reload('picked-and-dropped');
    await takeGarlic(0);
    await cross('cottage');

    // The pot cannot consume a clove that is merely on the floor next to it.
    if(!touch){
      await dropGarlic();
      await act('look in cauldron',()=>tap(rim));
      assert.equal((await saved()).engine.state.itemLoc.garlic,'cottage');
      await takeGarlic(0);
    }
    await addToPot();
    ({s}=await cross('herb_garden'));
    assert.equal(garlic(s).length,0);
    ({s}=await act('search refuse',()=>tap(refuse)));
    assert.equal(garlic(s).length,0);
    assert.equal((await saved()).engine.state.itemLoc.garlic,'destroyed');
    assert.equal(s.score,original.score+2);
    assert.equal(s.cottageCage.lemming,true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await exportPlayed(name+'-finished');
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null),save:await saved().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  if(recordLegacy){
    await replay('record-legacy',source);
  }else{
    await replay('desktop-cauldron',source);
    await replay('touch-cauldron',source,true);
    await replay('legacy-carried',join(old,'old-garlic-carried-played.json'));
    await replay('legacy-dropped',join(old,'old-garlic-dropped-played.json'),true);
  }
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
