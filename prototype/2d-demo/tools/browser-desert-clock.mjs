import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter,shackPassages} from './browser-islet-route.mjs';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_ISLET || join(evidence,'t104-optics-bird/aligned-islet-before-door.json');
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-desert-clock');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const entryOnly=process.argv.includes('--entry-only');
const towerVoices=process.argv.includes('--tower-voices');
const towerGuard=process.argv.includes('--tower-guard');
const shackBulb=process.argv.includes('--shack-bulb');
const shackRope=process.argv.includes('--shack-rope');
const towerRail=process.argv.includes('--tower-rail');
const landingCables=process.argv.includes('--landing-cables');
const towerFrame=process.argv.includes('--tower-frame');
const towerRoads=process.argv.includes('--tower-roads');
const shallowCrater=process.argv.includes('--shallow-crater');
const craterSpade=process.argv.includes('--crater-spade');
const ranchCorner=process.argv.includes('--ranch-corner');
const backyardViews=process.argv.includes('--backyard-views');
const hallwayReturn=process.argv.includes('--hallway-return');
const icehouseLight=process.argv.includes('--icehouse-light');
const kitchenPipes=process.argv.includes('--kitchen-pipes');
const kitchenWorn=process.argv.includes('--kitchen-worn');
const kitchenNeighbors=process.argv.includes('--kitchen-neighbors');
const deckSteps=process.argv.includes('--deck-steps');
const yardEdge=process.argv.includes('--yard-edge');
const bothBanks=process.argv.includes('--both-banks');
const millFoot=process.argv.includes('--mill-foot');
const landingGlass=process.argv.includes('--landing-glass');
const siltRecovery=process.argv.includes('--silt-recovery');
const rimCargo=process.argv.includes('--rim-cargo');
const slopePack=process.argv.includes('--slope-pack');
const dirtLens=process.argv.includes('--dirt-lens');
const forkLens=process.argv.includes('--fork-lens');
const shedCorner=process.argv.includes('--shed-corner');
const shedWest=process.argv.includes('--shed-west');
const shedChoice=process.argv.includes('--shed-choice');
const shedVoice=process.argv.includes('--shed-voice');
const shedGlass=process.argv.includes('--shed-glass');
const shedKey=process.argv.includes('--shed-key');
const shedReturn=process.argv.includes('--shed-return');
const highwayGlass=process.argv.includes('--highway-glass');
const towerJourney=process.argv.includes('--tower-journey');
const towerRing=process.argv.includes('--tower-ring');
const southView=process.argv.includes('--south-view');
const baseView=process.argv.includes('--base-view');
const landingView=process.argv.includes('--landing-view');
const caseView=process.argv.includes('--case-view');
const towerRidge=process.argv.includes('--tower-ridge');
const eastHills=process.argv.includes('--east-hills');
const easternSandRun=process.argv.includes('--eastern-sand-run');
const sandCrossing=process.argv.includes('--sand-crossing');
const horizonLens=process.argv.includes('--horizon-lens');
const westLens=process.argv.includes('--west-lens');
const southwestLens=process.argv.includes('--southwest-lens');
const sandLens=process.argv.includes('--sand-lens');
const crossroadsLens=process.argv.includes('--crossroads-lens');
const bendLens=process.argv.includes('--bend-lens');
const westernFlatsLens=process.argv.includes('--western-flats-lens');
const lateBlockhouse=process.argv.includes('--late-blockhouse');
const blockhouseLens=process.argv.includes('--blockhouse-lens');
const wallCloth=process.argv.includes('--wall-cloth');
const wallRecall=process.argv.includes('--wall-recall');
const blockhouse=process.argv.includes('--blockhouse');
const blockhouseRoad=process.argv.includes('--blockhouse-road');
const blockhouseSouth=process.argv.includes('--blockhouse-south');
const blockhouseDetail=process.argv.includes('--blockhouse-detail');
const blockhouseVoice=process.argv.includes('--blockhouse-voice');
const blockhouseGift=process.argv.includes('--blockhouse-gift');
const blockhouseReturn=process.argv.includes('--blockhouse-return');
const westDetail=process.argv.includes('--west-detail');
const towerMinute=process.argv.includes('--tower-minute');
const towerWait=process.argv.includes('--tower-wait');
const towerHandoff=process.argv.includes('--tower-handoff');
const towerGesture=process.argv.includes('--tower-gesture');
const towerFetch=process.argv.includes('--tower-fetch');
const towerLock=process.argv.includes('--tower-lock');
const browser=await chromium.launch();
const results=[],errors=[];
await mkdir(output,{recursive:true});

async function play(touch){
  const device=touch?'touch':'desktop',records=[],flares=new Set();
  const entry=towerMinute||towerWait||towerHandoff||towerGesture||towerFetch||towerLock?join(evidence,'t348-release',device+'-tower-after-frame.json')
    :westDetail?join(evidence,'t346-release',device+'-direct-at-west.json')
    :blockhouseReturn?join(evidence,'t342-release',device+'-northwest-after-voice.json')
    :wallCloth?join(evidence,'t346-release',device+'-reunited-on-sand.json')
    :wallRecall?join(evidence,'t328-release',device+'-after-run-w.json')
    :blockhouseSouth||blockhouseDetail||blockhouseVoice||blockhouseGift?join(evidence,'t334-release',device+'-sleeping-dog.json')
    :blockhouseRoad?join(evidence,'t168-junction-north-ui',device+'-north-draw-tower_desert_crossroads.json')
    :blockhouse?join(evidence,'t328-clear',device+'-after-walk-w.json')
    :landingView&&process.env.PLAYED_LANDING_DIR?join(process.env.PLAYED_LANDING_DIR,device+'-landing-with-glass.json')
    :landingView?join(evidence,'t271t272-audit-first',device+'-shack-4.json')
    :sandCrossing?join(evidence,'t388-final',device+'-sand-from-north_of_tower.json')
    :caseView||towerRidge||eastHills||easternSandRun||horizonLens||westLens||southwestLens||sandLens?join(evidence,'t378-clear',device+'-direct-return.json')
    :bendLens||lateBlockhouse||blockhouseLens?join(evidence,'t404-final',device+'-crossing-from-dirt.json')
    :crossroadsLens||westernFlatsLens?join(evidence,'t372-final',device+'-south-with-glass.json')
    :baseView?join(evidence,'t372-final',device+'-tower-with-glass.json')
    :southView?join(evidence,'t372-final',device+'-south-with-glass.json')
    :towerJourney||towerRing?join(evidence,'t271t272-audit-first',device+'-base_of_tower-8.json')
    :highwayGlass?join(evidence,'t366-final',device+'-highway-with-key.json')
    :shedReturn?join(evidence,'t179-mountain-optics-clear',device+'-early-south-target.json')
    :shedGlass||shedKey?join(evidence,'t326-release',device+'-late-arrival.json')
    :shedVoice?join(evidence,'t326-release',device+'-walked-to-shed.json')
    :shedChoice?join(evidence,'t326-release',device+'-behind-shed.json')
    :shedWest?join(evidence,'t326-release',device+'-jeep-departed.json')
    :shedCorner?join(evidence,'t168-junction-west-recheck',device+'-south-junction-after-three-roads.json')
    :forkLens?join(evidence,'t322-release',device+'-direct-at-fork.json')
    :dirtLens?join(evidence,'t320-release',device+'-slope-entry.json')
    :rimCargo||slopePack?join(evidence,'t316-release',device+'-six-on-shore.json')
    :siltRecovery?join(evidence,'t314-release',device+'-optics-fall.json')
    :landingGlass?join(evidence,'t312-release',device+'-early-intact-landing.json')
    :millFoot?join(evidence,'t311-mill-early',device+'-mill-from-north.json')
    :bothBanks?join(evidence,'t308-check',device+'-early-yard.json')
    :yardEdge?join(evidence,'t306-final',device+'-yard-from-deck.json')
    :deckSteps?join(evidence,'t304-final',device+'-deck-from-southeast.json')
    :kitchenNeighbors?join(evidence,'t302-world',device+'-watch-back-on.json')
    :kitchenWorn?join(evidence,'t300-final',device+'-kitchen-before-pipes.json')
    :kitchenPipes?join(evidence,'t298-final',device+'-wood-recovered.json')
    :icehouseLight?join(evidence,'t296-first',device+'-icehouse-from-hall.json')
    :hallwayReturn?join(evidence,'t294-final',device+'-hallway-from-yard.json')
    :backyardViews?join(evidence,'t292-accepted',device+'-yard-from-corner.json')
    :ranchCorner?join(evidence,'t290-accepted',device+'-ranch-without-spade.json')
    :craterSpade?join(evidence,'t288-accepted',device+'-after-search.json')
    :shallowCrater?join(evidence,'t286-roads',device+'-from-tower.json')
    :towerRoads?join(evidence,'t284-final',device+'-after-hanging-ropes.json')
    :towerFrame?join(evidence,'t282-accepted',device+'-after-cables-foot.json')
    :landingCables?join(evidence,'t274-bird','tower-landing-played.json')
    :towerRail?join(evidence,'t272-accepted',device+'-tower_platform-3.json')
    :shackRope?join(evidence,'t276-final',device+'-bulb-returned.json')
    :towerVoices||towerGuard||shackBulb?join(evidence,'t116-dual-accepted',device+'-shack-entry.json'):source;
  results.push({device,source:entry,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const press=el=>touch?el.tap():el.click();
  const click=id=>press(page.locator(id));
  const shot=name=>page.screenshot({path:join(output,device+'-'+name+'.png')});
  async function until(test,label){
    for(let i=0;i<250;i++){
      const s=await state();if(!s.processing&&test(s))return s;
      await tick(60);
    }
    const {room,mode,lastCommand,turns,nearby}=await state();
    throw Error(label+' '+JSON.stringify({room,mode,lastCommand,turns,nearby}));
  }
  async function drain(){
    const lines=[];
    for(let i=0;i<180;i++){
      const s=await until(()=>true,'等待反馈');
      if(s.narrative.busy)await tick(180);
      else if(s.mode==='dialogue'){
        lines.push(s.dialogue.text);
        if(s.desertFlare&&!flares.has(s.desertFlare)){
          flares.add(s.desertFlare);assert.equal(await page.locator('.location').isVisible(),false);
          await page.waitForFunction(stage=>{
            const game=JSON.parse(window.render_game_to_text());
            return game.desertFlare===stage&&game.desertFlareDrawn;
          },s.desertFlare);
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
          await tick(680);await shot('sky-warning-'+s.desertFlare);
        }
        await click('#next');
      }
      else return {s,lines};
    }
    throw Error('叙事未结束');
  }
  // Keep the same touch profile after closing the two-finger menu.
  // Detaching per gesture silently changed this page to a fine pointer.
  const menuTouch=touch?await page.context().newCDPSession(page):null;
  if(touch)await menuTouch.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox();
    await menuTouch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+x*b.width,y:b.y+b.height*.45}))});
    await menuTouch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),true);
  }
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox(),coords=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...coords);else await page.mouse.click(...coords);
  }
  async function prop(id){
    const o=(await state()).objects.find(o=>o.id===id);assert.ok(o,id);await point(...pointerCenter(o));
  }
  async function progressTab(){await menu();await press(page.getByRole('tab',{name:'探索进度'}));}
  async function load(file){
    const saved=JSON.parse(await readFile(file)).engine.state;
    await progressTab();await page.locator('#save-file').setInputFiles(file);
    await until(s=>s.mode!=='paused'&&s.room===saved.room&&s.turns===saved.turns,'导入实际进度');await drain();
    assert.equal((await state()).score,saved.score);
    return saved;
  }
  async function checkpoint(name){
    const before=await state();await progressTab();await click('#save-now');
    const download=page.waitForEvent('download');await click('#export-save');
    const file=join(output,device+'-'+name+'.json');await(await download).saveAs(file);
    const data=JSON.parse(await readFile(file)).engine.state;
    assert.equal(data.room,before.room);assert.equal(data.turns,before.turns);
    await page.reload();await click('#continue-save');
    const after=await until(s=>s.room===before.room&&s.turns===before.turns,'续玩');await drain();
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    assert.deepEqual(after.desertClock,before.desertClock);assert.equal(after.desertFlareDrawn,false);
    records.push({checkpoint:name,room:after.room,turns:after.turns});
    return data;
  }
  async function perform(command,trigger,{to,delta,screenshot}={}){
    const before=await state();await trigger();
    const after=await until(s=>s.lastCommand===command&&(s.mode==='dialogue'||s.narrative.busy||s.turns!==before.turns||s.mode==='ending'),command);
    if(to)assert.equal(after.room,to);
    if(delta!==undefined)assert.equal(after.turns-before.turns,delta,command);
    if(screenshot)await shot(screenshot);
    const {s,lines}=await drain();
    if(s.mode==='exploring')assert.ok(await page.locator('.location').isVisible());
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,lines});
    return {s,lines};
  }
  async function road(dir,to,options={}){
    const before=await state();const exit=before.exits.find(e=>e.dir===dir&&e.target===to);assert.ok(exit,dir+' → '+to);
    await tick(550);return perform(dir,()=>point(exit.x,exit.y),options);
  }
  async function clockShortcut(wait=false){
    if(!touch)return page.keyboard.press(wait?'r':'t');
    await menu();await click('#tab-controls');await click(wait?'#menu-wait':'#menu-time');
  }
  async function watch(seconds,screenshot){
    const format=n=>String(n).padStart(2,'0');
    const display=Math.floor(seconds/3600)+':'+format(Math.floor(seconds/60)%60)+':'+format(seconds%60);
    const {lines}=await perform('time',()=>clockShortcut(),{delta:0,screenshot});
    assert.ok(lines.some(line=>line.includes(display)),display+' '+lines.join(' '));
  }
  async function inspectWornWatch(){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'手表',exact:true}));
    assert.equal((await state()).turns,before.turns);
    const reply=await perform('examine watch',()=>click('#held-item'),{delta:1});
    await click('#clear-hand');return reply.lines.join(' ');
  }
  async function enter(){
    const saved=await load(source);assert.equal(saved.room,'islet');assert.equal(saved.itemLoc.watch,'worn');
    const gate=(await state()).objects.find(o=>o.id==='islet:gate');
    assert.ok(gate.actions.some(a=>a.command==='enter door'),'本次进度的白门应已对准');
    if(!(await state()).observed.includes(gate.id)){
      await perform('examine door',()=>point(363,135),{to:'islet'});
    }
    const {s}=await perform('enter door',()=>point(363,135),{to:'shack'});
    assert.equal(s.navigation.arrival?.fromRoom,'islet');
    return s;
  }
  try{
    await page.goto(url);await click('#start');await drain();
    if(towerLock){
      const {playTowerLock}=await import('./browser-tower-lock.mjs');
      await playTowerLock({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch,menu,click,press,finishEnding});
      return;
    }
    if(towerFetch){
      const {playTowerFetch}=await import('./browser-tower-fetch.mjs');
      await playTowerFetch({page,touch,entry,load,point,until,state,shot,records,checkpoint,perform,watch,menu,click,press,
        loose:id=>join(evidence,'t354-release',device+'-'+id+'-ask-after.json')});
      return;
    }
    if(towerGesture){
      const {playTowerGesture}=await import('./browser-tower-gesture.mjs');
      await playTowerGesture({page,touch,entry,load,point,until,state,shot,records,checkpoint,perform,watch,menu,click,press,finishEnding});
      return;
    }
    if(towerHandoff){
      const {playTowerHandoff}=await import('./browser-tower-handoff.mjs');
      await playTowerHandoff({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch,menu,click,press});
      return;
    }
    if(towerWait){
      const {playTowerWait}=await import('./browser-tower-wait.mjs');
      await playTowerWait({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch,clockShortcut,finishEnding});
      return;
    }
    if(towerMinute){
      const {playTowerMinute}=await import('./browser-tower-minute.mjs');
      await playTowerMinute({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch,menu,click,press,finishEnding});
      return;
    }
    if(westDetail){
      const {playWestDetail}=await import('./browser-west-detail.mjs');
      await playWestDetail({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch});
      return;
    }
    if(blockhouseReturn){
      const {playBlockhouseReturn}=await import('./browser-blockhouse-return.mjs');
      await playBlockhouseReturn({page,touch,entry,load,point,until,state,tick,shot,records,checkpoint,perform,watch});
      return;
    }
    if(blockhouseGift){
      const {playBlockhouseGift}=await import('./browser-blockhouse-gift.mjs');
      await playBlockhouseGift({page,touch,entry,load,point,until,state,tick,shot,records,finishEnding,menu,click,checkpoint});
      return;
    }
    if(blockhouseVoice){
      const {playBlockhouseVoice}=await import('./browser-blockhouse-voice.mjs');
      await playBlockhouseVoice({page,touch,entry,load,point,until,state,tick,shot,records,finishEnding,perform,click,checkpoint});
      return;
    }
    if(blockhouseDetail){
      const {playBlockhouseDetail}=await import('./browser-blockhouse-detail.mjs');
      await playBlockhouseDetail({page,touch,entry,load,point,until,state,tick,shot,records,finishEnding,perform,click,checkpoint,menu});
      return;
    }
    if(blockhouseSouth){
      const {playBlockhouseSouth}=await import('./browser-blockhouse-south.mjs');
      await playBlockhouseSouth({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,finishEnding,perform});
      return;
    }
    if(blockhouseRoad){
      const {playBlockhouseRoad}=await import('./browser-blockhouse-road.mjs');
      await playBlockhouseRoad({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,finishEnding,
        menu,perform,sleeping:join(evidence,'t334-release',device+'-sleeping-dog.json')});
      return;
    }
    if(blockhouse){
      const {playBlockhouse}=await import('./browser-blockhouse.mjs');
      await playBlockhouse({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,finishEnding,
        menu,perform,file:name=>join(output,device+'-'+name+'.json'),
        late:join(evidence,'t328-clear',device+'-after-run-w.json')});
      return;
    }
    if(landingView){
      const {playLandingView}=await import('./browser-landing-view.mjs');
      await playLandingView({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,prop,road,clockShortcut,drain});
      return;
    }
    if(wallRecall){
      const {playWallRecall}=await import('./browser-wall-recall.mjs');
      await playWallRecall({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,click,finishEnding,
        returnPath:join(evidence,'t342-release',device+'-northwest-after-voice.json')});
      return;
    }
    if(wallCloth){
      const {playWallCloth}=await import('./browser-wall-cloth.mjs');
      await playWallCloth({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        given:join(output,device+'-cloth-in-beak.json'),late:join(evidence,'t410-final',device+'-late-blockhouse.json')});
      return;
    }
    if(blockhouseLens){
      const {playBlockhouseLens}=await import('./browser-blockhouse-lens.mjs');
      await playBlockhouseLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,late:join(evidence,'t410-final',device+'-late-blockhouse.json')});
      return;
    }
    if(lateBlockhouse){
      const {playLateBlockhouse}=await import('./browser-late-blockhouse.mjs');
      await playLateBlockhouse({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,finishEnding,
        late:join(output,device+'-late-blockhouse.json'),early:join(evidence,'t334-release',device+'-sleeping-dog.json')});
      return;
    }
    if(westernFlatsLens){
      const {playWesternFlatsLens}=await import('./browser-western-flats-lens.mjs');
      await playWesternFlatsLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,crossing:join(evidence,'t404-final',device+'-crossing-from-dirt.json'),
        arrival:join(output,device+'-junction-arrival.json')});
      return;
    }
    if(bendLens){
      const {playBendLens}=await import('./browser-bend-lens.mjs');
      await playBendLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        southern:join(evidence,'t322-release',device+'-direct-at-fork.json'),focused:join(output,device+'-crossing-road-287.json')});
      return;
    }
    if(crossroadsLens){
      const {playCrossroadsLens}=await import('./browser-crossroads-lens.mjs');
      await playCrossroadsLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,road,
        pavedSave:join(output,device+'-paved-at-273.json')});
      return;
    }
    if(sandLens){
      const {playSandLens}=await import('./browser-sand-lens.mjs');
      await playSandLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press});
      return;
    }
    if(southwestLens){
      const {playSouthwestLens}=await import('./browser-southwest-lens.mjs');
      await playSouthwestLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        south:join(evidence,'t372-final',device+'-south-with-glass.json')});
      return;
    }
    if(westLens){
      const {playWestLens}=await import('./browser-west-lens.mjs');
      await playWestLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press});
      return;
    }
    if(horizonLens){
      const {playHorizonLens}=await import('./browser-horizon-lens.mjs');
      await playHorizonLens({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,
        menu,click,press,finishEnding,northSave:join(output,device+'-north_of_tower-277.json'),
        late:join(evidence,'t388-final',device+'-sand-with-glass.json')});
      return;
    }
    if(sandCrossing){
      const {playSandCrossing}=await import('./browser-sand-crossing.mjs');
      await playSandCrossing({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,
        outer:join(evidence,'t388-final',device+'-return-tower_outer_road.json'),
        late:join(evidence,'t388-final',device+'-sand-with-glass.json')});
      return;
    }
    if(easternSandRun){
      const {playEasternSandRun}=await import('./browser-eastern-sand-run.mjs');
      await playEasternSandRun({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,
        finishEnding,road,early:join(evidence,'t271t272-audit-first',device+'-base_of_tower-8.json')});
      return;
    }
    if(eastHills){
      const {playEastHills}=await import('./browser-east-hills.mjs');
      await playEastHills({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,road,early:join(evidence,'t271t272-audit-first',device+'-base_of_tower-8.json')});
      return;
    }
    if(towerRidge){
      const {playTowerRidge}=await import('./browser-tower-ridge.mjs');
      await playTowerRidge({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,road,early:join(evidence,'t271t272-audit-first',device+'-base_of_tower-8.json')});
      return;
    }
    if(caseView){
      const {playCaseView}=await import('./browser-case-view.mjs');
      await playCaseView({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,drain});
      return;
    }
    if(baseView){
      const {playBaseView}=await import('./browser-base-view.mjs');
      await playBaseView({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press,
        finishEnding,south:join(evidence,'t374-final',device+'-lines-259.json')});
      return;
    }
    if(southView){
      const {playSouthView}=await import('./browser-south-view.mjs');
      await playSouthView({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,menu,click,press});
      return;
    }
    if(towerRing){
      const {playTowerRing}=await import('./browser-tower-ring.mjs');
      await playTowerRing({page,touch,entry,load,checkpoint,point,until,state,shot,records,perform,tick,watch,road,
        bank:join(evidence,'t370-clear',device+'-south-with-glasses.json')});
      return;
    }
    if(towerJourney){
      const {playTowerJourney}=await import('./browser-tower-journey.mjs');
      await playTowerJourney({page,touch,entry,load,checkpoint,point,until,state,shot,records,click,press,perform,
        menu,tick,watch,road,finishEnding});
      return;
    }
    if(highwayGlass){
      const {playHighwayGlass}=await import('./browser-highway-glass.mjs');
      await playHighwayGlass({page,touch,entry,load,checkpoint,point,until,state,shot,records,click,press,perform,menu,watch});
      return;
    }
    if(shedReturn){
      const {playShedReturn}=await import('./browser-shed-return.mjs');
      await playShedReturn({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,press,perform,menu,
        finishEnding,watch,road,bank:join(evidence,'t184t185-portrait-verified',device+'-south-bank-after-recovery.json')});
      return;
    }
    if(shedKey){
      const {playShedKey}=await import('./browser-shed-key.mjs');
      await playShedKey({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,press,perform,menu,
        finishEnding,watch,seen:join(evidence,'t362-release',device+'-shelter-seen-287.json')});
      return;
    }
    if(shedGlass){
      const {playShedGlass}=await import('./browser-shed-glass.mjs');
      await playShedGlass({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,press,perform,menu,
        finishEnding,watch,early:join(evidence,'t326-release',device+'-behind-shed.json')});
      return;
    }
    if(shedVoice){
      const {playShedVoice}=await import('./browser-shed-voice.mjs');
      await playShedVoice({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,finishEnding,
        clockShortcut,perform,road,early:join(evidence,'t326-release',device+'-behind-shed.json'),
        late:join(evidence,'t326-release',device+'-late-arrival.json')});
      return;
    }
    if(shedChoice){
      const {playShedChoice}=await import('./browser-shed-choice.mjs');
      await playShedChoice({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,click,drain,finishEnding,
        late:join(evidence,'t326-release',device+'-late-arrival.json')});
      return;
    }
    if(shedWest){
      const {playShedWest}=await import('./browser-shed-west.mjs');
      await playShedWest({page,touch,entry,load,checkpoint,perform,point,until,state,tick,shot,records,menu,click,
        late:join(evidence,'t326-release',device+'-behind-shed.json'),
        old:join(evidence,'t168-junction-west-recheck',device+'-western-desert-w-running.json')});
      return;
    }
    if(shedCorner){
      const {playShedCorner}=await import('./browser-shed-corner.mjs');
      await playShedCorner({page,touch,entry,load,checkpoint,perform,point,until,state,tick,shot,records,finishEnding,click,
        tower:join(evidence,'t117-source','tower-box-ruby-collected.json'),
        file:name=>join(output,device+'-'+name+'.json'),
        late:join(evidence,'t322-release',device+'-direct-at-fork.json'),
        last:join(evidence,'t322-release',device+'-packed-at-fork.json')});
      return;
    }
    if(forkLens){
      const {playForkLens}=await import('./browser-fork-lens.mjs');
      await playForkLens({page,touch,entry,load,checkpoint,perform,point,until,click,menu,state,tick,shot,records});
      return;
    }
    if(dirtLens){
      const {playDirtLens}=await import('./browser-dirt-lens.mjs');
      await playDirtLens({page,touch,entry,load,checkpoint,perform,point,until,click,menu,state,tick,shot,records,
        file:name=>join(output,device+'-'+name+'.json')});
      return;
    }
    if(slopePack){
      const {playSlopePack}=await import('./browser-slope-pack.mjs');
      await playSlopePack({page,touch,entry,load,checkpoint,perform,point,until,click,menu,state,tick,shot,records,
        file:name=>join(output,device+'-'+name+'.json')});
      return;
    }
    if(rimCargo){
      const {playRimCargo}=await import('./browser-rim-cargo.mjs');
      await playRimCargo({page,touch,entry,load,checkpoint,perform,point,until,click,menu,state,tick,shot,records,road,
        tool:join(evidence,'t260-final',device+'-screwdriver-in-hand.json')});
      return;
    }
    if(siltRecovery){
      const {playSiltRecovery}=await import('./browser-silt-recovery.mjs');
      await playSiltRecovery({page,touch,entry,load,checkpoint,perform,point,until,click,menu,state,tick,shot,records,
        direct:join(evidence,'t314-release',device+'-direct-fall.json')});
      return;
    }
    if(landingGlass){
      const {playLandingGlass}=await import('./browser-landing-glass.mjs');
      await playLandingGlass({page,touch,entry,load,checkpoint,perform,point,until,click,state,tick,shot,records,
        north:join(evidence,'t312-release',device+'-north-landing.json')});
      return;
    }
    if(millFoot){
      const {playMillFoot}=await import('./browser-mill-foot.mjs');
      await playMillFoot({page,touch,entry,load,checkpoint,perform,road,point,until,click,state,tick,shot,records,
        south:join(evidence,'t311-mill-early',device+'-mill-from-south.json')});
      return;
    }
    if(bothBanks){
      const {playBothBanks}=await import('./browser-both-banks.mjs');
      await playBothBanks({page,touch,entry,load,checkpoint,perform,road,point,until,click,state,tick,shot,records,
        early:join(evidence,'t304-final',device+'-front-open.json'),
        file:name=>join(output,device+'-'+name+'.json')});
      return;
    }
    if(yardEdge){
      const {playYardEdge}=await import('./browser-yard-edge.mjs');
      await playYardEdge({page,touch,entry,load,checkpoint,perform,point,until,click,state,tick,shot,records,finishEnding,
        top:join(evidence,'t304-final',device+'-deck-from-southeast.json')});
      return;
    }
    if(deckSteps){
      const {playDeckSteps}=await import('./browser-deck-steps.mjs');
      await playDeckSteps({page,touch,entry,load,checkpoint,perform,point,until,click,state,tick,shot,records,finishEnding});
      return;
    }
    if(kitchenNeighbors){
      const {playKitchenNeighbors}=await import('./browser-kitchen-neighbors.mjs');
      await playKitchenNeighbors({page,touch,entry,load,checkpoint,perform,point,until,click,press,state,tick,shot,records,menu,
        east:join(evidence,'t300-final',device+'-kitchen-before-pipes.json'),
        file:name=>join(output,device+'-'+name+'.json')});
      return;
    }
    if(kitchenWorn){
      const {playKitchenWorn}=await import('./browser-kitchen-worn.mjs');
      await playKitchenWorn({page,touch,entry,load,checkpoint,perform,point,until,click,press,state,tick,shot,records,menu,
        clockShortcut,watch});
      return;
    }
    if(kitchenPipes){
      const {playKitchenPipes}=await import('./browser-kitchen-pipes.mjs');
      await playKitchenPipes({page,touch,entry,load,checkpoint,perform,point,until,click,press,state,tick,shot,records,menu,finishEnding,
        late:join(evidence,'t296-first',device+'-kitchen-from-hall.json'),
        first:join(output,device+'-kitchen-before-pipes.json')});
      return;
    }
    if(icehouseLight){
      const {playIcehouseLight}=await import('./browser-icehouse-light.mjs');
      await playIcehouseLight({page,touch,entry,load,checkpoint,perform,point,until,click,press,state,tick,shot,records,menu,finishEnding,
        late:join(evidence,'t296-first',device+'-late-icehouse.json'),
        kitchen:join(evidence,'t264-final',device+'-untouched-knife-and-driver.json'),
        returned:join(output,device+'-return-to-wood.json')});
      return;
    }
    if(hallwayReturn){
      const {playHallwayReturn}=await import('./browser-hallway-return.mjs');
      await playHallwayReturn({page,touch,entry,load,checkpoint,perform,point,until,click,state,tick,shot,records,finishEnding});
      return;
    }
    if(backyardViews){
      const {playBackyardViews}=await import('./browser-backyard-views.mjs');
      await playBackyardViews({page,touch,entry,load,checkpoint,perform,point,until,click,state,tick,shot,records,menu,
        clockShortcut,finishEnding});
      return;
    }
    if(ranchCorner){
      const {playRanchCorner}=await import('./browser-ranch-corner.mjs');
      await playRanchCorner({page,touch,entry,load,checkpoint,perform,road,point,until,click,state,tick,shot,records,menu,finishEnding,
        equipped:join(evidence,'t288-accepted',device+'-ranch-return.json')});
      return;
    }
    if(craterSpade){
      const {playCraterSpade}=await import('./browser-crater-spade.mjs');
      await playCraterSpade({page,touch,entry,load,checkpoint,perform,road,point,until,click,press,state,tick,shot,records,menu,finishEnding,
        left:join(output,device+'-crater-spade-left.json'),
        late:join(evidence,'t288-accepted',device+'-last-search.json')});
      return;
    }
    if(shallowCrater){
      const {playShallowCrater}=await import('./browser-shallow-crater.mjs');
      await playShallowCrater({page,touch,entry,load,checkpoint,perform,road,point,until,click,state,tick,shot,records,menu,finishEnding,
        late:join(evidence,'t286-roads',device+'-last-crater.json')});
      return;
    }
    if(towerRoads){
      const {playTowerRoads}=await import('./browser-tower-roads.mjs');
      await playTowerRoads({page,touch,entry,load,checkpoint,perform,road,point,until,click,state,tick,shot,records,menu,finishEnding,
        returning:join(evidence,'t284-final',device+'-tower-path-return.json')});
      return;
    }
    if(towerFrame){
      const {playTowerFrame}=await import('./browser-tower-frame.mjs');
      await playTowerFrame({page,touch,entry,load,checkpoint,perform,prop,point,until,click,state,tick,shot,records,finishEnding,
        late:join(evidence,'t266-final',device+'-early-tower.json')});
      return;
    }
    if(landingCables){
      const {playLandingCables}=await import('./browser-landing-cables.mjs');
      await playLandingCables({page,touch,entry,load,checkpoint,perform,prop,point,until,click,state,tick,shot,records,finishEnding,
        reclimb:join(evidence,'t270-accepted',device+'-early-landing.json')});
      return;
    }
    if(towerRail){
      const {playTowerRail}=await import('./browser-tower-rail.mjs');
      await playTowerRail({page,touch,load,checkpoint,perform,prop,point,until,click,state,tick,shot,records,finishEnding,
        source:beat=>join(evidence,'t272-accepted',device+'-tower_platform-'+beat+'.json')});
      return;
    }
    if(shackRope){
      const {playShackRope}=await import('./browser-shack-rope.mjs');
      await playShackRope({page,touch,entry,load,checkpoint,perform,prop,point,until,click,state,tick,shot,records,
        dark:join(evidence,'t276-final',device+'-bulb-still-dark.json'),
        arrival:join(evidence,'t116-dual-accepted',device+'-shack-entry.json')});
      return;
    }
    if(shackBulb){
      const {playShackBulb}=await import('./browser-shack-bulb.mjs');
      await playShackBulb({page,touch,entry,load,checkpoint,menu,prop,point,until,click,state,tick,shot,records});
      return;
    }
    if(towerGuard){
      const {playTowerGuard}=await import('./browser-tower-guard.mjs');
      await playTowerGuard({page,touch,entry,load,checkpoint,clockShortcut,prop,until,click,state,tick,shot,records});
      return;
    }
    if(towerVoices){
      const {playTowerVoices}=await import('./browser-tower-voices.mjs');
      await playTowerVoices({page,touch,entry,load,checkpoint,file:name=>join(output,device+'-'+name+'.json'),watch,menu,clockShortcut,prop,
        until,click,state,tick,shot,records});
      return;
    }
    const first=await enter();
    if(entryOnly){await checkpoint('shack-entry');return;}
    await runClock(first);
    await checkLegacy();
  }catch(e){await shot('failure');records.push({error:e.message,state:await state()});throw e;}
  finally{await page.close();}

  async function runClock(first){
    const startSeconds=4*3600+58*60+45;
    const expected=s=>startSeconds+(s.turns-first.turns)*15;
    await watch(startSeconds,'first-watch');await checkpoint('shack-entry');await watch(startSeconds);
    assert.match(await inspectWornWatch(),/4:58:45/);await watch(expected(await state()));
    // Wait for the jeep to leave. Calibrate the deadline tests with one
    // full wait and another watch reading, then run the first road.
    for(let beat=2;beat<=6;beat++)await perform('wait',()=>clockShortcut(true),{delta:1});
    await perform('wait',()=>clockShortcut(true),{delta:4});
    await inspectWornWatch();
    for(const {from,dir,to,entrance} of shackPassages){
      const {s}=await perform(dir,()=>prop(from+':passage:'+dir),{to,delta:1});
      assert.equal(s.navigation.arrival?.entrance,entrance);
    }
    await tick(550);await point(411,258);
    const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='se','塔脚东南路标');
    const marker=near.routeMarker;
    await perform('run se',async()=>{
      const b=await page.locator('canvas').boundingBox();
      const x=b.x+(marker.left+marker.width/2)*b.width/480,y=b.y+(marker.top+marker.height/2)*b.height/288;
      if(!touch){
        await page.keyboard.down('Shift');
        try{await page.mouse.click(x,y);}finally{await page.keyboard.up('Shift');}
      }else{
        const session=await page.context().newCDPSession(page);
        try{
          await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x,y}]});
          await page.waitForTimeout(620);
          await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }finally{await session.detach();}
      }
    },{to:'shallow_crater',delta:10});
    await watch(expected(await state()));await checkpoint('shallow-crater-first-arrival');
    for(const [dir,to] of [['se','nw_ranch'],['e','ne_ranch'],['w','nw_ranch'],['s','sw_ranch']]){
      await road(dir,to,{to,delta:20});await watch(expected(await state()));
    }
    await checkpoint('southwest-before-last-road');
    const southwest=join(output,device+'-southwest-before-last-road.json');
    // A full road lasts 20 moves, and the final move is not recorded after death.
    for(const [extra,finalRoom] of [[1,'nw_ranch'],[2,'sw_ranch']]){
      const interruption=await perform('wait',()=>clockShortcut(true),{delta:1});
      assert.equal(interruption.s.desertClock.display,'5:25:00 am');
      if(extra===2)await inspectWornWatch();
      const departure=await state();
      const {s,lines}=await road('n','nw_ranch',{delta:20-extra});
      assert.equal(s.mode,'ending');assert.equal(s.room,finalRoom);
      assert.equal(s.turns,first.turns+124);assert.equal(s.score,departure.score);
      assert.deepEqual(s.inventory,departure.inventory);
      const announcesArrival=lines.some(line=>/西北角|西北隅/.test(line));
      assert.equal(announcesArrival,extra===1,lines.join(' '));
      await finishEnding(s,departure,'road-'+extra);
      await load(southwest);
    }
    // The earliest departure still arrives before the deadline.
    await road('n','nw_ranch',{to:'nw_ranch',delta:20});
    const last=await state();assert.equal(expected(last),5*3600+29*60+45);
    await watch(expected(last),'last-watch');await checkpoint('last-actionable');
    await tick(6500);await watch(expected(last));
    const {s:ended}=await road('e','ne_ranch',{delta:0});
    assert.equal(ended.mode,'ending');assert.equal(ended.room,'nw_ranch');
    assert.equal(ended.score,last.score);assert.deepEqual(ended.inventory,last.inventory);
    await finishEnding(ended,last,'last-minute');
    assert.deepEqual([...flares].sort(),[1,2,3]);
  }
  async function finishEnding(ended,last,label){
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      if(phase==='aboard')await shot(label+'-river-crossing');
      if(touch)await click('#ending-next');else await page.keyboard.press('f');
    }
    const summary=await state();assert.equal(summary.ending.phase,'menu');assert.equal(summary.ending.turns,ended.turns);
    await shot(label+'-ending-restore');await click('#ending-restore');
    await until(s=>!s.ending&&s.room===last.room&&!s.dead,'终局恢复');
    const {s:restored}=await drain();assert.equal(restored.mode,'exploring');
    assert.equal(restored.room,last.room);assert.equal(restored.turns,last.turns);
    await watch(last.desertClock.seconds);
  }
  async function checkLegacy(){
    for(const [file,dir,to,turns] of [[join(evidence,'t108t110-accepted',device+'-bathroom-entry.json'),'s','spare_room',1],
      [join(evidence,'t115a-road-time',device+'-returned-northwest.json'),'e','ne_ranch',20]]){
      const original=await load(file);
      const old=await state();assert.equal(old.desertClock,null);
      const quick=await perform('time',()=>clockShortcut(),{delta:0});
      assert.match(quick.lines.join(' '),/旧存档没有记录沙漠当地时间/);
      assert.match(await inspectWornWatch(),/旧存档没有记录沙漠当地时间/);
      const {s}=await road(dir,to,{to,delta:turns});assert.equal(s.desertClock,null);
      assert.equal(s.score,original.score);await checkpoint('legacy-'+old.room);
    }
  }
}
try{
  for(const touch of [false,true])await play(touch);
  assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({results,errors},null,2));
}catch(e){
  await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,results,errors},null,2));throw e;
}finally{await browser.close();}
