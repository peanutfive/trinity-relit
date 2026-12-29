// Real exports only. These points are on the painted ends of the roads, not
// the centre of a marker. Check time against the observed walk and run costs.
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {VISUAL_SAVE_KEY} from '../save.js';

export async function playRanchTrail(ctx){
  const {page,load,state,click,menu,until,tick,records,drain,point,shot,source,original,saveReload,touch,touchSession}=ctx;
  const light=process.argv.includes('--mill-light'),retry=process.argv.includes('--mill-retry');
  const packet=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),VISUAL_SAVE_KEY);
  const checkTime=(a,b,cost)=>{
    assert.equal(b.turns-a.turns,cost);
    assert.equal(b.desertClock.seconds-a.desertClock.seconds,15*cost);
  };
  async function help(pattern,name){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-help');}
    else await page.keyboard.press('h');
    assert.match(await page.locator('#quest').innerText(),pattern);
    await shot(name);
    await click('#close-quest');
    checkTime(before,await state(),0);
  }
  async function road(dir,to,cost,xy,run=false){
    const before=await state();
    if(before.room==='shallow_crater'||before.room==='nw_ranch'&&run){
      // Long roads now stop at the sign until the player confirms the cost.
      const {journeyActions}=await import('./browser-tower-journey.mjs');
      await journeyActions(ctx).label(dir,run?[426,88]:xy,run);
    }else if(run && touch){
      await point(...xy);
      const {routeMarker:m}=await until(s=>s.routeMarker?.exit?.dir===dir&&!s.navigation.path.length,'走近 '+dir);
      assert.match(m.text,/长按赶路/);
      const box=await page.locator('canvas').boundingBox();
      const x=box.x+(m.left+m.width/2)*box.width/480,y=box.y+(m.top+m.height/2)*box.height/288;
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
      await page.waitForTimeout(590);
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      if(run)await page.keyboard.down('Shift');
      try{await point(...xy);}finally{if(run)await page.keyboard.up('Shift');}
    }
    const s=await until(v=>v.room!==before.room||v.turns>before.turns,'沿路走到 '+to);
    assert.equal(s.room,to);assert.equal(s.lastCommand,(run?'run ':'')+dir);
    assert.equal(s.score,before.score);checkTime(before,s,cost);
    assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.navigation.arrival.fromRoom,before.room);assert.ok(s.navigation.arrival.matched);
    const foot=SCENES[to].sourceArrivals[before.room];
    assert.deepEqual([s.player.x,s.player.y,s.navigation.arrival.entrance],[foot.x,foot.y,foot.entrance]);
    const lines=await drain();
    if(to==='nw_ranch')assert.match(lines.join(''),/后院/);
    records.push({from:before.room,command:s.lastCommand,to,turns:s.turns,cost,foot:[foot.x,foot.y]});
    await tick(600);
  }
  await load(source);
  assert.equal(original.itemLoc.lemming,'cage');
  assert.equal(original.itemLoc.splinter==='inventory',light);
  await help(/赶路/,'crater-help');
  await road('se','nw_ranch',20,[446,283]);
  const ranch=await saveReload('ranch-entry');
  if(!light && !retry){
    await road('nw','shallow_crater',20,[8,21]);
    await shot('return');
    await load(ranch);
  }
  await road('e','ne_ranch',10,touch?[430,88]:[477,81],true);
  await road('s','front_yard',1,[266,284]);
  const yard=await saveReload('yard',undefined,{binoculars:'windmill'});
  if(!light && !retry){
    await road('ne','north_reservoir',1,[447,5]);
    await help(/东南/,'north-help');
    await road('se','under_windmill',20,[475,284]);
    await road('nw','north_reservoir',20,[16,5]);
    await road('sw','front_yard',1,[12,282]);
    await load(yard);
  }
  await road('se','south_reservoir',1,[476,279]);
  await help(/短阶/,'south-help');
  await road('ne','under_windmill',10,touch?[435,44]:[466,4],true);
  await help(/干燥/,'mill-help');
  await saveReload('mill',undefined,{binoculars:'windmill'});
  await shot('mill');
  if(!retry&&!light)return;
  await playReservoir(ctx,{road,packet,help,checkTime,light});
}

export async function playReservoir(ctx,{road,packet,help,checkTime,light,lamp}){
  const {page,state,click,menu,until,tick,records,drain,point,shot,touch,saveReload}=ctx;
  const saved=async()=> (await packet()).engine.state;
  async function action(command,to,input,{cost=1,score=0,frame}={}){
    const a=await state();
    await input();
    const b=await until(s=>s.room!==a.room||s.turns>a.turns||s.mode==='dialogue',command);
    assert.equal(b.lastCommand,command);assert.equal(b.room,to);
    assert.equal(b.score,a.score+score);checkTime(a,b,cost);
    if(frame){
      await until(s=>s.narrative.currentEvent==='ranch_fall'&&s.narrative.elapsed>=1.12,frame);
      assert.equal(await page.locator('#dialogue').isVisible(),false);
      await shot(frame);
      await until(s=>!s.narrative.busy && s.mode==='dialogue','落水反馈');
      await shot('sunk');
    }
    const lines=await drain();
    if(frame||to==='windmill')assert.ok(lines.length<=2,lines.join('/'));
    records.push({from:a.room,to,command,cost,score:b.score,turns:b.turns,lines});
    return lines.join(' ');
  }
  async function reopen(){
    const before=await packet();
    await page.reload();await click('#continue-save');
    await until(s=>s.room===before.engine.state.room&&s.turns===before.engine.state.turns,'续玩');await drain();
    const now=await packet();
    assert.deepEqual(now.bankDeparture,before.bankDeparture);
    assert.deepEqual(now.engine.state.itemLoc,before.engine.state.itemLoc);
    records.push({reopened:now.engine.state.room,turns:now.engine.state.turns});
  }
  async function rewind(origin,label){
    await menu();
    const tab=page.getByRole('tab',{name:'探索进度'});if(touch)await tab.tap();else await tab.click();
    assert.equal(await page.locator('#return-to-portal').innerText(),label);
    page.once('dialog',d=>d.accept());
    await click('#return-to-portal');
    await until(s=>s.mode!=='paused'&&s.room===origin.room&&s.turns===origin.turns,'确认重试');
    await drain();
    const snap=await packet(),back=snap.engine.state;
    assert.equal(snap.bankDeparture,undefined);
    for(const k of ['turns','itemLoc','score','flags','counters'])assert.deepEqual(back[k],origin[k],k);
    records.push({retry:label,room:back.room,turns:back.turns});await shot('retried');
  }
  const before=await saved();
  if(light){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const bag=page.getByRole('button',{name:/^鸟笼/});
    if(touch)await bag.tap();else await bag.click();
    await action('drop cage','under_windmill',()=>touch?click('#put-down'):page.keyboard.press('g'));
    assert.equal((await saved()).itemLoc.cage,'under_windmill');
    await shot('cage-on-bank');
  }
  if(lamp)await lamp();
  const origin=await saved();
  const listen=await action('u','windmill',()=>point(272,118));
  assert.equal((listen.match(/吱呀/g)||[]).length,1);
  assert.deepEqual((await packet()).bankDeparture.engine.state.itemLoc,origin.itemLoc);
  await reopen();
  await shot('before-collapse');
  const lost=await action('take binoculars','reservoir',()=>point(174,110),{cost:0,frame:'collapse'});
  assert.match(lost,/咔嚓.*沉入水底/);
  assert.equal(lost.includes('旅鼠淹死'),!light);
  const wet=await saved();
  for(const [id,location] of Object.entries(origin.itemLoc)){
    if(id==='lemming'&&!light)continue;
    const sinks=location==='inventory'||location==='windmill';
    assert.equal(wet.itemLoc[id],sinks?'underwater':location,id);
  }
  assert.equal(wet.itemLoc.lemming,light?'cage':'destroyed');
  if(!light)assert.equal(wet.itemLoc.dead_lemming,'cage');
  await reopen();
  const dive=async()=>{
    const {player}=await state();
    await action('d','underwater',()=>touch?point(player.x,player.y):page.keyboard.press('f'));
  };
  await dive();
  const submerged=await state();
  assert.equal(submerged.objects.some(o=>o.itemId==='binoculars'),light);
  await shot('bottom');await reopen();
  if(light){
    await action('take binoculars','underwater',()=>point(320,161),{score:1});
    assert.equal((await saved()).itemLoc.binoculars,'inventory');
    await point(356,182);await until(s=>!s.navigation.path.length,'游离散物');
  }else await help(/回到登梯前/,'dark-help');
  const {player}=await state();
  await action('u','reservoir',()=>!touch?page.keyboard.press('f'):light?point(player.x,player.y):click('#surface-water'));
  await action('s','edge_reservoir',()=>point(236,220));
  await action('d','south_reservoir',()=>point(235,223));
  await reopen();
  const south=await saved();
  assert.equal(south.itemLoc.binoculars,light?'inventory':'underwater');
  await shot('south-return');
  if(lamp)return;
  if(light){
    await road('ne','under_windmill',20,[466,4]);
    const cage=(await state()).objects.find(o=>o.id==='cottage:cage');
    assert.ok(cage);
    await action('take cage','under_windmill',()=>point(cage.x,cage.y-5));
    const got=await saved();
    assert.equal(got.itemLoc.cage,'inventory');assert.equal(got.itemLoc.lemming,'cage');
    assert.equal(got.itemLoc.binoculars,'inventory');assert.equal(got.score,before.score+1);
    assert.equal(got.itemLoc.splinter,'underwater');
    await shot('recovered');
    await saveReload('recovered',undefined,{},got);
  }else{
    await rewind(origin,'回到登梯前');
    await road('sw','south_reservoir',20,[54,283]);
    await action('u','edge_reservoir',()=>point(235,115));
    const ledge=await saved();
    const jump=await action('n','reservoir',()=>point(233,129));
    assert.match(jump,/旅鼠淹死/);
    assert.doesNotMatch(jump,/沉入水底/);
    await reopen();await rewind(ledge,'回到入水前');
    await saveReload('ledge-safe',undefined,{},ledge);
  }
}
