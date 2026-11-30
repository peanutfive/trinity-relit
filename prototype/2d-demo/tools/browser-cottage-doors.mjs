// Play the same door sequence in normal and mirrored rooms, including real touch inputs.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium }=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const straight=process.env.PLAYED_STRAIGHT_SAVE||join(evidence,'t60-vertex-regression','hd2d-export.json');
const mirrored=process.env.PLAYED_MIRRORED_SAVE||join(evidence,'t60-vertex-regression','vertex-installed.json');
const legacy=process.env.PLAYED_LEGACY_COTTAGE_SAVE||join(evidence,'t70-cottage-legacy','old-cottage-browser.json');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-doors');
const url=process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
const reports=[],errors=[];

async function replay(file,touch,flip){
  const old=file===legacy;
  const mode=old?'legacy':touch?'mobile-mirrored':'desktop-normal';
  const saved=JSON.parse(await readFile(file,'utf8')).engine.state;
  assert.equal(saved.flipped,flip);
  if(!old)assert.ok(!saved.visited.includes('bluff')&&!saved.visited.includes('cottage'));
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',error=>errors.push(`${mode}: ${error.message}`));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(`${mode}: ${msg.text()}`);});
  page.on('response',res=>{if(res.status()>=400)errors.push(`${mode}: ${res.status()} ${res.url()}`);});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const object=(s,id)=>s.objects.find(prop=>prop.id===id);
  const shot=name=>page.screenshot({path:join(output,`${mode}-${name}.png`)});
  const records=[];
  const combinations=new Set();
  const forward=flip?'w':'e', backward=flip?'e':'w';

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
    for(let count=0;count<90;count++){
      const s=await until(s=>!s.processing,'等待读写');
      if(s.mode==='dialogue'){
        if(s.dialogue.text)text.push(s.dialogue.text);
        if(touch)await page.locator('#next').tap();else await page.locator('#next').click();
      }else if(s.narrative.busy)await tick(100);
      else return {s,text};
    }
    throw Error('对白仍未结束');
  }

  async function click([x,y]){
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }

  async function tap(id){
    const prop=typeof id==='object'?id:object(await state(),id);
    assert.ok(prop,id);
    await click(prop.pointerShape?pointerCenter(prop):[prop.x,prop.y-5]);
  }

  async function action(command,input,to=null){
    const before=await state();
    await input();
    await until(s=>!s.processing&&s.lastCommand===command&&(s.turns>before.turns||s.mode==='dialogue'),command);
    const {s,text}=await drain();
    assert.equal(s.turns,before.turns+1);
    assert.equal(s.score,before.score);
    assert.equal(s.room,to??before.room);
    if(to)assert.equal(s.navigation.arrival?.fromRoom,before.room);
    records.push({from:before.room,to:s.room,command,turn:s.turns,doors:s.cottageDoors,arrival:s.navigation.arrival,text});
    return {s,text};
  }

  function doors(s,front,back){
    assert.deepEqual([s.cottageDoors.frontOpen,s.cottageDoors.backOpen],[front,back]);
    assert.notEqual(s.routeMarker?.exit?.target,s.room,'关闭的门不能显示回到本房间的路牌');
    combinations.add(`${Number(front)}${Number(back)}`);
  }

  async function walk(to){
    const before=await state();
    const route=before.exits.find(e=>e.target===to&&!e.locked);
    assert.ok(route,`${before.room} · ${to}`);
    await tick(550);
    return action(route.dir,()=>click([route.x,route.y]),to);
  }

  const leaf=(side,room)=>`${room}:${side}-door`;
  const opening=(side,room)=>`${room}:${side}-threshold`;
  async function doorAction(verb,side){
    const at=await state();
    return action(`${verb} ${side} door`,()=>tap(leaf(side,at.room)));
  }

  async function cross(side,to,dir,withF=false){
    const before=await state();
    const doorway=object(before,opening(side,before.room));
    assert.ok(doorway,`${before.room} open ${side} doorway`);
    const passage=doorway.actions.find(a=>a.command===dir||a.command===`enter ${side} door`);
    assert.ok(passage);
    assert.ok(before.exits.some(e=>e.dir===dir&&e.target===to&&!e.locked));
    if(withF&&before.nearby!==doorway.label){
      const dx=doorway.x-before.player.x,dy=doorway.y-before.player.y;
      const key=Math.abs(dx)>Math.abs(dy)?(dx<0?'ArrowLeft':'ArrowRight'):(dy<0?'ArrowUp':'ArrowDown');
      await page.keyboard.down(key);
      try{await tick(48);}finally{await page.keyboard.up(key);}
      const aimed=await state();
      assert.equal(aimed.room,before.room);
      assert.equal(aimed.nearby,doorway.label);
    }
    return (await action(passage.command,withF?()=>page.keyboard.press('f'):()=>tap(doorway),to)).s;
  }

  async function walkAgainstClosed(dir){
    const before=await state();
    const key=dir==='w'?'ArrowLeft':'ArrowRight';
    await page.keyboard.down(key);
    try{await tick(850);}finally{await page.keyboard.up(key);}
    const after=await state();
    assert.equal(after.room,before.room);
    assert.equal(after.turns,before.turns);
    records.push({blockedWalk:dir,room:after.room,turn:after.turns,position:[after.player.x,after.player.y]});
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
    assert.deepEqual(s.cottageDoors,before.cottageDoors);
    records.push({reload:name,room:s.room,turn:s.turns,doors:s.cottageDoors});
    return s;
  }

  async function checkMap(){
    const before=await state();
    await page.keyboard.press('m');
    await until(s=>s.mode==='map','打开章节地图');
    for(const name of ['bluff','herb_garden']){
      const links=page.locator(`[data-from="cottage"][data-to="${name}"], [data-from="${name}"][data-to="cottage"]`);
      assert.ok(await links.count(),`地图保留已经走过的小屋路线 ${name}`);
    }
    assert.match(await page.locator('.map-route-summary').textContent(),/门已关/);
    await shot('closed-doors-map');
    await page.keyboard.press('m');
    assert.equal((await state()).turns,before.turns);
  }

  try{
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await page.locator('#start').click();
    await drain();
    await page.keyboard.press('Escape');
    await page.getByRole('tab',{name:'探索进度'}).click();
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===saved.room&&s.mode!=='paused'&&!s.processing,'读取真实存档');
    const {s:loaded}=await drain();
    assert.equal(loaded.score,saved.score);
    assert.equal(loaded.turns,saved.turns);
    assert.equal(loaded.flipped,flip);
    if(old){
      assert.equal(loaded.room,'cottage');
      if(!loaded.cottageDoors.frontOpen){
        if(!loaded.observed.includes(leaf('front','cottage')))await doorAction('examine','front');
        await doorAction('open','front');
      }
      const outside=await cross('front','bluff',backward);
      assert.ok(outside.cottageDoors.frontOpen);
      assert.deepEqual(outside.inventory,loaded.inventory);
      await shot('can-leave-old-interior');
      reports.push({legacy:file,records});
      return;
    }

    if(saved.room==='vertex')await action('d',()=>tap('vertex:stairs'),'bottom_of_stairs');
    await walk('under_cliff');await walk('craters_edge');
    const {s:bluff}=await walk('bluff');
    doors(bluff,false,false);
    const outsideFront=object(bluff,leaf('front','bluff'));
    assert.ok(outsideFront);
    records.push({door:'front',room:bluff.room,paintedTouch:pointerCenter(outsideFront),direction:forward});
    await shot('first-closed-front');
    await doorAction('examine','front');
    if(!touch)await walkAgainstClosed(forward);
    doors((await doorAction('open','front')).s,true,false);
    doors(await cross('front','cottage',forward,!touch),true,false);
    await shot('front-only');

    await doorAction('examine','back');
    doors((await doorAction('open','back')).s,true,true);
    await shot('both-open');
    doors((await doorAction('close','front')).s,false,true);
    await shot('back-only');
    const garden=await cross('back','herb_garden',forward);
    doors(garden,false,true);
    records.push({door:'back',room:garden.room,paintedTouch:pointerCenter(object(garden,leaf('back','herb_garden'))),direction:backward});
    const thyme=object(garden,'completion:item:thyme');
    assert.ok(thyme);
    const plant=await action('examine thyme',()=>tap(thyme));
    assert.match(plant.text.join(' '),/巨菌|蘑菇|破坏|受损/);
    const picking=await action('take thyme',()=>tap(thyme));
    assert.match(picking.text.join(' '),/所剩无几|所剩不多|没剩|没有多少|没多少/);
    assert.ok(!picking.s.inventory.includes('thyme'));
    assert.ok(object(picking.s,thyme.id));
    await shot('thyme-left-in-garden');

    doors((await doorAction('close','back')).s,false,false);
    doors(await reload('back-shut-outside'),false,false);
    if(!touch)await walkAgainstClosed(backward);
    doors((await doorAction('open','back')).s,false,true);
    doors(await cross('back','cottage',backward),false,true);
    doors((await doorAction('close','back')).s,false,false);
    doors(await reload('both-closed-in-cottage'),false,false);
    await shot('both-closed');
    if(!touch)await checkMap();
    doors((await doorAction('open','front')).s,true,false);
    doors(await cross('front','bluff',backward),true,false);
    doors((await doorAction('close','front')).s,false,false);
    assert.equal(combinations.size,4);
    reports.push({touch,flip,file,combinations:[...combinations],records});
  }catch(error){
    await shot('failure').catch(()=>{});
    reports.push({touch,flip,file,records,state:await state().catch(()=>null)});
    throw error;
  }finally{await page.close();}
}

try{
  const failures=[];
  for(const [file,touch,flip] of [[straight,false,false],[mirrored,true,true],[legacy,false,false]]){
    try{await replay(file,touch,flip);}catch(error){failures.push(error.message);}
  }
  if(failures.length)throw Error(failures.join('\n'));
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('前后门四种开合、镜向触屏、旧档脱离和药草园百里香通过');
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
