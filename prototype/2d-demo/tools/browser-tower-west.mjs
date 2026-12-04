import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pointerCenter,walkCoveredPoint} from './browser-islet-route.mjs';
import {exitDistance} from '../world.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const evidence=fileURLToPath(new URL('../../../artifacts/agent-team/evidence/',import.meta.url));
const source=process.env.PLAYED_TOWER || join(evidence,'t117-source/tower-box-ruby-collected.json');
const output=process.env.QA_OUTPUT || join(tmpdir(),'trinity-tower-west');
const url=process.env.DEMO_URL || 'http://127.0.0.1:8080/2d-demo/';
const original=JSON.parse(await readFile(source)).engine.state;
const base='base_of_tower',west='west_of_tower',northwest='nw_of_tower',road='tower_nw_road';
assert.equal(original.room,base);
assert.equal(original.itemLoc.watch,'worn');assert.equal(original.itemLoc.ruby,'inventory');
assert.ok(Number.isInteger(original.counters.desert_clock_arrival_turn));
const routes=[
  [['w',west,'e'],['n',northwest,'s'],['se',base,'nw']],
  [['nw',northwest,'se'],['s',west,'n'],['e',base,'w']],
  [['nw',northwest,'se'],['nw',road,'se'],['se',northwest,'nw'],['se',base,'nw']],
];
// Samples taken from the painted 480 × 288 plates, before the active road ends.
const approaches={
  [base]:{w:[[45,179],[32,184],[16,187]],nw:[[46,143],[31,136],[16,131]]},
  [west]:{e:[[431,157],[466,153]],n:[[240,140],[247,131],[243,120]]},
  [northwest]:{s:[[161,244],[156,274]],se:[[422,221],[461,236]],nw:[[72,104],[40,91]]},
  [road]:{se:[[407,237],[451,256]]},
};
const browser=await chromium.launch();
const reports=[],errors=[];
await mkdir(output,{recursive:true});

async function play(touch){
  const device=touch?'touch':'desktop',records=[];
  reports.push({device,source,records});
  const page=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  page.setDefaultTimeout(5000);
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
  const press=el=>touch?el.tap():el.click();
  const click=selector=>press(page.locator(selector));
  const shot=name=>page.screenshot({path:join(output,device+'-'+name+'.png')});
  async function until(test,reason){
    for(let i=0;i<240;i++){
      const s=await state();if(!s.processing&&test(s))return s;
      await tick(64);
    }
    const {room,mode,player,nearby,turns,lastCommand}=await state();
    throw Error(reason+' '+JSON.stringify({room,mode,player,nearby,turns,lastCommand}));
  }
  async function drain(){
    const lines=[];
    for(let i=0;i<140;i++){
      const s=await until(()=>true,'等待反馈');
      if(s.narrative.busy)await tick(160);
      else if(s.mode==='dialogue'){lines.push(s.dialogue.text);await click('#next');}
      else return lines;
    }
    throw Error('叙事未收起');
  }
  async function menu(){
    if(!touch)return page.keyboard.press('Escape');
    const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[.35,.65].map((x,id)=>({id,x:b.x+x*b.width,y:b.y+b.height*.45}))});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }
  async function progress(){await menu();await press(page.getByRole('tab',{name:'探索进度'}));}
  async function point(x,y){
    const b=await page.locator('canvas').boundingBox(),coords=[b.x+x*b.width/480,b.y+y*b.height/288];
    if(touch)await page.touchscreen.tap(...coords);else await page.mouse.click(...coords);
  }
  async function load(){
    await progress();await page.locator('#save-file').setInputFiles(source);
    await until(s=>s.mode!=='paused'&&s.room===base&&s.turns===original.turns,'塔脚存档');await drain();
    const s=await state();
    assert.equal(s.score,original.score);assert.equal(s.roadrunner.visible,true);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(original.turns-original.counters.desert_clock_arrival_turn)*15);
  }
  async function saveReload(name){
    const before=await state();await progress();await click('#save-now');
    const download=page.waitForEvent('download');await click('#export-save');
    const file=join(output,device+'-'+name+'.json');await(await download).saveAs(file);
    const saved=JSON.parse(await readFile(file)).engine.state;
    assert.deepEqual(saved.itemLoc,original.itemLoc);
    assert.equal(saved.room,before.room);assert.equal(saved.turns,before.turns);
    await page.reload();await click('#continue-save');await until(s=>s.room===saved.room&&s.turns===saved.turns,'恢复中');await drain();
    const after=await state();
    assert.deepEqual(after.roadrunner,before.roadrunner);assert.deepEqual(after.desertClock,before.desertClock);
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    assert.deepEqual([after.player.x,after.player.y],[before.player.x,before.player.y]);
    records.push({save:name,room:saved.room,turns:saved.turns});
  }
  async function map(visited,name){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const opened=await until(s=>s.mode==='map','打开地图');
    assert.equal(opened.map.selected,before.room);assert.equal(opened.map.chapter,'desert');
    const ids=await page.locator('.chapter-map [data-room-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.roomId));
    const edges=await page.locator('.chapter-map [data-from][data-to]').evaluateAll(lines=>lines.map(n=>[n.dataset.from,n.dataset.to].sort().join('|')));
    for(const id of [base,west,northwest,road])assert.equal(ids.includes(id),visited.has(id),id);
    for(const pair of [[base,west],[west,northwest],[base,northwest],[northwest,road]]){
      assert.equal(edges.includes([...pair].sort().join('|')),pair.every(id=>visited.has(id)),pair.join(' ↔ '));
    }
    assert.ok(!edges.includes([northwest,'paved_road_1'].sort().join('|')));
    await shot(name);await click('.chapter-map-close');
    const closed=await state();assert.equal(closed.turns,before.turns);assert.equal(closed.mode,'exploring');
    assert.deepEqual(closed.desertClock,before.desertClock);records.push({map:name,visible:[...visited]});
  }
  async function watch(){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-time');}else await page.keyboard.press('t');
    await until(s=>s.lastCommand==='time'&&s.mode==='dialogue','查看手表');
    const lines=await drain();assert.ok(lines.some(line=>line.includes(before.desertClock.display.split(' ')[0])));
    assert.equal((await state()).turns,before.turns);records.push({time:before.desertClock.display,room:before.room});
  }
  async function walkWithKeys(room,points){
    const input=new Set();
    for(const [x,y] of points){
      for(let i=0;i<65;i++){
        const s=await state();
        if(s.room!==room||s.processing)return [...input];
        const dx=x-s.player.x,dy=y-s.player.y;
        if(Math.hypot(dx,dy)<=3)break;
        const keys=[];
        if(Math.abs(dx)>Math.abs(dy)*.4&&Math.abs(dx)>1)keys.push(dx>0?'d':'a');
        if(Math.abs(dy)>Math.abs(dx)*.4&&Math.abs(dy)>1)keys.push(dy>0?'s':'w');
        input.add(keys.join('+'));
        for(const key of keys)await page.keyboard.down(key);
        try{await tick(32);}finally{for(const key of keys)await page.keyboard.up(key);}
      }
    }
    return [...input];
  }
  async function walk(dir,to,entrance){
    const before=await state();const exit=before.exits.find(e=>e.dir===dir&&e.target===to);
    assert.ok(exit,before.room+' '+dir+' → '+to);await tick(550);
    const [[x,y],...rest]=approaches[before.room][dir];
    if(touch||!await walkCoveredPoint({state,tick,keyboard:page.keyboard},before,x,y))await point(x,y);
    const near=await until(s=>!s.navigation.path.length,'靠近画中的路口');
    assert.equal(near.room,before.room);assert.equal(near.turns,before.turns);
    assert.ok(Math.hypot(near.player.x-x,near.player.y-y)<7,'脚点没有抵达绘制的小路 '+[x,y]);
    let after,input;
    if(touch){
      input='touch';await point(exit.x,exit.y);after=await until(s=>s.room!==before.room,'触屏走出 '+dir);
    }else{
      input=await walkWithKeys(before.room,rest);
      after=await until(s=>s.room!==before.room,'沿绘制道路持键 '+input.join(','));
    }
    assert.equal(after.room,to);assert.equal(after.turns-before.turns,20);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,300);
    assert.equal(after.navigation.arrival?.fromRoom,before.room);assert.equal(after.navigation.arrival?.entrance,entrance);
    assert.ok(after.navigation.arrival.matched);
    assert.ok(after.exits.every(e=>exitDistance(e,after.player)>e.radius),'返程落点落在出口感应范围内');
    assert.ok(after.roadrunner.joined&&after.roadrunner.visible);assert.equal(after.roadrunner.birdRoom,to);
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    await drain();await until(s=>s.art==='loaded'&&s.mode==='exploring','抵达后显示场景');
    records.push({from:before.room,dir,to,entrance,approach:[x,y],input,feet:[after.player.x,after.player.y],moves:[before.turns,after.turns],time:after.desertClock.display});
    await shot(before.room+'-to-'+to);await watch();
  }
  async function inspect(noun,reply,paintedPoint){
    const before=await state(),id=before.room+':'+noun,o=before.objects.find(o=>o.id===id);assert.ok(o,id);
    if(touch)await point(...(paintedPoint||pointerCenter(o)));
    else{
      await point(o.x,o.y);await until(s=>!s.navigation.path.length,'接近 '+id);
      assert.equal((await state()).nearby,o.label);await page.keyboard.press('f');
    }
    const examined=await until(s=>s.lastCommand==='examine '+noun&&s.mode==='dialogue','查 '+id);
    assert.equal(examined.turns,before.turns+1);await shot(before.room+'-'+noun);
    const lines=await drain();assert.match(lines.join(' '),reply);
    records.push({inspect:id,lines});
  }
  try{
    await page.goto(url);await click('#start');await drain();
    for(const [i,route] of routes.entries()){
      await load();const visited=new Set([base]);await map(visited,'departure-map-'+i);
      for(const [dir,to,entrance] of route){
        await walk(dir,to,entrance);visited.add(to);
        if(i===0&&to===west){
          await inspect('tower',/灰色.*地平线/);await inspect('framework',/箱形框架/,[150,76]);await inspect('trail',/土路向南北/);
        }
        if(i===1&&to===northwest){await inspect('road',/路/);await inspect('mountains',/山/);}
        if(i===2&&to===road)await inspect('road',/东南.*西北/);
        const stop=to+'-on-'+dir;
        await saveReload(['forward-','reverse-','pavement-'][i]+stop);await map(visited,'map-'+i+'-'+stop);
      }
    }
  }catch(e){await shot('failure');records.push({failure:e.message,state:await state()});throw e;}finally{await page.close();}
}
try{
  for(const touch of [false,true])await play(touch);assert.deepEqual(errors,[]);
  await writeFile(join(output,'result.json'),JSON.stringify({reports,errors},null,2));
}catch(e){await writeFile(join(output,'failure.json'),JSON.stringify({error:e.message,reports,errors},null,2));throw e;}
finally{await browser.close();}
