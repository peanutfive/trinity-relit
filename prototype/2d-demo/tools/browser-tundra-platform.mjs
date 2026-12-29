// Start from an actual exploration export. --record-legacy makes an old ground
// save by playing the pre-platform build normally, for the compatibility case.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VISUAL_SAVE_KEY } from '../save.js';
import { pointerCenter, setIslandDial } from './browser-islet-route.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence = fileURLToPath(new URL('../../../artifacts/agent-team/evidence/', import.meta.url));
const source = process.env.PLAYED_STRAIGHT_SAVE || join(evidence,'t60-vertex-regression','hd2d-export.json');
const legacy = process.env.LEGACY_TUNDRA_SAVE || join(evidence,'t72-tundra-platform-legacy','tundra-ground-played.json');
const oldCaged = process.env.LEGACY_CAGED_SAVE || join(evidence,'t73-cage-legacy','old-caged-played.json');
const output = process.env.QA_OUTPUT || join(tmpdir(),'trinity-tundra-platform');
const url = process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const saveLight=process.argv.includes('--save-light');
const afterUnderground=saveLight||process.argv.includes('--after-underground');
const recordLegacy = process.argv.includes('--record-legacy');
const toTower=process.argv.includes('--to-tower');
const toRiver=process.argv.includes('--to-river');
const fromCliff=process.argv.includes('--from-cliff');
const lemmingRoutes = process.argv.includes('--lemming');
// The historical 2D passage entered the playground directly at symbol one.
const cagedJapan=process.argv.includes('--caged-japan-legacy');
const cagedJapanAir=process.argv.includes('--caged-japan-air');
const cagedJapanBird=process.argv.includes('--caged-japan-bird');
const hillsideCage=process.argv.includes('--hillside-cage');
const gardenRelease = process.argv.includes('--garden-lemming');
const surveyFields = process.argv.includes('--survey-fields');
const mushroom = 'herb_garden:mushroom';
const passageDoor = 'platform:passage:s';
const fissureId = 'cliff_edge:fissure';
const mouseId = 'tundra:item:lemming';
const cageId = 'cottage:cage';
const latchId = 'cottage:cage-door';
const reports = [], errors = [];
await mkdir(output, {recursive:true});
const browser = await chromium.launch({headless:true});

async function replay({name, file, touch, symbol, movingPhase, lemming, release}) {
  const original = JSON.parse(await readFile(file,'utf8')).engine.state;
  const page = await browser.newPage(touch ? {viewport:{width:390,height:844},hasTouch:true,isMobile:true} : {viewport:{width:1440,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
  const records = [];
  reports.push({name,file,originalRoom:original.room,originalTurns:original.turns,records});
  const state = ()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick = ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const object = (s,id)=>s.objects.find(item=>item.id===id);
  const press = locator=>touch?locator.tap():locator.click();
  const shot = label=>page.screenshot({path:join(output,name+'-'+label+'.png')});
  const saveState = ()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).engine.state,VISUAL_SAVE_KEY);

  async function until(predicate,label) {
    for(let frame=0;frame<180;frame++){
      const s=await state();
      if(predicate(s))return s;
      await tick(70);
    }
    const s=await state();
    throw Error(label+' · '+s.room+' '+s.mode+' '+s.lastCommand+' '+JSON.stringify(s.player));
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

  async function click([x,y]) {
    const box=await page.locator('canvas').boundingBox();
    const point=[box.x+x*box.width/480,box.y+y*box.height/288];
    if(touch)await page.touchscreen.tap(...point);else await page.mouse.click(...point);
  }

  async function tap(id) {
    const prop=object(await state(),id);
    assert.ok(prop,'缺少可见实物 '+id);
    await click(prop.pointerShape?pointerCenter(prop):[prop.x,prop.y-5]);
  }

  async function act(expected,input,{to,turns=1,score=0,mayInspect=false,matched=true,choice}={}) {
    const before=await state();
    await input();
    await until(s=>!s.processing&&(s.room!==before.room||s.turns>before.turns||s.mode==='dialogue'),'执行 '+expected);
    let s,text=[];
    if(choice){
      for(let i=0;i<20&&!await page.locator(choice).isVisible();i++){
        const current=await state();assert.equal(current.mode,'dialogue',choice);
        text.push(current.dialogue.text);await press(page.locator('#next'));
      }
      assert.ok(await page.locator(choice).isVisible(),choice);s=await state();text.push(s.dialogue.text);
    }else ({s,text}=await drain());
    assert.match(s.lastCommand,expected instanceof RegExp?expected:new RegExp('^'+expected+'$'));
    const inspecting=mayInspect && /^(look|examine )/.test(s.lastCommand);
    assert.equal(s.room,inspecting?before.room:to??before.room,s.lastCommand);
    if(turns!==null)assert.equal(s.turns,before.turns+turns,s.lastCommand);
    assert.equal(s.score,before.score+score,s.lastCommand);
    if(to&&!inspecting) {
      assert.equal(s.navigation.arrival?.fromRoom,before.room,s.lastCommand);
      if(matched!==null)assert.equal(s.navigation.arrival?.matched,matched,s.lastCommand);
    }
    const lemmingLocation=lemming?(await saveState()).itemLoc.lemming:undefined;
    if(cagedJapan)await secureLemming(s,true);
    records.push({from:before.room,to:s.room,command:s.lastCommand,delta:s.turns-before.turns,score:s.score,player:s.player,arrival:s.navigation.arrival,door:s.tundraDoor,lemmingLocation,cage:s.cottageCage,text});
    return {s,text};
  }

  async function walkTo(point) {
    const before=await state();
    await click(point);
    const s=await until(s=>!s.navigation.path.length&&!s.processing,'走到 '+point.join(','));
    assert.equal(s.room,before.room);
    assert.ok(Math.hypot(s.player.x-point[0],s.player.y-point[1])<10,JSON.stringify(s.player));
  }

  async function route(dir,to,{points=[],keys,turns=1}={}) {
    const before=await state();
    const exit=before.exits.find(candidate=>candidate.dir===dir&&candidate.target===to&&!candidate.locked);
    assert.ok(exit,before.room+' '+dir+' → '+to);
    await tick(550);
    if(!keys)return act(dir,()=>click([exit.x,exit.y]),{to,turns});
    for(const point of points)await walkTo(point);
    return act(dir,async()=>{
      for(const key of keys)await page.keyboard.down(key);
      try{await until(s=>s.room!==before.room||s.processing,'走过 '+dir+' 门槛');}
      finally{for(const key of keys)await page.keyboard.up(key);}
    },{to,turns});
  }

  async function face(key) {
    await page.keyboard.down(key);
    await tick(18);
    await page.keyboard.up(key);
  }

  async function ladder(dir, to) {
    const id=(await state()).room+':passage:'+dir;
    if(touch)return act(dir,()=>tap(id),{to});
    await walkTo(dir==='d'?[203,186]:[345,176]);
    await face(dir==='d'?'a':'w');
    return act(dir,()=>page.keyboard.press('f'),{to});
  }

  async function through(id, expected, to, turns=1) {
    const r=await act(new RegExp('^(look|examine .+|'+expected+')$'),()=>tap(id),{to,mayInspect:true,turns:null});
    if(r.s.lastCommand!==expected) {
      return act(expected,()=>tap(id),{to,turns});
    }
    assert.equal(r.s.room,to);
    return r;
  }

  async function crossHouse(side,to) {
    const room=(await state()).room;
    const id=room+':'+side+'-door';
    if(!(await state()).cottageDoors[side+'Open']){
      const {s}=await act(new RegExp('^(examine|open) '+side+' door$'),()=>tap(id));
      if(s.lastCommand.startsWith('examine'))await act('open '+side+' door',()=>tap(id));
    }
    return act(/^(enter (front|back) door|e|w)$/,()=>tap(room+':'+side+'-threshold'),{to});
  }

  async function reload(label) {
    const before=await state();
    const saved=lemming?await saveState():null;
    await page.reload();
    await press(page.locator('#continue-save'));
    await until(s=>s.room===before.room&&!s.processing&&s.mode!=='title','续玩 '+label);
    const {s}=await drain();
    assert.equal(s.turns,before.turns);
    assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);
    assert.deepEqual(s.tundraDoor,before.tundraDoor);
    assert.deepEqual(s.cottageCage,before.cottageCage);
    const lemmingLocation=lemming?(await saveState()).itemLoc.lemming:undefined;
    if(saved)assert.equal(lemmingLocation,saved.itemLoc.lemming);
    records.push({reload:label,room:s.room,door:s.tundraDoor,player:s.player,turn:s.turns,lemmingLocation,cage:s.cottageCage});
    return s;
  }

  function verifyCage(s) {
    assert.equal(s.inventory.filter(id=>id==='cage').length,1);
    assert.equal(s.cottageCage.held,true);
    assert.equal(s.cottageCage.magpie,false);
    assert.equal(s.cottageCage.open,true);
    assert.ok(!s.objects.some(item=>item.itemId==='cage'));
  }

  async function menu() {
    if(!touch){await page.keyboard.press('Escape');return;}
    const box=await page.locator('canvas').boundingBox();
    const input=await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:box.x+24,y:box.y+box.height-20,id:0},{x:box.x+64,y:box.y+box.height-20,id:1},
      ]});
      await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } finally {await input.detach();}
  }

  async function openBag() {
    if(!touch){await page.keyboard.press('i');return;}
    await menu();await press(page.locator('#tab-controls'));await press(page.locator('#menu-bag'));
  }

  async function bagControl(id) {
    if((await state()).heldItem!=='cage'){
      await openBag();
      await press(page.getByRole('button',{name:'鸟笼',exact:true}));
    }
    await openBag();
    await press(page.locator(id));
  }

  async function secureLemming(s, held) {
    assert.equal(s.cottageCage.lemming,true);
    assert.equal(s.cottageCage.open,false);
    assert.equal(s.cottageCage.held,held);
    assert.ok(!object(s,mouseId));
    assert.ok(!s.inventory.includes('lemming'));
    assert.equal((await saveState()).itemLoc.lemming,'cage');
  }

  async function returnWithLemming(s) {
    await secureLemming(s,true);
    await route('sw','tundra_4');
    if(fromCliff && lemming==='rim'){
      if(touch)await act('sw',()=>click([5,270]),{to:'under_platform'});
      else await route('sw','under_platform',{points:[[111,206],[40,250]],keys:['s']});
    }else await route('sw','under_platform');
    await ladder('u','platform');
    const {s:inGarden}=await act('enter white door',()=>tap(passageDoor),{to:'herb_garden',matched:false});
    assert.equal(inGarden.tundraDoor.gone,true);
    await secureLemming(inGarden,true);
    await shot('garden-return');
    await secureLemming(await reload('garden-secured'),true);
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,name+'-secure-herb-garden.json'),raw);
    if(!touch&&lemming==='held')await writeFile(join(output,'secure-herb-garden.json'),raw);
  }

  async function catchAtRim(){
    verifyCage(await state());
    const before=await saveState();
    assert.equal(before.itemLoc.lemming,'cliff_edge');
    assert.ok(!before.flags.includes('tundra_lemming_identified'));
    if(!touch){
      await act('examine lemmings',()=>page.keyboard.press('f'),{choice:'#herd-grab'});
      await shot('colony');
      await act('take lemmings',()=>press(page.locator('#herd-grab')));
      assert.equal((await saveState()).itemLoc.lemming,'cliff_edge');
      assert.ok(!object(await state(),mouseId)||object(await state(),mouseId).visual===false);
    }
    await act('examine fissure',()=>click([320,129]),{choice:'#cliff-reach'});
    await shot('discovered');
    if(!touch)await drain();
    await act('take lemming',touch?()=>click([231,80]):()=>page.keyboard.press('f'),{choice:'#cliff-insert'});
    await shot('grip');
    if(!touch)await drain();
    const held=touch?await state():await reload('grip');
    assert.equal(held.heldItem,'lemming');
    assert.equal((await saveState()).itemLoc.lemming,'inventory');
    const {s:pending}=await act('put lemming in cage',touch?()=>click([239,94]):()=>page.keyboard.press('f'),
      {score:1,choice:'#cliff-latch'});
    assert.equal(pending.turns,held.turns+1);
    assert.equal(pending.cottageCage.open,true);
    await shot('loose');
    if(!touch){await drain();await reload('unlatched');}
    const closed=await act('close cage',touch?()=>click([213,95]):()=>page.keyboard.press('f'));
    await secureLemming(closed.s,true);
    await openBag();
    assert.match(await page.locator('#choices').innerText(),/旅鼠在笼中.*已上闩/);
    await shot('status');
    await press(page.locator('#next'));
    await returnWithLemming(await reload('sealed'));
    assert.equal((await saveState()).itemLoc.skink,before.itemLoc.skink);
  }

  async function checkLemming() {
    let s=await state();
    assert.equal(s.room,'cliff_edge');
    assert.equal((await saveState()).itemLoc.lemming,'cliff_edge');
    assert.ok(!object(s,mouseId)||object(s,mouseId).visual===false);
    await shot('hidden-in-fissure');
    if(lemming==='ground'){
      await walkTo([286,191]);
      ({s}=await act('drop cage',()=>bagControl('#inventory-drop')));
      assert.equal(s.cottageCage.here,true);
      assert.equal(s.cottageCage.open,true);
      assert.ok(object(s,cageId));
    }
    const fissure=object(s,fissureId);
    assert.ok(fissure);
    const fromKeyboard=async()=>{
      await walkTo([fissure.x,fissure.y+12]);
      await face('w');
      await page.keyboard.press('f');
    };
    ({s}=await act('examine fissure',touch?()=>tap(fissureId):fromKeyboard));
    assert.ok(object(s,mouseId) && object(s,mouseId).visual!==false);
    await shot('fissure-identified');
    await reload('identified');
    ({s}=await act('take lemming',touch?()=>tap(mouseId):()=>page.keyboard.press('f')));
    assert.equal(s.inventory.filter(id=>id==='lemming').length,1);
    assert.ok(!object(s,mouseId));
    await shot('held-one-turn');
    await reload('held-one-turn');

    if(lemming==='lose-held'){
      await route('sw','tundra_4');
      await route('ne','cliff_edge');
    }else{
      if(lemming==='ground'){
        const before=await state();
        await openBag();
        await press(page.getByRole('button',{name:'旅鼠',exact:true}));
        assert.equal((await state()).turns,before.turns);
      }
      ({s}=await act('put lemming in cage',lemming==='ground'?()=>tap(cageId):()=>bagControl('#inventory-cage-insert'),{score:1}));
      assert.equal((await saveState()).itemLoc.lemming,'cage');
      assert.equal(s.cottageCage.open,true);
      await shot('unsecured-in-open-cage');
      await reload('open-cage-one-turn');
      if(lemming==='lose-open'){
        await act('look in cage',()=>bagControl('#inventory-cage-look'));
      }else{
        ({s}=await act('close cage',lemming==='ground'?()=>tap(latchId):()=>bagControl('#inventory-cage-door')));
        await secureLemming(s,lemming!=='ground');
        await shot('secured-in-cage');
        await reload('secure');
        if(lemming==='ground'){
          if(!(await state()).observed.includes(cageId))await act('examine cage',()=>tap(cageId));
          ({s}=await act('take cage',()=>tap(cageId)));
        }
        await returnWithLemming(s);
        return;
      }
    }
    s=await state();
    assert.equal(s.cottageCage.lemming,false);
    assert.equal((await saveState()).itemLoc.lemming,'destroyed');
    assert.ok(!object(s,mouseId));
    await shot('escaped');
    await reload('does-not-respawn');
    const empty=await act('examine fissure',()=>tap(fissureId));
    assert.match(empty.text.join(' '),/空|没什么特别|什么也没有|没有.*旅鼠/);
    assert.ok(!object(empty.s,mouseId));
    assert.equal((await saveState()).itemLoc.lemming,'destroyed');
  }

  const keep=async label=>{
    const s=await state();
    await secureLemming(s,true);
    assert.equal((await saveState()).itemLoc.skink,'pocket');
    await shot(label);
    await writeFile(join(output,name+'-'+label+'.json'),await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
  };

  async function fromIslandToTower(){
    const start=await state();
    assert.ok(start.isletDoor.aligned && !start.flags.includes('islet_done'));
    await act('examine door',()=>tap('islet:gate'));
    const before=await saveState();
    const stepIn=async()=>{
      const {s}=await act('enter door',()=>tap('islet:gate'),{to:'shack',matched:null});
      assert.ok(s.shackDoor.open);
      assert.equal(s.desertClock.seconds,4*3600+58*60+45);
      assert.equal((await saveState()).counters.desert_clock_arrival_turn,s.turns);
      await secureLemming(s,true);
      return s;
    };
    await stepIn();
    await act('e',()=>tap('shack:white-door'),{turns:0});
    assert.equal((await state()).shackDoor.open,false);
    await shot('slammed');
    await reload('after-slam');
    await menu();await press(page.getByRole('tab',{name:'探索进度'}));
    page.once('dialog',dialog=>dialog.accept());
    await press(page.locator('#return-to-portal'));
    await until(s=>s.room==='islet'&&!s.processing,'回到小岛门前');
    await drain();
    const restored=await saveState();
    assert.deepEqual(restored.itemLoc,before.itemLoc);
    assert.equal(restored.turns,before.turns);
    assert.equal(restored.score,before.score);
    assert.equal(restored.counters.vertex_shadow_tick,before.counters.vertex_shadow_tick);
    assert.equal(restored.counters.desert_clock_arrival_turn,undefined);
    assert.ok(!restored.flags.includes('shack_door_shut'));
    await shot('retry');
    const entry=await stepIn();
    await keep('shack');
    for(let beat=1;beat<=5;beat++){
      const wait=async()=>{
        if(!touch)return page.keyboard.press('r');
        await menu();await press(page.locator('#tab-controls'));await press(page.locator('#menu-wait'));
      };
      const {s}=await act('wait',wait);
      assert.equal(s.towerWatch.beat,beat);
    }
    await act('w',()=>tap('shack:passage:w'),{to:'tower_platform'});
    await keep('platform');
    await act('d',()=>tap('tower_platform:passage:d'),{to:'tower_landing'});
    await act('d',()=>tap('tower_landing:passage:d'),{to:'base_of_tower'});
    await keep('tower-foot');
    if(saveLight)return;
    // Long desert crossings now approach a sign before committing the
    // time. Take that step on the road, then confirm the same direction.
    const base=await state();
    const road=base.exits.find(o=>o.dir==='se'&&o.target==='shallow_crater');
    assert.ok(road);
    await click([road.x,road.y]);
    const sign=await until(s=>s.room==='base_of_tower'&&!s.navigation.path.length&&
      s.routeMarker?.exit?.dir==='se','塔脚东南路口');
    assert.equal(sign.turns,base.turns);
    assert.equal(sign.desertClock.seconds,base.desertClock.seconds);
    await route('se','shallow_crater',{turns:20});
    const crater=await reload('shallow-crater');
    assert.equal(crater.turns,entry.turns+28);
    assert.equal(crater.desertClock.seconds,entry.desertClock.seconds+28*15);
    await keep('crater');
  }

  async function fromGardenToRiver(){
    const equip=async label=>{
      await openBag();await press(page.getByRole('button',{name:label,exact:true}));
    };
    await crossHouse('back','cottage');
    await keep('cottage');
    await crossHouse('front','bluff');
    for(const [dir,to] of [['se','craters_edge'],['w','under_cliff'],['sw','bottom_of_stairs'],['w','south_bog'],['w','waterfall']])
      await route(dir,to);
    await through('waterfall:steps','n','cemetery');
    await keep('cemetery');
    await act('look in crypt',()=>tap('cemetery:stone-crypt'));
    const detail=id=>page.locator('#crypt-inspection [data-detail="'+id+'"]');
    assert.ok(await detail('mouth').isVisible()&&!await detail('coin').isVisible());
    await shot('unbound');
    await act('look in mouth',()=>press(detail('mouth')));
    assert.ok(await detail('coin').isVisible());
    await shot('glimpse');
    await act('take silver coin',()=>press(detail('coin')),{score:1});
    assert.ok(!await detail('coin').isVisible());
    await press(page.locator('#crypt-inspection .crypt-leave'));
    if(!saveLight){
      await equip('裹尸布');
      await openBag();
      await act('wear shroud',()=>press(page.locator('#inventory-wear-shroud')));
    }
    if(await page.locator('#clear-hand').isVisible())await press(page.locator('#clear-hand'));
    await keep('ready');
    await reload('coin-and-shroud');
    await through('cemetery:steps','s','waterfall');
    await route('e','south_bog');await route('e','bottom_of_stairs');
    await through('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(xy,cmd)=>act(cmd,()=>click(xy))},7);
    await through('vertex:stairs','d','bottom_of_stairs');
    await route('se','the_river');
    await keep('river');
    if(!touch){
      await page.keyboard.press('h');
      assert.match(await page.locator('.quest-note').innerText(),/等候/);
      await shot('river-help');
      await page.keyboard.press('h');
    }
    assert.equal((await saveState()).itemLoc.shroud,'worn');
    assert.equal((await saveState()).itemLoc.silver_coin,'inventory');
    assert.equal((await state()).ferry.phase,0);
    await act('examine dory',()=>tap('the_river:ferry'));
    await act('wait',touch?()=>tap('the_river:ferry'):()=>page.keyboard.press('r'));
    assert.ok((await state()).ferry.docked);
    await act('enter dory',()=>tap('the_river:ferry'));
    assert.ok((await state()).ferry.onboard);
    await keep('aboard');
    await equip('银币');
    await act('give silver coin to oarsman',touch?()=>tap('the_river:oarsman'):()=>page.keyboard.press('f'),{to:'sand_bar',matched:null});
    assert.ok(!(await state()).inventory.includes('silver_coin'));
    await keep('sand-bar');
    await route('s','islet');
    assert.ok((await state()).isletDoor.aligned);
    await keep('islet');
  }

  async function followHillside(){
    const fromGarden=await state();await secureLemming(fromGarden,true);
    await crossHouse('back','cottage');await crossHouse('front','bluff');
    const road=[['se','craters_edge'],['w','under_cliff'],['sw','bottom_of_stairs'],['e','the_bend'],['e','moor']];
    let branch;
    async function inspect(){
      const begin=await state();await secureLemming(begin,true);
      const look=await act('look in cage',()=>bagControl('#inventory-cage-look'),{choice:'#cage-observe-lemming'});
      assert.match(look.text.join(' '),/旅鼠|lemming/i);
      const animal=await act('examine lemming',()=>press(page.locator('#cage-observe-lemming')),{choice:'#cage-reach-lemming'});
      assert.match(animal.text.join(' '),/小圆眼|beady eyes/i);
      if(begin.room==='moor')await shot('caged-at-moor');
      const reach=await act('take lemming',()=>press(page.locator('#cage-reach-lemming')));
      assert.match(reach.text.join(' '),/笼门关着|closed/i);await secureLemming(reach.s,true);
      if(reach.s.room===(touch?'the_bend':'under_cliff')){
        branch=join(output,name+'-closed-en-route.json');
        await writeFile(branch,await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
      }
    }
    await inspect();
    for(const [dir,to] of road){await route(dir,to);await inspect();}
    await secureLemming(await reload('arrived-at-moor'),true);
    await writeFile(join(output,name+'-moor-with-secure-cage.json'),await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
    await menu();await press(page.locator('#tab-progress'));await page.locator('#save-file').setInputFiles(branch);
    const original=JSON.parse(await readFile(branch)).engine.state;
    await until(s=>s.mode!=='paused'&&s.room===original.room&&s.turns===original.turns,'恢复放生分支');await drain();
    const opened=await act('open cage',()=>bagControl('#inventory-cage-door'));
    assert.match(opened.text.join(' '),/一溜烟跑没了影|scurries out of sight/i);
    assert.ok(opened.s.cottageCage.open&&!opened.s.cottageCage.lemming);
    assert.equal((await saveState()).itemLoc.lemming,'destroyed');await shot('released');
    await reload('open-and-empty');
    await route(touch?'e':'sw',touch?'moor':'bottom_of_stairs');
    await route(touch?'w':'ne',original.room);
    const peek=await act('look in cage',()=>bagControl('#inventory-cage-look'));
    assert.match(peek.text.join(' '),/空|没什么特别|nothing|empty/i);
    assert.ok(!peek.s.cottageCage.lemming);assert.equal(peek.s.score,fromGarden.score);
    assert.ok(!await page.locator('#cage-observe-lemming').isVisible());
  }

  async function enterJapanByAir(){
    const approach=await state();assert.equal(approach.room,'bottom_of_stairs');await secureLemming(approach,true);
    await through('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(xy,cmd)=>act(cmd,()=>click(xy))},6);
    assert.equal((await state()).dialShadow.symbol,6);
    await through('vertex:stairs','d','bottom_of_stairs');await route('e','the_bend');await route('e','moor');
    const gate='moor:mushroom-gate',before=await state();await secureLemming(before,true);
    if(!before.observed.includes(gate))await act('look',()=>tap(gate));
    const air='japan_thin_air';
    const flight=await act('in',()=>tap(gate),{to:air,matched:null});
    await secureLemming(flight.s,true);await shot('thin-air');
    const checkpoint=join(output,name+'-in-thin-air.json');
    await writeFile(checkpoint,await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
    await reload('mid-fall');await tick(6500);
    const waiting=await state();assert.equal(waiting.turns,flight.s.turns);assert.equal(waiting.room,air);
    assert.ok(!waiting.dead);
    await openBag();await press(page.getByRole('button',{name:'雨伞',exact:true}));
    assert.equal((await state()).turns,waiting.turns);
    const landed=await act('open umbrella',touch?()=>press(page.locator('#held-item')):()=>page.keyboard.press('f'),{to:'playground',matched:null});
    await shot('landing');await tick(3500);await shot('sandpile');
    const dropped=await saveState();assert.equal(dropped.itemLoc.cage,'japan_sandpile');
    assert.equal(dropped.itemLoc.lemming,'cage');assert.equal(dropped.itemLoc.umbrella,'japan_sandpile');
    await secureLemming(landed.s,false);assert.ok(!(landed.s.inventory.includes('umbrella')));
    await reload('landed');
    const items=touch?['cage','umbrella']:['umbrella','cage'];
    for(const id of items){
      const prop=id==='cage'?cageId:'japan:item:umbrella';
      if(!(await state()).observed.includes(prop))await act('examine '+id,()=>tap(prop));
      const pickup=await act('take '+id,()=>tap(prop));
      assert.ok(pickup.s.inventory.includes(id));assert.ok(!object(pickup.s,prop));
      const pile=(await saveState()).itemLoc;
      assert.equal(pile.lemming,'cage');assert.equal(pile.paper_bird,'japan_sandpile');
      if(id===items[0])assert.equal(pile[items[1]],'japan_sandpile');
    }
    const safe=await reload('recovered-cage-and-umbrella');
    await secureLemming(safe,true);assert.ok(safe.inventory.includes('umbrella'));
    await writeFile(join(output,name+'-playground-secure.json'),await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
    await shot('recovered');
    if(!touch){
      await menu();await press(page.locator('#tab-progress'));await page.locator('#save-file').setInputFiles(checkpoint);
      await until(s=>s.room===air&&s.mode!=='paused','恢复高空待命');await drain();
      await page.keyboard.press('r');await until(s=>!s.processing&&(s.dead||s.mode==='ending'),'等候后的高空结局');
      await drain();const end=await state();assert.ok(end.dead);assert.equal(end.score,safe.score);
      records.push({command:'wait',from:air,ending:end.ending,dead:end.dead,turns:end.turns});
      await shot('wait-ending');
    }
  }

  async function returnOnPaperBird(){
    const start=await state();assert.equal(start.room,'playground');await secureLemming(start,true);
    assert.ok(start.inventory.includes('umbrella')&&start.flags.includes('bird_unfolded'));
    async function equip(label){
      const before=await state();await openBag();await press(page.getByRole('button',{name:label,exact:true}));
      assert.equal((await state()).turns,before.turns);
    }
    const origin=(await saveState()).itemLoc.paper_bird;
    if(origin==='japan_sandpile'){
      const paper='japan:item:paper_bird';
      if(!(await state()).observed.includes(paper))await act('examine paper bird',()=>tap(paper));
      await act('take paper bird',()=>tap(paper));
    }else assert.equal(origin,'pocket');
    if(process.argv.includes('--recover-splinter')){
      const wood='japan:item:splinter';
      assert.ok(object(await state(),wood),'沙堆应保留玩家从南沼泽带来的木片');
      await act('examine splinter',()=>tap(wood));
      await act('take splinter',()=>tap(wood));
      assert.ok((await state()).inventory.includes('splinter'));
    }
    let waits=0;
    while(!object(await state(),'playground:girl')&&waits<8){
      const before=await state();const result=await act('wait',()=>tap('playground:children'),{turns:null});
      assert.ok(result.s.turns>before.turns&&result.s.turns<=before.turns+3);waits++;
    }
    assert.ok(object(await state(),'playground:girl'));
    await equip('雨伞');await act('give umbrella to girl',()=>tap('playground:girl'));
    await act('e',()=>tap('playground:shelter-entry'),{to:'shelter'});
    if(!touch){await walkTo([290,203]);await face('d');}
    const spade=touch?()=>tap('japan:item:spade'):()=>page.keyboard.press('f');
    await act('examine spade',spade);await act('take spade',spade,{score:1});
    assert.ok((await state()).inventory.includes('spade'));await secureLemming(await state(),true);
    await equip('纸鸟');
    if(origin==='pocket'){
      await openBag();await act('take paper from pocket',()=>press(page.locator('#inventory-paper-take')));
    }
    await act('give paper to girl',()=>tap('shelter:girl'),{score:3});
    assert.ok(!(await state()).flags.includes('bird_unfolded'));
    const west=(await state()).exits.find(exit=>exit.target==='playground'&&!exit.locked);
    await act(/^(out|w)$/,()=>click([west.x,west.y]),{to:'playground'});
    const giant='playground:giant-bird',flight='japan_bird_air',door=flight+':door';
    assert.ok(object(await state(),giant));assert.ok(!(await state()).inventory.includes('paper_bird'));
    const beforeGrowth=(await state()).turns;
    await tick(1600);assert.equal((await state()).turns,beforeGrowth);
    await shot('giant-on-sand');await act('ride bird',()=>tap(giant),{to:flight,matched:null});
    await secureLemming(await state(),true);
    const airborne=join(output,name+'-riding-at-white-door.json');
    await writeFile(airborne,await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
    await reload('riding-at-white-door');await tick(3500);
    assert.ok(object(await state(),door));await shot('riding-at-white-door');
    await act('enter white door',touch?()=>tap(door):()=>page.keyboard.press('f'),{to:'moor',matched:null});
    const moor=await reload('returned-with-cage-and-spade');await secureLemming(moor,true);
    assert.ok(moor.inventory.includes('spade')&&!moor.inventory.includes('paper_bird'));
    assert.ok(!moor.exits.some(exit=>!exit.locked&&[flight,'playground','japan_thin_air'].includes(exit.target)));
    assert.equal(moor.score,start.score+4);await shot('return-to-moor');
    await writeFile(join(output,name+'-moor-with-cage-and-spade.json'),await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY));
    if(!touch){
      async function loadFlight(){
        await menu();await press(page.locator('#tab-progress'));await page.locator('#save-file').setInputFiles(airborne);
        await until(s=>s.mode!=='paused'&&s.room===flight,'恢复高空白门');await drain();
      }
      await loadFlight();
      await act('wait',()=>page.keyboard.press('r'));assert.ok(object(await state(),door));
      await act('enter white door',()=>page.keyboard.press('f'),{to:'moor',matched:null});
      assert.equal((await state()).score,moor.score);
      await loadFlight();await act('wait',()=>page.keyboard.press('r'));
      await page.keyboard.press('r');await until(s=>!s.processing&&(s.dead||s.mode==='ending'),'错过空中白门');
      await drain();const end=await state();assert.ok(end.dead);assert.equal(end.score,moor.score);
      records.push({command:'wait',from:flight,ending:end.ending,dead:end.dead,turns:end.turns});await shot('missed-window');
    }
  }

  async function goToJapan(){
    const garden=await state();await secureLemming(garden,true);
    assert.ok(garden.inventory.includes('paper_bird')&&garden.inventory.includes('umbrella'));
    assert.ok(garden.tundraDoor.gone);assert.ok(garden.flags.includes('bird_unfolded'));
    await crossHouse('back','cottage');await crossHouse('front','bluff');
    await route('se','craters_edge');await route('w','under_cliff');await route('sw','bottom_of_stairs');
    const approach=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,name+'-caged-before-vertex.json'),approach);
    await through('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(xy,cmd)=>act(cmd,()=>click(xy))},1);
    assert.equal((await state()).dialShadow.symbol,1);
    await through('vertex:stairs','d','bottom_of_stairs');
    await route('e','the_bend');await route('e','moor');
    await act('look',()=>tap('moor:mushroom-gate'));
    await act('in',()=>tap('moor:mushroom-gate'),{to:'playground',matched:null});
    await act('wait',()=>tap('playground:children'));
    async function equip(label){
      const old=await state();await openBag();await press(page.getByRole('button',{name:label,exact:true}));
      assert.equal((await state()).turns,old.turns);
    }
    await equip('雨伞');await act('give umbrella to girl',()=>tap('playground:girl'));
    await act('e',()=>tap('playground:shelter-entry'),{to:'shelter'});
    if(!touch){await walkTo([290,203]);await face('d');}
    const getSpade=touch?()=>tap('japan:item:spade'):()=>page.keyboard.press('f');
    await act('examine spade',getSpade);await act('take spade',getSpade,{score:1});
    await shot('shelter-with-spade');await reload('japan-spade');
    await equip('纸鸟');await act('give paper to girl',()=>tap('shelter:girl'),{score:3});
    const shelterExit=(await state()).exits.find(exit=>exit.target==='playground'&&!exit.locked);
    await act(/^(out|w)$/,()=>click([shelterExit.x,shelterExit.y]),{to:'playground'});
    if((await state()).heldItem!=='paper_bird')await equip('纸鸟');
    await act('ride bird',()=>press(page.locator('#held-item')),{to:'moor',matched:null,turns:null});
    const moor=await reload('moor-with-cage-and-spade');
    assert.ok(moor.inventory.includes('spade')&&moor.inventory.includes('paper_bird'));
    assert.equal(moor.flags.includes('bird_unfolded'),false);
    assert.equal(moor.score,garden.score+4);await secureLemming(moor,true);
    const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
    await writeFile(join(output,name+'-moor-with-cage-and-spade.json'),raw);
    await shot('moor-with-cage-and-spade');
  }

  async function releaseAtDoor({inside=false,closed=false,ground=false,reduced=false}){
    await secureLemming(await state(),true);
    if(inside)await crossHouse('back','cottage');
    const room=inside?'cottage':'herb_garden',side=inside?'front':'back';
    const gate=room+':'+side+'-door',openKey=side+'Open';
    if(closed){
      let s=await state();
      if(!s.observed.includes(gate)){
        const seen=await act(new RegExp('^(examine|close) '+side+' door$'),()=>tap(gate));s=seen.s;
      }
      if(s.cottageDoors[openKey])await act('close '+side+' door',()=>tap(gate));
    }
    if(inside&&!closed)await act('close back door',()=>tap('cottage:back-door'));
    await walkTo(inside?[303,191]:[230,205]);
    if(ground)await act('drop cage',()=>bagControl('#inventory-drop'));
    if(reduced){
      await menu();await press(page.locator('#tab-video'));
      assert.equal(await page.locator('#effects').isChecked(),true);
      await press(page.locator('#effects'));await press(page.locator('#resume'));
    }
    const before=await state(),otherKey=inside?'backOpen':'frontOpen';
    await secureLemming(before,!ground);assert.equal(before.cottageDoors[openKey],!closed);
    const start=before.player,box=object(before,cageId)?.visualOptions?.art;
    const origin=ground?{x:box.x+4,y:box.y+4}:start;
    if(ground)await tap(latchId);else await bagControl('#inventory-cage-door');
    const opened=await until(s=>s.lastCommand==='open cage'&&!s.processing,'打开有旅鼠的鸟笼');
    assert.equal(opened.turns,before.turns+1);assert.equal(opened.score,before.score);
    assert.equal(opened.cottageDoors[openKey],true);assert.equal(opened.cottageDoors[otherKey],before.cottageDoors[otherKey]);
    assert.equal(opened.cottageCage.open,true);assert.equal(opened.cottageCage.lemming,false);
    assert.equal((await saveState()).itemLoc.lemming,'destroyed');assert.equal(opened.cottageCage.held,!ground);
    if(reduced)assert.equal(opened.gardenLemming,null);
    else assert.ok(opened.gardenLemming,'正常开笼应有可见动作');
    const poses=[];
    for(let i=0;i<300;i++){
      const current=await state(),pose=current.gardenLemming;
      if(!pose)break;
      assert.equal(current.room,room);assert.equal(current.turns,opened.turns);
      assert.equal(pose.side,side);assert.equal(pose.doorHeldClosed,closed&&pose.phase!=='pass');
      if(!poses.some(sample=>sample.phase===pose.phase)){
        poses.push(pose);await shot(pose.phase);
        if(touch){
          const canvas=await page.locator('canvas').boundingBox(),panel=await page.locator('#dialogue').boundingBox();
          assert.ok(panel.y>=canvas.y+canvas.height-2,'竖屏正文不能遮住后门和跑动路线');
        }
      }
      await tick(26);
    }
    assert.equal((await state()).gardenLemming,null,'旅鼠跑出后应消失');
    const phases=reduced?[]:closed?['release','run','nudge','pass']:['release','run','pass'];
    assert.deepEqual(poses.map(p=>p.phase),phases);
    if(!reduced){
      assert.ok(Math.hypot(poses[0].x-origin.x,poses[0].y-origin.y)<26);
      const last=poses.at(-1),sill=inside?[16,134]:[47,169];
      assert.ok(Math.hypot(last.x-sill[0],last.y-sill[1])<15);
    }
    const {text}=await drain();
    assert.match(text.join(' '),closed?/鼻子顶开|nudges open/i:/敞开的|open (front|back) door/i);
    records.push({action:'open cage',room,closed,ground,reduced,poses,text,turn:opened.turns,score:opened.score});
    const after=await reload('门已开，笼已空');assert.equal(after.gardenLemming,null);
    assert.ok(!after.objects.some(o=>o.itemId==='lemming'));
    await crossHouse(side,inside?'bluff':'cottage');
    const passed=await state();assert.equal(passed.gardenLemming,null);
    assert.equal(passed.cottageDoors[openKey],true);assert.equal((await saveState()).itemLoc.lemming,'destroyed');
    assert.ok(!passed.objects.some(o=>o.itemId==='lemming'));await shot('through-door');
  }

  try {
    await page.goto(url);
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).art==='loaded');
    await press(page.locator('#start'));await drain();
    await menu();
    await press(page.getByRole('tab',{name:'探索进度'}));
    await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.room===original.room&&s.mode!=='paused'&&!s.processing,'导入正常存档');
    let s=(await drain()).s;
    assert.equal(s.turns,original.turns);
    assert.equal(s.score,original.score);
    if(toTower){await fromIslandToTower();return;}
    if(toRiver){await fromGardenToRiver();return;}
    if(fromCliff){
      if(lemming==='rim')await catchAtRim();
      else await checkLemming();
      return;
    }
    if(cagedJapanBird){await returnOnPaperBird();return;}
    if(cagedJapanAir){await enterJapanByAir();return;}
    if(hillsideCage){await followHillside();return;}
    if(cagedJapan){await goToJapan();return;}
    if(release){await releaseAtDoor(release);return;}
    if(lemming==='old-caged'){
      assert.equal(original.room,'cliff_edge');
      assert.equal(original.itemLoc.lemming,'cage');
      assert.ok(original.flags.includes('cottage_cage_open'));
      assert.ok(!original.flags.includes('tundra_lemming_rules'));
      await secureLemming(s,true);
      await reload('migrated-cage');
      await returnWithLemming(s);
      return;
    }
    if(name==='legacy-ground') {
      assert.equal(s.room,'tundra_1');
      assert.equal(s.tundraDoor.legacyGround,true);
      assert.ok(s.inventory.includes('umbrella'));
      verifyCage(s);
      await reload('old-ground');
      const packet=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
      assert.ok(!packet.portalDeparture);
      ({s}=await act('out',()=>tap('tundra_1:passage:out'),{to:'herb_garden',turns:null}));
      verifyCage(s);
      await shot('old-return-herbs');
      return;
    }
    if(saveLight){
      assert.equal(s.room,'cottage');
      assert.ok(s.skinkCapture.pocketed && !s.cottageCage.held);
      assert.ok(original.flags.includes('lantern_on'));
      assert.equal(original.counters.lantern_charge,touch?8:6);
      await tick(440);await shot('alight');
      await openBag();
      const button=page.locator('#inventory-lantern');
      assert.equal(await button.innerText(),'关灯');
      await shot('switch');
      await act('turn off lantern',()=>press(button));
      await reload('dark-lantern');await shot('unlit');
      const off=await saveState();
      assert.ok(!off.flags.includes('lantern_on'));
      assert.equal(off.counters.lantern_charge,original.counters.lantern_charge);
      await openBag();await press(page.getByRole('button',{name:'裹尸布',exact:true}));
      await openBag();await act('wear shroud',()=>press(page.locator('#inventory-wear-shroud')));
      if(await page.locator('#clear-hand').isVisible())await press(page.locator('#clear-hand'));
      await act('examine cage',()=>tap('cottage:cage'));
      ({s}=await act('take cage',()=>tap('cottage:cage'),{score:1}));
    }
    if(afterUnderground){
      assert.equal(s.room,'cottage');assert.ok(s.skinkCapture.pocketed && s.cottageCage.held);
      await crossHouse('front','bluff');
      await route('se','craters_edge');
      await route('w','under_cliff');
      ({s}=await route('sw','bottom_of_stairs'));
    }
    assert.equal(s.room,'bottom_of_stairs');
    assert.equal(s.flipped,false);
    await through('bottom_of_stairs:stairs','u','vertex');
    await setIslandDial({state,tap:(point,command)=>act(command,()=>click(point))},symbol);
    if(movingPhase)await act('pull lever',()=>tap('vertex:lever'));
    await shot('fixed-dial');
    await through('vertex:stairs','d','bottom_of_stairs');
    await route('ne','under_cliff');
    await route('e','craters_edge');
    await route('nw','bluff');
    await crossHouse('front','cottage');
    if(!afterUnderground){
      await act('examine cage',()=>tap('cottage:cage'));
      ({s}=await act('take cage',()=>tap('cottage:cage'),{score:1}));
    }else s=await state();
    assert.equal(s.cottageCage.held,true);
    assert.equal(s.cottageCage.magpie,true);
    await crossHouse('back','herb_garden');
    ({s}=await act('open cage',()=>bagControl('#inventory-cage-door')));
    verifyCage(s);
    if(recordLegacy){
      await act('look',()=>tap(mushroom));
      ({s}=await act('enter white door',()=>tap(mushroom),{to:'tundra_1'}));
      verifyCage(s);
      const save=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
      assert.equal(save.engine.state.room,'tundra_1');
      await writeFile(join(output,'tundra-ground-played.json'),JSON.stringify(save,null,2));
      await shot('old-ground');
      return;
    }
    if(movingPhase){
      const theGate=()=>tap(mushroom);
      if(!s.observed.includes(mushroom)) await act(/^(look|examine white door)$/,theGate);
      const shadowTick=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).engine.state.counters.vertex_shadow_tick,VISUAL_SAVE_KEY);
      const target=8*13+movingPhase;
      for(let i=0;i<169&&await shadowTick()!==target;i++){
        await act('wait',()=>page.keyboard.press('r'),{turns:null});
      }
      s=await state();
      assert.equal(await shadowTick(),target);
      assert.equal(s.tundraDoor.open,true);
      ({s}=await act('enter white door',theGate,{to:'platform',matched:movingPhase===5}));
      assert.equal(s.tundraDoor.insideOpen,movingPhase===5);
      if(movingPhase===5){
        verifyCage(s);
        await shot('open-first-beat');
        ({s}=await act('wait',()=>page.keyboard.press('r')));
      }
      assert.equal(s.tundraDoor.gone,true);
      assert.ok(!object(s,passageDoor));
      verifyCage(s);
      await shot('platform-door-faded');
      await reload('moving-door-gone');
      const packet=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
      assert.equal(packet.portalDeparture.engine.state.counters.vertex_shadow_tick,target);
      assert.ok(!packet.portalDeparture.engine.state.flags.includes('herb_door_spent'));
      await menu();await press(page.getByRole('tab',{name:'探索进度'}));
      page.once('dialog',d=>d.accept());await press(page.locator('#return-to-portal'));
      await until(v=>v.room==='herb_garden'&&!v.processing,'门消失后回退');
      const recovered=(await drain()).s;verifyCage(recovered);
      assert.ok(recovered.tundraDoor.open);assert.equal(await shadowTick(),target);
      assert.equal(recovered.turns,packet.portalDeparture.engine.state.turns);
      records.push({restoredPhase:movingPhase,room:recovered.room,turn:recovered.turns});
      return;
    }
    if(symbol===4){
      assert.equal(s.tundraDoor.open,false);
      await shot('closed-garden-door');
      for(let i=0;i<2;i++){
        ({s}=await act(/^(look|examine .+|enter white door)$/,()=>tap(mushroom),{turns:null}));
        assert.equal(s.tundraDoor.open,false);
      }
      verifyCage(s);
      return;
    }
    assert.equal(s.tundraDoor.open,true);
    await shot('open-garden-door');
    const gate=await act(/^(look|examine .+)$/,()=>tap(mushroom),{turns:null});
    assert.equal(gate.s.tundraDoor.open,true);
    ({s}=await act('enter white door',touch?()=>tap(mushroom):()=>page.keyboard.press('f'),{to:'platform'}));
    verifyCage(s);
    assert.equal(s.tundraDoor.insideOpen,true);
    assert.equal(s.tundraDoor.legacyGround,false);
    await shot('platform-gate-open');
    await reload('open-platform-gate');
    if(afterUnderground&&!saveLight){
      const packet=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
      const previous=packet.portalDeparture.engine.state;
      assert.equal(previous.room,'herb_garden');
      assert.equal(previous.turns,gate.s.turns);
      assert.equal(previous.itemLoc.skink,'pocket');
      await writeFile(join(output,name+'-platform.json'),JSON.stringify(packet));
      await act('d',()=>click([174,230]),{to:'under_platform'});
      await reload('retry-below');
      await menu();await press(page.getByRole('tab',{name:'探索进度'}));
      await shot('retry');
      page.once('dialog',d=>d.accept());
      await press(page.locator('#return-to-portal'));
      await until(view=>view.room==='herb_garden'&&!view.processing,'退回药草园');
      const retry=(await drain()).s;
      assert.equal(retry.turns,previous.turns);
      assert.equal(retry.score,previous.score);
      assert.deepEqual(retry.inventory,gate.s.inventory);
      assert.ok(retry.skinkCapture.pocketed && retry.tundraDoor.open);
      verifyCage(retry);
      records.push({retry:retry.room,turns:retry.turns,score:retry.score});
      await shot('retry-at-door');
      await through(mushroom,'enter white door','platform');
    }

    // A tap beyond the north railing cannot be routed to the cliff.
    const railTurns=(await state()).turns;
    await click([365,72]);
    await tick(1400);
    assert.equal((await state()).room,'platform');
    assert.equal((await state()).turns,railTurns);
    assert.ok(!(await state()).exits.some(exit=>exit.dir==='n'&&exit.target==='cliff_edge'));
    records.push({blocked:'north railing',room:'platform',turns:railTurns});

    ({s}=await ladder('d','under_platform'));
    verifyCage(s);
    await shot('under-platform');
    if(surveyFields){
      const fields=[
        ['n','tundra_5','s','横贯东西'],['ne','tundra_4','sw','哨兵'],
        ['e','tundra_2','w','要塞'],['se','tundra_7','nw','西北方'],
        ['s','tundra_8','n','北方地平线'],['sw','tundra_1','ne','粗电缆'],
        ['w','tundra_3','e','刺骨'],['nw','tundra_6','se','东南方'],
      ];
      for(const [direction,room,back,landmark] of fields){
        const visit=await route(direction,room);
        assert.ok(visit.text.join('').includes(landmark),room+' '+visit.text.join(' '));
        if(room==='tundra_4'){
          await route('ne','cliff_edge');
          if(!touch){await walkTo([233,163]);await face('w');}
          const sea=await act('examine sea',touch?()=>tap('cliff_edge:sea'):()=>page.keyboard.press('f'));
          assert.match(sea.text.join(''),/礁石.*旅鼠/);
          assert.ok(object(sea.s,fissureId));
          await shot('sea-overlook');
          await route('sw',room);
        }
        await route(back,'under_platform');
      }
      await ladder('u','platform');
      const home=await act('enter white door',()=>tap(passageDoor),{to:'herb_garden',matched:false});
      verifyCage(home.s);
      await reload('returned-garden');
      return;
    }
    await route('ne','tundra_4',touch?{}:{points:[[270,137],[281,95],[299,54],[307,38]],keys:['w']});
    await shot('riverbed');
    await route('ne','cliff_edge',touch?{}:{points:[[234,123],[238,110]],keys:['w','d']});
    await shot('cliff-edge');
    if(afterUnderground){
      const raw=await page.evaluate(key=>localStorage.getItem(key),VISUAL_SAVE_KEY);
      const packet=JSON.parse(raw);
      assert.equal(packet.engine.state.room,'cliff_edge');
      assert.equal(packet.engine.state.itemLoc.skink,'pocket');
      assert.equal(packet.portalDeparture.engine.state.room,'herb_garden');
      await writeFile(join(output,name+'-cliff-edge.json'),raw);
    }
    if(saveLight){
      await catchAtRim();
      await fromGardenToRiver();
      await fromIslandToTower();
      const foot=await saveState();
      assert.equal(foot.room,'base_of_tower');
      assert.equal(foot.itemLoc.lantern,'inventory');
      assert.equal(foot.counters.lantern_charge,original.counters.lantern_charge);
      assert.equal(foot.itemLoc.coconut,'inventory');
      assert.equal(foot.itemLoc.lemming,'cage');
      assert.equal(foot.itemLoc.shroud,'worn');
      assert.equal((await state()).desertClock.seconds,18045);
      return;
    }
    if(lemming){await checkLemming();return;}
    await route('sw','tundra_4');
    await route('sw','under_platform');
    ({s}=await ladder('u','platform'));
    assert.equal(s.tundraDoor.insideOpen,true);
    verifyCage(s);
    await page.keyboard.press('m');
    assert.equal((await state()).mode,'map');
    assert.ok((await state()).map.nodes>=4);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await shot('chapter-map');
    await page.keyboard.press('m');
    ({s}=await act('enter white door',()=>tap(passageDoor),{to:'herb_garden',matched:false}));
    assert.equal(s.navigation.arrival.entrance,'in');
    assert.deepEqual([s.player.x,s.player.y],[342,202]);
    assert.equal(s.tundraDoor.gone,true);
    assert.equal(s.tundraDoor.open,false);
    verifyCage(s);
    await shot('returned-door-gone');
    await reload('returned-garden');
    if(afterUnderground){
      assert.ok((await state()).skinkCapture.pocketed);
      await menu();await press(page.getByRole('tab',{name:'探索进度'}));
      assert.ok(await page.locator('#return-to-portal').isHidden());
      await press(page.locator('#resume'));await drain();
    }
    assert.equal((await state()).tundraDoor.gone,true);
    await act(/^(look|examine .+|enter white door)$/,()=>tap(mushroom),{turns:null});
    assert.equal((await state()).room,'herb_garden');
    assert.equal((await state()).tundraDoor.gone,true);
    // The underground continuation already earned the cage point.
    assert.equal((await state()).score,original.score+(afterUnderground?0:1));
  }catch(error){
    await shot('failure').catch(()=>{});
    records.push({failure:error.message,state:await state().catch(()=>null)});
    throw error;
  }finally{await page.close();}
}

try{
  if(toTower){
    const dir=process.env.PLAYED_ISLET_DIR||join(evidence,'t434','ferry');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop';
      await replay({name,touch,lemming:'secured',file:join(dir,name+'-islet.json')});
    }
  }else if(fromCliff){
    const dir=process.env.PLAYED_CLIFF_DIR||join(evidence,'t431','verified-fifth');
    for(const [name,touch,lemming] of [
      ['desktop',false,'rim'],['touch',true,'rim'],['ground',true,'ground'],
      ['empty-handed',false,'lose-held'],['unlatched',false,'lose-open']
    ])await replay({name,touch,lemming,file:join(dir,(touch?'touch':'desktop')+'-cliff-edge.json')});
  }else if(saveLight){
    const dir=join(evidence,'t431','verified-trip');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop';
      await replay({name,touch,file:join(dir,name+'-at-cottage.json'),symbol:5});
    }
  }else if(afterUnderground){
    const dir=process.env.PLAYED_COTTAGE_DIR || join(evidence,'t431','trip');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop';
      await replay({name,touch,file:join(dir,name+'-safe-pocket.json'),symbol:5});
    }
  }else if(cagedJapanBird){
    const checkpoints=process.env.PLAYED_JAPAN_LANDING_DIR||join(evidence,'t102-air-final');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop',file=join(checkpoints,name+'-playground-secure.json');
      await replay({name,touch,file,lemming:'secured'});
    }
  }else if(cagedJapanAir){
    const checkpoints=process.env.PLAYED_VERTEX_APPROACH_DIR||join(evidence,'t102-legacy-japan');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop',file=join(checkpoints,name+'-caged-before-vertex.json');
      await replay({name,touch,file,lemming:'secured'});
    }
  }else if(cagedJapan||hillsideCage||toRiver){
    const checkpoints=process.env.PLAYED_LEMMING_GARDEN_DIR||join(evidence,'t99-secure-sources');
    for(const touch of [false,true]){
      const name=touch?'touch':'desktop',file=join(checkpoints,name+'-secure-herb-garden.json');
      await replay({name,touch,file,lemming:'secured'});
    }
  }else if(recordLegacy){
    await replay({name:'record-legacy',file:source,touch:false,symbol:5});
  }else if(surveyFields){
    await replay({name:'desktop-survey',file:source,touch:false,symbol:5});
    await replay({name:'touch-survey',file:source,touch:true,symbol:5});
  }else if(gardenRelease){
    const checkpoints=process.env.PLAYED_LEMMING_GARDEN_DIR||output;
    if(!process.env.PLAYED_LEMMING_GARDEN_DIR){
      await replay({name:'desktop',file:source,touch:false,symbol:5,lemming:'held'});
      await replay({name:'touch',file:source,touch:true,symbol:5,lemming:'ground'});
    }
    const paths=[
      ['garden-closed',false,{closed:true}],['garden-ground',true,{ground:true}],
      ['cottage-ground-closed',false,{inside:true,closed:true,ground:true}],
      ['cottage-open',true,{inside:true}],['garden-quiet',true,{closed:true,reduced:true}],
    ];
    for(const [name,touch,release] of paths)
      await replay({name,touch,release,lemming:'secured',file:join(checkpoints,(touch?'touch':'desktop')+'-secure-herb-garden.json')});
  }else if(lemmingRoutes){
    await replay({name:'desktop-carry',file:source,touch:false,symbol:5,lemming:'held'});
    await replay({name:'touch-ground',file:source,touch:true,symbol:5,lemming:'ground'});
    await replay({name:'escape-from-hand',file:source,touch:false,symbol:5,lemming:'lose-held'});
    await replay({name:'escape-from-open-cage',file:source,touch:false,symbol:5,lemming:'lose-open'});
    await replay({name:'legacy-caged',file:oldCaged,touch:false,lemming:'old-caged'});
  }else{
    await replay({name:'closed-wrong-symbol',file:source,touch:false,symbol:4});
    await replay({name:'desktop-platform',file:source,touch:false,symbol:5});
    await replay({name:'touch-platform',file:source,touch:true,symbol:5});
    await replay({name:'legacy-ground',file:legacy,touch:false});
    await replay({name:'moving-first-beat',file:source,touch:false,symbol:4,movingPhase:5});
    await replay({name:'moving-last-beat',file:source,touch:false,symbol:4,movingPhase:6});
  }
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({pass:true,reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.name+' '+r.records.length).join(' / '));
}catch(error){
  await writeFile(join(output,'failure.json'),JSON.stringify({message:error.message,reports,errors},null,2));
  throw error;
}finally{await browser.close();}
