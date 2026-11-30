// Both starting files were exported through the game before the portable cage existed.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pointerCenter } from './browser-islet-route.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const output = process.env.QA_OUTPUT || join(tmpdir(), 'trinity-cottage-cage');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const branches = [
  {name:'first-visit', file:process.env.PLAYED_STRAIGHT_SAVE || join(evidence,'t60-vertex-regression','hd2d-export.json'), touch:false},
  {name:'old-cottage', file:process.env.PLAYED_LEGACY_COTTAGE_SAVE || join(evidence,'t70-cottage-legacy','old-cottage-browser.json'), touch:true},
];
const cage = 'cottage:cage', latch = 'cottage:cage-door';
const errors = [], reports = [];
await mkdir(output, {recursive:true});
const browser = await chromium.launch({headless:true});

async function play({name,file,touch}) {
  const saved = JSON.parse(await readFile(file,'utf8')).engine.state;
  assert.equal(saved.visited.includes('cottage'),touch);
  assert.equal(saved.itemLoc.cage,undefined);
  const page = await browser.newPage(touch ? {viewport:{width:390,height:844},isMobile:true,hasTouch:true} : {viewport:{width:1440,height:900}});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{ if(msg.type()==='error') errors.push(msg.text()); });
  page.on('response',res=>{ if(res.status()>=400) errors.push(res.status()+' '+res.url()); });
  const state = ()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick = ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const get = (s,id)=>s.objects.find(item=>item.id===id);
  const records = [];
  reports.push({name,file,savedRoom:saved.room,savedTurns:saved.turns,records});
  const shot = label=>page.screenshot({path:join(output,name+'-'+label+'.png')});
  const press = locator=>touch?locator.tap():locator.click();

  async function until(predicate,label) {
    for(let frame=0;frame<180;frame++){
      const s=await state();
      if(predicate(s)) return s;
      await tick(70);
    }
    const s=await state();
    throw Error([label,s.room,s.mode,s.lastCommand,JSON.stringify(s.player)].join(' · '));
  }
  async function drain() {
    const text=[];
    for(let i=0;i<100;i++){
      const s=await until(s=>!s.processing,'等待行动');
      if(s.mode==='dialogue'){
        text.push(s.dialogue.text);
        await press(page.locator('#next'));
      }else if(s.narrative.busy) await tick(100);
      else return {s,text};
    }
    throw Error('对话仍未结束');
  }
  async function clickAt([x,y]){
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch) await page.touchscreen.tap(...point);
    else await page.mouse.click(...point);
  }
  async function wallPatch([x,y]){
    // Sample the painted wall, away from the player's head and all HUD labels.
    return page.locator('canvas').evaluate((canvas,[cx,cy])=>{
      const ctx=canvas.getContext('2d');
      const k=canvas.width/480;
      const data=ctx.getImageData(Math.round((cx-8)*k),Math.round((cy-10)*k),Math.round(16*k),Math.round(20*k)).data;
      const rgb=[];
      for(let i=0;i<data.length;i+=16) rgb.push(data[i],data[i+1],data[i+2]);
      return rgb;
    },[x,y]);
  }
  async function tap(id){
    const obj=get(await state(),id);
    assert.ok(obj,'缺少可见实物 '+id);
    const point=obj.pointerShape?pointerCenter(obj):[obj.x,obj.y-5];
    await clickAt(point);
  }
  async function act(expected,input,{room,points=0,flightShot,expectText,choice}={}){
    const before=await state();
    await input();
    const first=await until(s=>!s.processing && s.turns>before.turns,'执行 '+expected);
    assert.match(first.lastCommand,expected);
    if(flightShot){
      const animated=await until(snapshot=>snapshot.cageFlight?.mode,flightShot);
      await tick(150);
      const flight=(await state()).cageFlight;
      assert.equal(flight?.mode,flightShot==='recapture-flight'?'recaptured':'escaped',flightShot);
      assert.equal(flight.targetDoor,flightShot==='front-door-flight'?'front':null,flightShot);
      assert.ok(flight.progress>animated.cageFlight.progress,flightShot);
      records.push({flightShot,flight});
      await shot(flightShot);
    }
    if(choice){
      let s=first;
      while(s.mode==='dialogue'&&s.dialogue.page<s.dialogue.total){
        await press(page.locator('#next'));
        s=await state();
      }
      assert.equal(s.turns,before.turns+1);
      assert.equal(s.score,before.score);
      assert.ok(await page.locator(choice).isVisible(),choice);
      records.push({command:s.lastCommand,turn:s.turns,room:s.room,choice});
      return s;
    }
    const {s,text}=await drain();
    assert.equal(s.turns,before.turns+1,s.lastCommand);
    assert.equal(s.score,before.score+points,s.lastCommand);
    assert.equal(s.room,room??before.room);
    if(room) assert.equal(s.navigation.arrival?.fromRoom,before.room);
    if(expectText) assert.match(text.join(' '),expectText);
    records.push({command:s.lastCommand,room:s.room,turn:s.turns,score:s.score,cage:s.cottageCage,doors:s.cottageDoors,text});
    return s;
  }
  function check(s,{location,open,magpie,originalSpot}){
    assert.ok(s.cottageCage,'缺少鸟笼状态');
    const view=s.cottageCage;
    assert.equal(view.location,location);
    assert.equal(view.open,open);
    assert.equal(view.magpie,magpie);
    assert.equal(view.originalSpot,originalSpot);
    assert.equal(view.held,location==='inventory');
    assert.equal(s.inventory.includes('cage'),view.held);
    assert.equal(Boolean(get(s,cage)),location===s.room);
    assert.equal(Boolean(get(s,latch)),location===s.room);
    assert.equal(s.objects.filter(o=>o.itemId==='cage'&&o.id!==latch).length,location===s.room?1:0);
  }
  async function door(side,verb){
    const s=await state(),id=s.room+':'+side+'-door';
    const expected=new RegExp('^'+verb+' '+side+' door$');
    const first=await act(new RegExp('^(examine|'+verb+') '+side+' door$'),()=>tap(id));
    return first.lastCommand.startsWith('examine ')?act(expected,()=>tap(id)):first;
  }
  async function cross(side,room){
    const s=await state(),id=s.room+':'+side+'-threshold';
    return act(/^(enter (front|back) door|e|w)$/,()=>tap(id),{room});
  }
  async function groundRoute(room){
    const s=await state();
    const exit=s.exits.find(route=>route.target===room&&!route.locked);
    assert.ok(exit,'找不到通向 '+room+' 的路');
    await tick(550);
    return act(new RegExp('^'+exit.dir+'$'),()=>clickAt([exit.x,exit.y]),{room});
  }
  async function openBag(){
    if(!touch){ await page.keyboard.press('i');return; }
    const box=await page.locator('canvas').boundingBox();
    const input=await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1}
      ]});
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally { await input.detach(); }
    await page.locator('#menu-bag').tap();
  }
  async function hold(){
    if((await state()).heldItem==='cage') return;
    await openBag();
    await press(page.getByRole('button',{name:'鸟笼',exact:true}));
    assert.equal((await state()).heldItem,'cage');
  }
  async function drop(){
    await hold();await openBag();
    return act(/^drop (?:bird)?cage$/,()=>press(page.locator('#inventory-drop')));
  }
  async function take(id,points,useF=false){
    if(!(await state()).observed.includes(id)) await act(/^examine (?:bird)?cage$/,()=>tap(id));
    return act(/^take (?:bird)?cage$/,useF?()=>page.keyboard.press('f'):()=>tap(id),{points});
  }
  async function reload(label){
    const before=await state();
    await page.reload();await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&s.mode!=='title'&&!s.processing,'续玩');
    const {s}=await drain();
    assert.equal(s.turns,before.turns);assert.equal(s.score,before.score);
    for(const key of ['location','held','here','open','magpie','lemming','originalSpot']){
      assert.equal(s.cottageCage[key],before.cottageCage[key],key);
    }
    assert.deepEqual(s.cottageDoors,before.cottageDoors);
    assert.deepEqual(s.inventory,before.inventory);
    for(const id of [cage,latch]){
      const a=get(before,id),b=get(s,id);
      assert.deepEqual(b&&[b.x,b.y,b.pointerShape],a&&[a.x,a.y,a.pointerShape],id);
    }
    records.push({reload:label,turn:s.turns,score:s.score,cage:s.cottageCage});
    return s;
  }
  try {
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));await drain();
    await page.keyboard.press('Escape');
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===saved.room&&s.mode!=='paused'&&!s.processing,'导入旧档');
    let s=(await drain()).s;
    assert.equal(s.turns,saved.turns);assert.equal(s.score,saved.score);
    if(!touch){
      assert.equal(s.room,'bottom_of_stairs');
      for(const room of ['under_cliff','craters_edge','bluff']) await groundRoute(room);
      await door('front','open');s=await cross('front','cottage');
    }
    assert.equal(s.room,'cottage');
    const closedFull={open:false,magpie:true};
    const emptyOpen={open:true,magpie:false};
    check(s,{location:'cottage',originalSpot:true,...closedFull});
    const wallCenter=pointerCenter(get(s,cage));
    const occupiedWall=await wallPatch(wallCenter);
    await shot('wall-full');
    await reload('untouched-wall-cage');
    s=await take(cage,1,!touch);
    check(s,{location:'inventory',originalSpot:false,...closedFull});
    const bareWall=await wallPatch(wallCenter);
    assert.equal(bareWall.length,occupiedWall.length);
    const changed=bareWall.filter((v,i)=>Math.abs(v-occupiedWall[i])>18).length/bareWall.length;
    assert.ok(changed>0.08,'鸟笼拿起后，原位置的画面没有显著变化');
    records.push({wallCenter,changed});
    await shot('bare-wall');
    await reload('carrying-bird');
    await hold();
    await act(/^examine (?:bird)?cage$/,()=>press(page.locator('#held-item')),{choice:'#cage-magpie'});
    await act(/^examine magpie$/,()=>press(page.locator('#cage-magpie')),{expectText:/眼|回望/});
    await openBag();
    await act(/^look in (?:bird)?cage$/,()=>press(page.locator('#inventory-cage-look')),{expectText:/喜鹊/});
    s=await drop();
    check(s,{location:'cottage',originalSpot:false,...closedFull});
    const ground=get(s,cage);
    assert.ok(Math.hypot(ground.x-s.player.x,ground.y-s.player.y)<65);
    await shot('floor-full');await reload('floor-position');
    if(!touch){
      assert.equal(s.cottageDoors.frontOpen,true);
      assert.equal(s.cottageDoors.backOpen,false);
      await door('front','close');
      s=await act(/^open (?:bird)?cage$/,()=>tap(latch),{flightShot:'recapture-flight',expectText:/屋.*笼/s});
      check(s,{location:'cottage',originalSpot:false,...closedFull});
      assert.equal(s.cottageDoors.frontOpen||s.cottageDoors.backOpen,false);
      await reload('recaptured');
      await door('front','open');
      assert.equal((await state()).cottageDoors.backOpen,false);
      s=await act(/^open (?:bird)?cage$/,()=>tap(latch),{flightShot:'front-door-flight',expectText:/喜鹊.*门/s});
      check(s,{location:'cottage',originalSpot:false,...emptyOpen});
      await shot('floor-open-and-empty');await reload('escaped-through-front');
      s=await take(cage,0);
      check(s,{location:'inventory',originalSpot:false,...emptyOpen});
      await cross('front','bluff');
      s=await cross('front','cottage');
      check(s,{location:'inventory',originalSpot:false,...emptyOpen});
    }else{
      await take(cage,0);
      if(!(await state()).cottageDoors.backOpen) await door('back','open');
      s=await cross('back','herb_garden');
      check(s,{location:'inventory',originalSpot:false,...closedFull});
      await hold();
      await openBag();
      s=await act(/^open (?:bird)?cage$/,()=>press(page.locator('#inventory-cage-door')),{flightShot:'garden-flight',expectText:/喜鹊.*(消失|不见|视线)/s});
      check(s,{location:'inventory',originalSpot:false,...emptyOpen});
      await reload('released-outdoors');
      await hold();await openBag();
      await act(/^look in (?:bird)?cage$/,()=>press(page.locator('#inventory-cage-look')),{expectText:/空|什么也没有|没什么特别/});
      s=await drop();
      check(s,{location:'herb_garden',originalSpot:false,...emptyOpen});
      await shot('garden-empty');await reload('empty-on-garden-ground');
      s=await act(/^close (?:bird)?cage$/,()=>tap(latch));
      check(s,{location:'herb_garden',originalSpot:false,open:false,magpie:false});
      await cross('back','cottage');
      s=await cross('back','herb_garden');
      check(s,{location:'herb_garden',originalSpot:false,open:false,magpie:false});
      await take(cage,0);
    }
    assert.equal((await state()).score,saved.score+1);
  }catch(err){
    await shot('failure').catch(()=>{});
    records.push({failure:err.message,state:await state().catch(()=>null)});
    throw err;
  }finally{await page.close();}
}

try{
  const failures=[];
  for(const branch of branches) {
    try{ await play(branch); }catch(err){ failures.push(branch.name+' · '+err.stack); }
  }
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('首次与旧档小屋、室内外放飞、实体拾放、得分与续玩均通过');
}catch(err){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:err.message,reports,errors},null,2));
  throw err;
}finally{await browser.close();}
