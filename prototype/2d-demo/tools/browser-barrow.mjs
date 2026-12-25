// Browser playthrough from a saved game that earned the bone key and a light source.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=process.env.PLAYED_LIT_KEY_SAVE||fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t68-lit-key/ossuary-key-taken-played.json',import.meta.url));
const legacy=process.env.PLAYED_LEGACY_KEY_SAVE||fileURLToPath(new URL('../../../artifacts/agent-team/evidence/t67-ossuary-key-release/ossuary-key-taken-played.json',import.meta.url));
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-barrow');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const browser=await chromium.launch({headless:true});
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function replay(file,touch){
  const old=file===legacy;
  const prefix=old?'legacy':touch?'mobile':'desktop';
  const saved=JSON.parse(await readFile(file,'utf8')).engine.state;
  assert.equal(saved.room,'ossuary');
  assert.equal(saved.itemLoc.key_barrow,'inventory');
  assert.equal(saved.flags.includes('barrow_passage_rules'),!old);
  if(!old)assert.equal(saved.itemLoc.splinter,'inventory');
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const object=(s,id)=>s.objects.find(prop=>prop.id===id);
  const shot=name=>page.screenshot({path:join(output,`${prefix}-${name}.png`)});
  const records=[];
  page.on('pageerror',error=>errors.push(`${prefix}: ${error.message}`));
  page.on('console',message=>{if(message.type()==='error')errors.push(`${prefix}: ${message.text()}`);});
  page.on('response',response=>{if(response.status()>=400)errors.push(`${prefix}: ${response.status()} ${response.url()}`);});

  async function until(predicate,label){
    for(let frame=0;frame<180;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(80);
    }
    const s=await state();
    throw Error(`${label} · ${s.room}, ${s.mode}, (${s.player.x},${s.player.y}), ${s.lastCommand}`);
  }

  async function drain(){
    const text=[];
    for(let i=0;i<90;i++){
      const s=await until(s=>!s.processing,'等候行动');
      if(s.mode==='dialogue'){
        text.push(s.dialogue.text);
        if(touch)await page.locator('#next').tap();
        else await page.locator('#next').click();
      }else if(s.narrative.busy)await tick(100);
      else return {s,text};
    }
    throw Error('对白仍未结束');
  }

  async function click([x,y]){
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  }

  async function tap(id){
    const prop=object(await state(),id);
    assert.ok(prop,id);
    await click(prop.kind==='cliff_stone_steps'?[prop.x,prop.y]:prop.pointerShape?pointerCenter(prop):[prop.x,prop.y-5]);
  }

  async function act(cmd,input,points=0){
    const before=await state();
    await input();
    await until(s=>!s.processing&&s.lastCommand===cmd&&(s.mode==='dialogue'||s.turns>before.turns),cmd);
    const {s,text}=await drain();
    assert.equal(s.score,before.score+points);
    assert.equal(s.room,before.room);
    records.push({command:cmd,room:s.room,turn:s.turns,score:s.score,text});
    return {s,text};
  }

  async function through(id,dir,room,input=()=>tap(id)){
    let before=(await drain()).s;
    const start=before.room;
    for(let i=0;i<3;i++){
      await input();
      await until(s=>!s.processing&&(s.room===room||s.mode==='dialogue'||s.turns>before.turns),`${dir} 到 ${room}`);
      const {s,text}=await drain();
      assert.equal(s.score,before.score);
      if(s.room===room){
        assert.equal(s.lastCommand,dir);
        assert.equal(s.navigation.arrival?.fromRoom,start);
        assert.equal(s.turns,before.turns+1);
        records.push({from:start,to:room,command:dir,arrival:s.navigation.arrival,turn:s.turns,score:s.score,text});
        return s;
      }
      assert.match(s.lastCommand,/^(examine |look$)/);
      before=s;
    }
    throw Error(`${id} 未能通行至 ${room}`);
  }

  async function reload(name){
    const before=await state();
    await page.reload();
    await page.locator('#continue-save').click();
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'加载保存');
    const {s}=await drain();
    assert.equal(s.turns,before.turns);
    assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);
    assert.deepEqual(s.barrow,before.barrow);
    records.push({reload:name,room:s.room,turn:s.turns,score:s.score});
    return s;
  }

  async function holdKey(){
    if(touch){
      const box=await page.locator('canvas').boundingBox();
      const input=await page.context().newCDPSession(page);
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1},
      ]});
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await input.detach();
      await page.locator('#menu-bag').tap();
    }else await page.keyboard.press('i');
    const key=page.getByRole('button',{name:'骸骨钥匙',exact:true});
    if(touch)await key.tap();
    else await key.click();
    assert.equal((await state()).heldItem,'key_barrow');
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await page.locator('#start').click();
    await drain();
    await page.keyboard.press('Escape');
    await page.getByRole('tab',{name:'探索进度'}).click();
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room==='ossuary'&&s.mode!=='paused'&&!s.processing,'导入真实持钥匙存档');
    const {s:arrived}=await drain();
    assert.equal(arrived.turns,saved.turns);
    assert.equal(arrived.score,saved.score);
    assert.ok(arrived.inventory.includes('key_barrow'));
    const room=await through('ossuary:opening','s','barrow');
    if(old){
      assert.ok(room.barrow.legacyEscape);
      const south=room.exits.find(exit=>exit.dir==='s'&&exit.target==='cemetery'&&!exit.locked);
      assert.ok(south);
      const cemetery=await through('south','s','cemetery',()=>click([south.x,south.y]));
      assert.ok(cemetery.inventory.includes('key_barrow'));
      assert.equal(cemetery.score,saved.score);
      await shot('escaped-from-old-save');
      reports.push({legacy:file,records});
      return;
    }
    assert.equal(room.barrow.carriedLight,'splinter');
    assert.ok(room.barrow.gateClosed);
    assert.deepEqual([room.player.x,room.player.y],[241,123]);
    const gate=await act('examine door',()=>tap('barrow:door'));
    assert.match(gate.text.join(' '),/铁刺/);
    const hole=await act('examine hole',()=>tap('barrow:keyhole'));
    assert.match(hole.text.join(' '),/小/);
    assert.ok(!hole.s.barrow.keyFitted);
    assert.ok(!hole.s.exits.some(e=>!e.locked&&e.target==='ice_cavern'));
    await shot('wall-hole-without-key');

    await holdKey();
    const inserted=await act('put key in hole',()=>tap('barrow:keyhole'));
    assert.ok(inserted.s.barrow.keyFitted);
    assert.ok(!inserted.s.inventory.includes('key_barrow'));
    const fitted=await reload('fitted-before-turn');
    assert.ok(fitted.barrow.keyFitted&&!fitted.barrow.slopeOpen);
    assert.ok(!object(fitted,'barrow:keyhole'));
    await click([277,71]); // the original socket pixel must inspect, never extract
    await until(s=>s.mode==='dialogue' && s.lastCommand==='examine key','查看已插入的钥匙');
    await until(s=>!s.processing,'查看钥匙');
    const withdraw=page.locator('#barrow-withdraw');
    for(let i=0;i<8 && !await withdraw.isVisible();i++)await page.locator('#next').click();
    assert.ok(await page.locator('#barrow-turn').isVisible());
    await shot('bow-inspection');
    const withdrawn=await act('take key',()=>touch?withdraw.tap():withdraw.click());
    assert.ok(!withdrawn.s.barrow.keyFitted&&withdrawn.s.inventory.includes('key_barrow'));
    await holdKey();
    await act('put key in hole',()=>tap('barrow:keyhole'));
    await act('examine key',()=>tap('barrow:fitted-key'));
    await shot('fitted-key');
    const opened=await act('turn key',touch?()=>tap('barrow:fitted-key'):()=>page.keyboard.press('f'),1);
    assert.ok(opened.s.barrow.slopeOpen);
    assert.ok(opened.s.barrow.keyFitted);
    await tick(1250);await shot('slope-open');
    if(!touch){
      await through('barrow:north','n','ossuary');
      const back=await through('ossuary:opening','s','barrow');
      assert.ok(back.barrow.slopeOpen&&back.barrow.keyFitted);
    }

    const ice=await through('barrow:slope','d','ice_cavern');
    assert.ok(!ice.exits.some(e=>!e.locked&&e.target==='barrow'));
    assert.ok(ice.flags.includes('waterfall_opening_found'));
    assert.deepEqual([ice.player.x,ice.player.y],[283,216]);
    await shot('ice-cavern-from-slope');
    const stored=await reload('after-slide');
    const exit=object(stored,'ice_cavern:exit');
    const falls=await through(exit.id,exit.actions[0].command,'waterfall');
    assert.deepEqual([falls.player.x,falls.player.y],[148,80]);
    const cemetery=await through('waterfall:steps','n','cemetery');
    assert.deepEqual([cemetery.player.x,cemetery.player.y],[251,240]);
    await shot('cemetery-return');
    if(!touch){
      const revisited=await through('cemetery:crypt','n','barrow');
      assert.ok(revisited.barrow.gateClosed);
      assert.ok(revisited.barrow.keyFitted);
      assert.ok(!revisited.barrow.slopeOpen);
      assert.ok(!revisited.exits.some(e=>!e.locked&&e.target==='cemetery'));
      assert.deepEqual([revisited.player.x,revisited.player.y],[242,232]);
      await page.keyboard.down('ArrowDown');
      try{await tick(740);}finally{await page.keyboard.up('ArrowDown');}
      const blocked=await state();
      assert.equal(blocked.room,'barrow');
      assert.equal(blocked.turns,revisited.turns);
      assert.ok(blocked.player.y>revisited.player.y&&blocked.player.y<=260);
      records.push({gateStopsPlayer:[blocked.player.x,blocked.player.y],turn:blocked.turns});
      await shot('reentered-gate-closed');
      await act('examine key',()=>tap('barrow:fitted-key'));
      const reopened=await act('turn key',()=>click([277,71]));
      assert.ok(reopened.s.barrow.slopeOpen);
      assert.equal(reopened.s.score,saved.score+1);
    }
    reports.push({touch,records,score:(await state()).score});
  }catch(error){
    await shot('failure').catch(()=>{});
    reports.push({touch,old,records,state:await state().catch(()=>null)});
    throw error;
  }finally{
    await page.close();
  }
}

try{
  const failures=[];
  for(const [file,touch] of [[source,false],[source,true],[legacy,false]]){
    try{await replay(file,touch);}catch(error){failures.push(error.message);}
  }
  if(failures.length)throw Error(failures.join('\n'));
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,source,reports,errors},null,2));
  console.log('土冢钥匙、滑坡、冰穴、瀑布、墓地返程和旧档验收通过');
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{
  await browser.close();
}
