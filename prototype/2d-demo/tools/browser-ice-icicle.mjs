// Visit the cave as an early player with an umbrella and a later player with a spade.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const early=process.env.PLAYED_UMBRELLA_SAVE||join(evidence,'t60-vertex-regression','vertex-installed.json');
const late=process.env.PLAYED_SPADE_SAVE||join(evidence,'t47-t48-ferry-final','cemetery-partly-searched.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-ice-icicle');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
const cluster='ice_cavern:icicles';
const exit='ice_cavern:exit';
const spray='waterfall:spray';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const reports=[],errors=[];

async function replay(file,touch){
  const prefix=touch?'mobile-umbrella':'desktop-spade';
  const prelude=JSON.parse(await readFile(file,'utf8')).engine.state;
  assert.equal(prelude.room,touch?'vertex':'cemetery');
  assert.equal(prelude.itemLoc[touch?'umbrella':'spade'],'inventory');
  assert.ok(!prelude.visited.includes('ice_cavern'));
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',error=>errors.push(`${prefix}: ${error.message}`));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(`${prefix}: ${msg.text()}`);});
  page.on('response',res=>{if(res.status()>=400)errors.push(`${prefix}: ${res.status()} ${res.url()}`);});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const prop=(s,id)=>s.objects.find(object=>object.id===id);
  const ice=s=>s.objects.filter(object=>object.itemId==='icicle'&&object.visual!==false);
  const shot=name=>page.screenshot({path:join(output,`${prefix}-${name}.png`)});
  const records=[];

  async function until(predicate,label){
    for(let frame=0;frame<170;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(80);
    }
    const s=await state();
    throw Error(`${label} · ${s.room}, ${s.mode}, (${s.player.x},${s.player.y}), ${s.lastCommand}`);
  }

  async function drain(){
    const text=[];
    for(let count=0;count<85;count++){
      const s=await until(s=>!s.processing,'等待行动');
      if(s.mode==='dialogue'){
        if(s.dialogue.text)text.push(s.dialogue.text);
        if(touch)await page.locator('#next').tap();
        else await page.locator('#next').click();
      }else if(s.narrative.busy)await tick(100);
      else return {s,text};
    }
    throw Error('对白仍未结束');
  }

  async function click([x,y]){
    const c=await page.locator('canvas').boundingBox();
    const point=[c.x+x*c.width/480,c.y+y*c.height/288];
    if(touch)await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  }

  async function tap(id){
    const item=typeof id==='object'?id:prop(await state(),id);
    assert.ok(item,String(id));
    const point=item.kind==='cliff_stone_steps'?[item.x,item.y]:item.pointerShape?pointerCenter(item):[item.x,item.y-5];
    await click(point);
  }

  async function act(command,input,points=0){
    const before=await state();
    await input();
    await until(s=>!s.processing&&s.lastCommand===command&&(s.turns>before.turns||s.mode==='dialogue'),command);
    const {s,text}=await drain();
    assert.equal(s.room,before.room);
    assert.equal(s.score,before.score+points);
    records.push({command,room:s.room,turn:s.turns,score:s.score,icicle:s.icicle,text});
    return {s,text};
  }

  async function move(dir,to,input){
    let before=(await drain()).s;
    const from=before.room;
    for(let count=0;count<3;count++){
      await tick(550);
      await input();
      await until(s=>!s.processing&&(s.room===to||s.mode==='dialogue'||s.turns>before.turns),`${dir} 到 ${to}`);
      const {s,text}=await drain();
      assert.equal(s.score,before.score);
      if(s.room===to){
        assert.equal(s.lastCommand,dir);
        assert.equal(s.navigation.arrival?.fromRoom,from);
        assert.equal(s.turns,before.turns+1);
        records.push({from,to,command:dir,arrival:s.navigation.arrival,turn:s.turns,score:s.score,icicle:s.icicle,text});
        return s;
      }
      assert.match(s.lastCommand,/^(look|examine |search waterfall)/);
      before=s;
    }
    throw Error(`${from} 未通向 ${to}`);
  }

  async function groundExit(dir,to){
    const route=(await state()).exits.find(e=>!e.locked&&e.dir===dir&&e.target===to);
    assert.ok(route,`${dir} ${to}`);
    return move(dir,to,()=>click([route.x,route.y]));
  }

  async function openBag(){
    if(!touch){await page.keyboard.press('i');return;}
    const box=await page.locator('canvas').boundingBox();
    const input=await page.context().newCDPSession(page);
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
      {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1},
    ]});
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await input.detach();
    await page.locator('#menu-bag').tap();
  }

  async function hold(id,name){
    await openBag();
    const item=page.getByRole('button',{name,exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,id);
  }

  async function clearHand(){
    if(!(await state()).heldItem)return;
    if(touch)await page.locator('#clear-hand').tap();else await page.locator('#clear-hand').click();
  }

  async function enterCave(){return move('w','ice_cavern',()=>tap(spray));}
  async function leaveCave(){
    const passage=prop(await state(),exit);
    return move(passage.actions[0].command,'waterfall',()=>tap(passage));
  }

  async function fromWaterfall(){
    await move('d','bottom_of_stairs',()=>tap('vertex:stairs'));
    const towardFalls=(await state()).flipped?'e':'w';
    await groundExit(towardFalls,'south_bog');
    await groundExit(towardFalls,'waterfall');
    return enterCave();
  }

  async function fromBarrow(){
    assert.equal(prelude.itemLoc.splinter,'inventory');
    await move('n','barrow',()=>tap('cemetery:crypt'));
    await move('n','ossuary',()=>tap('barrow:north'));
    await act('examine bones',()=>tap('ossuary:bones'));
    await act('search bones',()=>tap('ossuary:bones'));
    await act('examine key',()=>tap('ossuary:skeleton-key'));
    await act('take key',()=>tap('ossuary:skeleton-key'),1);
    await move('s','barrow',()=>tap('ossuary:opening'));
    await hold('key_barrow','骸骨钥匙');
    await act('put key in hole',()=>tap('barrow:keyhole'));
    await act('examine key',()=>tap('barrow:fitted-key'));
    await act('turn key',()=>tap('barrow:fitted-key'),1);
    return move('d','ice_cavern',()=>tap('barrow:slope'));
  }

  async function reload(name){
    const before=await state();
    await page.reload();
    await page.locator('#continue-save').click();
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩');
    const {s}=await drain();
    assert.equal(s.turns,before.turns);
    assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);
    assert.deepEqual(s.icicle,before.icicle);
    assert.deepEqual(ice(s).map(o=>[o.id,o.x,o.y]),ice(before).map(o=>[o.id,o.x,o.y]));
    records.push({reload:name,room:s.room,turn:s.turns,score:s.score,icicle:s.icicle});
    return s;
  }

  async function takeIce(points){
    const s=await state(),[item]=ice(s);
    assert.equal(ice(s).length,1);
    if(!s.observed.includes(item.id))await act('examine icicle',()=>tap(item));
    const taken=await act('take icicle',()=>tap(item),points);
    assert.ok(taken.s.inventory.includes('icicle'));
    assert.equal(ice(taken.s).length,0);
    return taken.s;
  }

  async function recoverSpade(){
    const [item]=(await state()).objects.filter(o=>o.itemId==='spade');
    assert.ok(item);
    if(!(await state()).observed.includes(item.id))await act('examine spade',()=>tap(item));
    const recovered=await act('take spade',()=>tap(item));
    assert.ok(recovered.s.inventory.includes('spade'));
  }

  async function dropIce(){
    await hold('icicle','冰锥');
    await openBag();
    const button=page.locator('#inventory-drop');
    const placed=await act('drop icicle',()=>touch?button.tap():button.click());
    assert.ok(!placed.s.inventory.includes('icicle'));
    assert.equal(ice(placed.s).length,1);
    return placed.s;
  }

  async function exportIce(){
    await page.keyboard.press('Escape');
    await page.getByRole('tab',{name:'探索进度'}).click();
    const download=page.waitForEvent('download');
    await page.locator('#export-save').click();
    const path=join(output,`${prefix}-ice-held-played.json`);
    await (await download).saveAs(path);
    await page.keyboard.press('Escape');
    return path;
  }

  async function openSave(path,room){
    await page.keyboard.press('Escape');
    await page.getByRole('tab',{name:'探索进度'}).click();
    await page.locator('#save-file').setInputFiles(path);
    await until(s=>s.room===room&&s.mode!=='paused'&&!s.processing,'读取真实存档');
    return (await drain()).s;
  }

  const warmth=s=>s.icicle.warmTurns;
  const look=()=>act('look',()=>page.keyboard.press('l'));

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await page.locator('#start').click();
    await drain();
    const start=await openSave(file,prelude.room);
    assert.equal(start.turns,prelude.turns);
    assert.equal(start.score,prelude.score);
    const came=await (touch?fromWaterfall():fromBarrow());
    assert.equal(ice(came).length,0);
    const seen=await act('examine icicles',()=>tap(cluster));
    assert.match(seen.text.join(' '),/够不着|够不到|太高|够不及/);
    assert.equal(ice(seen.s).length,0);
    await shot('hanging-cluster');

    await hold(touch?'umbrella':'spade',touch?'雨伞':'铲子');
    const struck=await act(touch?'hit icicles with umbrella':'throw spade at icicles',()=>tap(cluster));
    assert.equal(ice(struck.s).length,1);
    assert.ok(!struck.s.inventory.includes('icicle'));
    assert.ok(struck.s.icicle.loose&&struck.s.icicle.dislodged);
    assert.equal(warmth(struck.s),0);
    if(touch)assert.ok(struck.s.inventory.includes('umbrella')&&struck.s.heldItem==='umbrella');
    else{
      assert.ok(!struck.s.inventory.includes('spade'));
      assert.equal(struck.s.objects.filter(o=>o.itemId==='spade').length,1);
    }
    await clearHand();
    await reload('single-icicle-on-floor');
    await shot('detached-icicle');
    const taken=await takeIce(1);
    assert.equal(warmth(taken),0);
    if(!touch)await recoverSpade();
    const checkpoint=await exportIce();

    const cold=await dropIce();
    assert.equal(warmth(cold),0);
    await reload('placed-on-cold-floor');
    await leaveCave();
    if(!touch){for(let step=0;step<7;step++)assert.equal(warmth((await look()).s),0);}
    const back=await enterCave();
    assert.equal(warmth(back),0);
    assert.equal(ice(back).length,1);
    await takeIce(0);

    let warm=await leaveCave();
    assert.equal(warmth(warm),1);
    assert.ok(warm.inventory.includes('icicle'));
    if(!touch){
      assert.equal(warmth((await look()).s),2);
      const shining=await look();
      assert.equal(warmth(shining.s),3);
      assert.match(shining.text.join(' '),/发亮|泛起水光/);
      await tick(900);
      assert.equal(warmth(await state()),3);
      await reload('shining-in-warm-air');
    }
    assert.equal(warmth(await enterCave()),0);

    warm=await leaveCave();
    assert.equal(warmth(warm),1);
    const placed=await dropIce();
    assert.equal(warmth(placed),2);
    assert.equal(placed.icicle.location,'waterfall');
    await reload('warm-ground-before-melting');
    for(let stage=3;stage<=6;stage++){
      const changed=await look();
      if(stage<6){
        assert.equal(warmth(changed.s),stage);
        assert.equal(ice(changed.s).length,1);
        if(stage===4){assert.match(changed.text.join(' '),/融|化/);await shot('melting-on-ground');}
      }else{
        assert.equal(ice(changed.s).length,0);
        assert.ok(!changed.s.inventory.includes('icicle'));
        assert.equal(changed.s.icicle.melted,true);
        assert.match(changed.text.join(' '),/消失|融化|化尽|化成/);
      }
    }
    await reload('fully-melted');
    const emptied=await enterCave();
    assert.equal(ice(emptied).length,0);
    assert.equal(emptied.score,taken.score);
    await hold(touch?'umbrella':'spade',touch?'雨伞':'铲子');
    const repeated=await act(touch?'hit icicles with umbrella':'throw spade at icicles',()=>tap(cluster));
    assert.equal(ice(repeated.s).length,0);
    assert.equal(repeated.s.icicle.melted,true);
    if(!touch){
      const carrying=await openSave(checkpoint,'ice_cavern');
      assert.ok(carrying.icicle.carried);
      assert.equal(warmth(carrying),0);
      records.push({branch:'carried-until-slip',checkpoint});
      assert.equal(warmth(await leaveCave()),1);
      for(let stage=2;stage<=6;stage++){
        const changed=await look();
        assert.equal(warmth(changed.s),stage);
        if(stage<6){
          assert.ok(changed.s.icicle.carried);
          if(stage===4||stage===5)assert.match(changed.text.join(' '),/湿滑|握不住/);
        }else{
          assert.equal(changed.s.icicle.melted,true);
          assert.ok(!changed.s.inventory.includes('icicle'));
          assert.match(changed.text.join(' '),/滑脱.*粉碎/);
        }
      }
    }
    reports.push({touch,file,checkpoint,records,score:repeated.s.score});
  }catch(error){
    await shot('failure').catch(()=>{});
    reports.push({touch,file,records,state:await state().catch(()=>null)});
    throw error;
  }finally{
    await page.close();
  }
}

try{
  const failures=[];
  for(const [file,touch] of [[early,true],[late,false]]){
    try{await replay(file,touch);}catch(error){failures.push(error.message);}
  }
  if(failures.length)throw Error(failures.join('\n'));
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('早期雨伞、晚期铲子、取冰、重硬和暖地融化均已实走通过');
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{
  await browser.close();
}
