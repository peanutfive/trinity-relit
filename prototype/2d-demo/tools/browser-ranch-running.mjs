import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';

const bank='south_reservoir',corner='se_ranch',flat='highway_eastern_desert';

export async function playRanchRunning({load,saveReload,state,evidence,device,point,until,page,tick,click,records,drain,watch,shot,touchSession,walkWithKeys,walk,approaches,source,map,inspect}){
  const mobile=device==='touch';
  const bankFile=join(evidence,'t149-reservoir-accepted',device+'-south-bank-from-corner.json');
  const cornerFile=join(evidence,'t148-southeast-first',device+'-southeast-before-trails.json');
  async function touchLabel(marker,action){
    const box=await page.locator('canvas').boundingBox();
    const x=box.x+(marker.left+marker.width/2)*box.width/480;
    const y=box.y+(marker.top+marker.height/2)*box.height/288;
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x,y}]});
    if(action!=='walk')await page.waitForTimeout(620);
    if(action==='pause'){
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x,y},{id:1,x:x+10,y:y+16}]});
    }
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function markerAt(dir,approach,runnable=true){
    await tick(550);
    if((await state()).routeMarker?.exit?.dir!==dir){
      await point(...approach);
      await until(s=>!s.navigation.path.length,'到达有路标的地面');
    }
    const marker=(await state()).routeMarker;
    assert.equal(marker?.exit?.dir,dir);
    if(mobile)assert.equal(marker.text.includes('长按赶路'),runnable);
    return marker;
  }
  async function cross(dir,target,entrance,foot,cost,run,approach,keys){
    const before=await state();
    const marker=await markerAt(dir,approach);
    if(mobile){
      await touchLabel(marker,run?'run':'walk');
    }else{
      if(run)await page.keyboard.down('Shift');
      const guided=Array.isArray(keys[0]);
      if(!guided)for(const key of keys)await page.keyboard.down(key);
      try{
        if(guided)await walkWithKeys(before.room,keys);
        await until(s=>s.room!==before.room,'持键越过路口 '+dir);}
      finally{
        if(!guided)for(const key of keys)await page.keyboard.up(key);
        if(run)await page.keyboard.up('Shift');
      }
    }
    const s=await until(v=>v.room!==before.room,'抵达 '+target);
    const command=(run?'run ':'')+dir;
    assert.ok([target].flat().includes(s.room),s.room+' 应为 '+[target].flat().join('/'));assert.equal(s.lastCommand,command);
    assert.equal(s.turns-before.turns,cost);assert.equal(s.desertClock.seconds-before.desertClock.seconds,cost*15);
    const expectedEntrance=typeof entrance==='string'?entrance:entrance[s.room];
    assert.equal(s.navigation.arrival.fromRoom,before.room);assert.equal(s.navigation.arrival.entrance,expectedEntrance);
    const expectedFoot=Array.isArray(foot)?foot:foot[s.room];
    assert.deepEqual([s.player.x,s.player.y],expectedFoot);assert.equal(s.score,before.score);
    assert.deepEqual(s.inventory,before.inventory);assert.ok(s.roadrunner.visible);assert.equal(s.roadrunner.birdRoom,s.room);
    await drain();await watch();
    records.push({command,from:before.room,to:s.room,delta:cost,turns:s.turns,time:s.desertClock.display,entrance:expectedEntrance,foot:expectedFoot});
  }
  if(process.argv.includes('--junction-west')||process.argv.includes('--junction-north')){
    const {playJunctionWest,playJunctionNorth}=await import('./browser-junction-west.mjs');
    const play=process.argv.includes('--junction-north')?playJunctionNorth:playJunctionWest;
    return play({cross,load,walk,saveReload,approaches,source,state,records,map,inspect});
  }
  if(process.argv.includes('--eastern-flat-north')){
    const {playEasternFlatNorth}=await import('./browser-eastern-flat-north.mjs');
    return playEasternFlatNorth({cross,load,saveReload,state,source,map,walk,approaches,device,evidence});
  }
  if(process.argv.includes('--dirt-ridge')){
    const {playDirtRidge}=await import('./browser-dirt-ridge.mjs');
    return playDirtRidge({cross,load,saveReload,state,source,map,shot});
  }
  if(process.argv.includes('--southern-ridge-fork')){
    const {playSouthernRidgeFork}=await import('./browser-southern-ridge-fork.mjs');
    return playSouthernRidgeFork({cross,load,saveReload,state,walk,approaches,source,records,map,shot});
  }
  if(process.argv.includes('--western-ranch-ridge')){
    const {playWesternRanchRidge}=await import('./browser-western-ranch-ridge.mjs');
    return playWesternRanchRidge({cross,load,saveReload,state,walk,approaches,source,records,map});
  }
  if(process.argv.includes('--ridge-running')){
    const {playRidgeRunning}=await import('./browser-ridge-running.mjs');
    return playRidgeRunning({load,cross,markerAt,walk,approaches,device,saveReload,evidence,shot,records});
  }
  if(process.argv.includes('--foothill-ridge')||process.argv.includes('--southern-ridge-branch')){
    const {playFoothillRidge}=await import('./browser-foothill-ridge.mjs');
    return playFoothillRidge({cross,load,saveReload,state,walk,approaches,source,records,evidence,device,map,inspect});
  }
  if(process.argv.includes('--western-ranch-running')||process.argv.includes('--crater-running')){
    const {playWesternTrails}=await import('./browser-western-ranch-running.mjs');
    await playWesternTrails({cross,load,saveReload,state,evidence,device,shot});
    if(process.argv.includes('--crater-running')){
      await load(join(evidence,'t146-ranch-flats-accepted',device+'-desert-from-ranch-w.json'));
      const candidates=(await state()).exits.find(e=>e.dir==='n').possibleTargets;
      assert.deepEqual(new Set(candidates),new Set(['shallow_crater','sw_ranch']));
      await cross('n',candidates,'s',{shallow_crater:[237,241],sw_ranch:[219,244]},20,true,
        [239,146],[[238,134],[237,118]]);
    }
    return;
  }
  await load(bankFile);
  const start=await state(),marker=await markerAt('w',[55,167]);
  await shot('south-bank-west-marker');
  if(mobile)await touchLabel(marker,'pause');
  else{
    await page.keyboard.down('Shift');await page.keyboard.press('Escape');await page.keyboard.up('Shift');
  }
  const paused=await until(s=>s.mode==='paused','取消未提交的赶路');
  assert.equal(paused.room,start.room);assert.equal(paused.turns,start.turns);
  await click('#tab-controls');await click('#menu-map');
  await until(s=>s.mode==='map','暂停后开启地图');await click('.chapter-map-close');
  const closed=await state();if(closed.mode==='paused')await click('#resume');
  await until(s=>s.mode==='exploring','从地图恢复探索');await tick(550);
  assert.equal((await state()).turns,start.turns);
  records.push({cancelledInput:mobile?'长按后双指暂停':'Shift 按下后暂停',turns:start.turns});
  await cross('w',corner,'e',[419,136],20,false,[55,167],['a']);
  await load(bankFile);
  await cross('w',corner,'e',[419,136],10,true,[55,167],['a']);
  await load(cornerFile);
  await cross('sw',flat,'ne',[364,148],10,true,[47,254],['a','s']);
  const checkpoint=await saveReload('flat-after-running',undefined,{binoculars:'windmill'});
  const saved=JSON.parse(await readFile(checkpoint,'utf8')).engine.state;
  assert.equal(saved.chapter,'desert');assert.equal(saved.counters.eastern_highway_desert_origin,9);
  await cross('ne',corner,'sw',[58,246],20,true,[372,142],['w','d']);
  const returned=await saveReload('returned-to-southeast-running',undefined,{binoculars:'windmill'});
  assert.equal(JSON.parse(await readFile(returned,'utf8')).engine.state.chapter,'ranch');
  await shot('returned-to-southeast');
}
