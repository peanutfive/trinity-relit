// Play from the T94 kettle checkpoint, locating the sheet through its actual in-room target.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {pointerCenter} from './browser-islet-route.mjs';
import {VISUAL_SAVE_KEY} from '../save.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_COTTAGE_DIR||join(evidence,'t94-final');
const output=process.env.QA_OUTPUT||join(tmpdir(),'trinity-cottage-wall-map');
const browser=await chromium.launch();
const errors=[],reports=[];
await mkdir(output,{recursive:true});

async function journey(input){
  const touch=input==='touch',file=join(source,input+'-after-cauldron.json');
  const saved=JSON.parse(await readFile(file)).engine.state;
  assert.equal(saved.room,'cottage');assert.equal(saved.itemLoc.skink,'destroyed');
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  const records=[];reports.push({input,file,records});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=()=>page.evaluate(()=>window.advanceTime(120));
  const press=locator=>touch?locator.tap():locator.click();
  const button=id=>press(page.locator(id));
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+b.width*x,y:b.y+b.height*.48}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  async function settle(){
    const lines=[];
    for(let i=0;i<220;i++){
      const s=await state();
      if(s.processing||s.narrative.busy)await tick();
      else if(s.mode==='dialogue'){lines.push(s.dialogue.text);await button('#next');}
      else return {s,lines};
    }
    throw Error('仍在过场或对白中');
  }
  async function waitFor(predicate){
    for(let i=0;i<220;i++){const s=await state();if(!s.processing&&predicate(s))return;await tick();}
    const s=await state();throw Error('未到达预期状态 '+[s.room,s.nearby,s.player.x,s.player.y,s.lastCommand,s.mode].join(' '));
  }
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox();
    const at=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...at);else await page.mouse.click(...at);
  }
  const shot=id=>page.screenshot({path:join(output,input+'-'+id+'.png')});
  async function tap(id){
    const o=(await state()).objects.find(o=>o.id===id);assert.ok(o,id);
    const target=o.kind==='cliff_stone_steps'?[o.x,o.y]:o.pointerShape?pointerCenter(o):[o.x,o.y-5];
    await point(...target);
  }
  const sheet='cottage:map';
  const advance=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  async function approach(){
    await point(183,128);
    await waitFor(s=>!s.navigation.path.length&&Math.hypot(s.player.x-183,s.player.y-128)<10);
    await page.keyboard.down('d');
    try{for(let i=0;i<40&&(await state()).player.x<239;i++)await advance(40);}
    finally{await page.keyboard.up('d');}
    await page.keyboard.down('w');await advance(25);await page.keyboard.up('w');
    assert.equal((await state()).nearby,'墙上地图');
  }
  async function execute(cmd,trigger){
    const before=await state();await trigger();
    await waitFor(s=>s.lastCommand===cmd&&s.turns===before.turns+1);
    const next=await state();assert.equal(next.score,saved.score);assert.deepEqual(next.inventory,before.inventory);
    assert.equal(next.room,'cottage');assert.ok(next.objects.some(o=>o.id===sheet));
    return next;
  }
  async function read(label){
    const before=await state();
    const next=await execute('examine map',touch?()=>tap(sheet):()=>page.keyboard.press('f'));
    assert.equal(next.cottageWallMap.studied,true);assert.ok(next.cottageWallMap.detail);
    assert.equal(next.mode,'dialogue');assert.equal(await page.locator('.chapter-map').isVisible(),false);
    const lines=[];
    for(let i=0;i<15&&!await page.locator('#wall-map-behind').isVisible();i++){
      const s=await state();assert.equal(s.mode,'dialogue');lines.push(s.dialogue.text);await button('#next');
    }
    lines.push((await state()).dialogue.text);assert.ok(await page.locator('#wall-map-take').isVisible());
    const full=lines.join(' ');assert.match(full,/方框|框格|方格|boxes/i);assert.match(full,/箭头|arrows/i);
    await advance(2800);
    const canvas=await page.locator('canvas').boundingBox(),panel=await page.locator('#dialogue').boundingBox();
    const paperBottom=canvas.y+canvas.height*(touch?1:132/288);
    assert.ok(panel.y>=paperBottom-2,'地图下沿不应被对白遮住');
    assert.ok(panel.y+panel.height<=(await page.viewportSize()).height+1,'按钮须在视口内');
    await shot(label);
    assert.equal((await state()).turns,next.turns);
    records.push({label,turn:next.turns,score:next.score,lines,studiedBefore:before.cottageWallMap.studied});
    return full;
  }
  async function branch(cmd,id,reply,label){
    await execute(cmd,()=>button(id));const {s,lines}=await settle();
    assert.match(lines.join(' '),reply);assert.ok(!s.cottageWallMap.detail);assert.equal(s.score,saved.score);
    records.push({label,cmd,turn:s.turns,score:s.score,lines});
  }
  async function studyBeds(){
    const plants=[
      ['herbs',[166,81]],['thyme',[301,166]],['refuse',[414,123]],
    ];
    for(const [noun,position] of plants){
      const before=await state();
      await point(...position);
      await waitFor(s=>s.lastCommand==='examine '+noun && s.mode==='dialogue');
      for(let pageNumber=0;pageNumber<12 && !await page.locator('#garden-smell').isVisible();pageNumber++)
        await button('#next');
      if(!touch && noun==='herbs'){
        // A return to the dialogue's physical controls is also possible by keyboard.
        for(let tabs=0;tabs<24 && !await page.locator('#garden-smell').evaluate(el=>el===document.activeElement);tabs++)
          await page.keyboard.press('Tab');
        assert.ok(await page.locator('#garden-smell').evaluate(el=>el===document.activeElement));
        await page.keyboard.press('f');
      }else await button('#garden-smell');
      await waitFor(s=>s.lastCommand==='smell '+noun);
      await shot('smelling-'+noun);
      const {s,lines}=await settle();
      assert.match(lines.join(' '),({herbs:/酸败/,thyme:/芳香/,refuse:/废弃|杂物|枯茎/})[noun]);
      assert.equal(s.turns,before.turns+2);assert.equal(s.score,before.score);
      assert.deepEqual(s.inventory,before.inventory);
      records.push({label:'smell-'+noun,lines,turn:s.turns});
    }
  }
  async function stepOutside(side='front',onVisit=null){
    const other=side==='front'?'bluff':'herb_garden';
    const entered=await state();
    if(side==='back'&&!entered.cottageDoors.backOpen){
      if(!entered.observed.includes('cottage:back-door')){
        await execute('examine back door',()=>tap('cottage:back-door'));await settle();
      }
      await execute('open back door',()=>tap('cottage:back-door'));await settle();
    }
    for(const to of [other,'cottage']){
      const before=await state();await advance(550);await tap(before.room+':'+side+'-threshold');
      await waitFor(s=>s.room===to&&s.lastCommand==='enter '+side+' door');
      const {s,lines}=await settle();
      assert.equal(s.turns,before.turns+1);assert.equal(s.score,saved.score);
      assert.deepEqual(s.inventory,before.inventory);assert.ok(!s.cottageWallMap.detail);
      records.push({label:other==='bluff'?'known-room':'new-garden',to,turn:s.turns,lines});
      if(to===other && onVisit)await onVisit();
    }
  }
  async function chapterMap(){
    const before=await state();
    if(touch){await menu();await button('#menu-map');}else await page.keyboard.press('m');
    assert.equal((await state()).mode,'map');assert.ok(await page.locator('.chapter-map').isVisible());
    assert.ok(!(await state()).cottageWallMap.detail);await shot('chapter-map');
    if(touch)await button('.chapter-map-close');else await page.keyboard.press('m');
    const now=await state();assert.equal(now.mode,'exploring');
    assert.deepEqual(now.cottageWallMap,before.cottageWallMap);assert.equal(now.turns,before.turns);
    records.push({label:'chapter-map',turn:now.turns,studied:now.cottageWallMap.studied});
  }
  async function reload(){
    const before=await state();await page.reload();await button('#continue-save');
    await waitFor(s=>s.room==='cottage'&&s.turns===before.turns);await settle();
    const now=await state();assert.equal(now.cottageWallMap.studied,true);assert.ok(!now.cottageWallMap.detail);
    assert.equal(now.score,before.score);assert.deepEqual(now.inventory,before.inventory);
    records.push({label:'reload',turn:now.turns,score:now.score});
  }
  try{
    await page.goto(process.env.DEMO_URL||'http://127.0.0.1:8080/2d-demo/');
    await button('#start');await settle();await menu();
    await press(page.getByRole('tab',{name:'探索进度'}));await page.locator('#save-file').setInputFiles(file);
    await waitFor(s=>s.room==='cottage'&&s.turns===saved.turns&&s.mode!=='paused');await settle();
    const entry=await state();assert.equal(entry.cottageWallMap.studied,false);assert.ok(!entry.cottageWallMap.detail);
    if(entry.heldItem)await button('#clear-hand');
    if(process.argv.includes('--herbs')){
      await stepOutside('back',studyBeds);
      return;
    }
    await chapterMap();await shot('wall');
    if(!touch)await approach();
    const first=await read('first-look');
    await settle();assert.ok(!(await state()).cottageWallMap.detail);
    await reload();await stepOutside();if(!touch)await approach();
    const again=await read('second-look');
    assert.notEqual(first,again);assert.match(again,/仍|依旧|还是|still/i);
    assert.doesNotMatch(again,/仓促的涂画|hasty squiggles/i);
    assert.ok(!(await state()).flags.includes('cottage_wall_map_additions'));
    await branch('look behind map','#wall-map-behind',/什么也没有|空无一物|什么都没有|nothing/i,'behind');
    await read('before-taking');await branch('take map','#wall-map-take',/墙|wall/i,'take-refused');
    assert.equal((await state()).turns,saved.turns+7);
    if(touch){
      assert.ok(!saved.visited.includes('herb_garden'));await stepOutside('back');
      const changed=await read('new-marks');assert.match(changed,/仓促的涂画|hasty squiggles/i);
      assert.ok((await state()).flags.includes('cottage_wall_map_additions'));
      await settle();
      const repeat=await read('marks-remembered');assert.doesNotMatch(repeat,/仓促的涂画|hasty squiggles/i);
      await settle();
    }
    await chapterMap();
    const raw=await page.evaluate(k=>localStorage.getItem(k),VISUAL_SAVE_KEY);
    await writeFile(join(output,input+'-studied.json'),raw);await reload();
    assert.equal((await state()).score,saved.score);
    assert.ok((await state()).objects.some(o=>o.id===sheet));
  }catch(e){records.push({failure:e.message,state:await state().catch(()=>null)});await shot('failure').catch(()=>{});throw e;}
  finally{await page.close();}
}
try{
  for(const input of ['desktop','touch'])await journey(input);
  assert.deepEqual(errors,[]);await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
  console.log('PASS '+reports.map(r=>r.input+' '+r.records.length).join(' / '));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
