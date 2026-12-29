import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {roadSprint} from './browser-yard-route.mjs';

const shed='tower_roadside_shed',fork='tower_far_south_highway',dirt='southern_dirt_road';
const hills='southern_foothills',flat='highway_eastern_desert';

// Late saves carry the screwdriver, the earlier route deliberately leaves
// the ranch out. Each replay loads the player's own export from that route.
export async function playTrack(ctx,route){
  const {page,state,point,touch,touchSession,act,mark,saved,help,shot,until,load,tick}=ctx;
  const sprint=roadSprint(ctx);
  async function sign(dir,match){
    const s=await until(s=>s.routeMarker?.exit?.dir===dir&&!s.navigation.path.length,'路牌 '+dir);
    assert.match(s.routeMarker.text,match);
    assert.doesNotMatch(s.routeMarker.text,/undefined|null|NaN/);
    const m=s.routeMarker;
    assert.ok(m.left>=6 && m.top>=6 && m.left+m.width<=474 && m.top+m.height<=282);
    const tracks=s.objects.find(o=>o.id===s.room+':dirt-road')?.pointerShape?.points;
    if(tracks?.length){
      const xs=tracks.map(p=>p[0]),ys=tracks.map(p=>p[1]);
      assert.ok(m.left>Math.max(...xs)||m.left+m.width<Math.min(...xs)||
        m.top>Math.max(...ys)||m.top+m.height<Math.min(...ys),'路牌遮挡可观察的车辙 '+s.room+' '+dir);
    }
    if(touch){
      const scale=(await page.locator('canvas').boundingBox()).width/480;
      assert.ok(m.fontSize*scale>=12 && m.height*scale>=24,'触屏路牌应清晰、可按');
    }
    return s.routeMarker;
  }
  const follow=(x,y)=>async()=>{
    if(!touch){
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
    }else{
      const b=await page.locator('canvas').boundingBox();
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{
        x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:0}]});
      await page.waitForTimeout(620);
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
  };
  const inspect=async()=>{
    await act('examine road',[166,190],dirt);
    assert.match(await page.locator('#hint').innerText(),/沿土路走/);
    await shot('track');
  };
  const crossing='tower_desert_crossroads',south='tower_southern_desert',wall='desert_blockhouse';
  if(route.startsWith('--track-watch-')){
    const {watchSentries}=await import('./browser-sentries.mjs');
    return watchSentries(ctx,route);
  }
  if(route.startsWith('--track-bill-')){
    const {relayKey}=await import('./browser-road-bill.mjs');
    return relayKey(ctx,route);
  }
  if(route.startsWith('--track-pool-')){
    const {playPool}=await import('./browser-pool.mjs');
    return playPool(ctx,route);
  }
  if(route.startsWith('--track-vault-')){
    const {playVault}=await import('./browser-vault.mjs');
    return playVault(ctx,route);
  }
  if(route.startsWith('--track-clock-')){
    const {playClockRoad}=await import('./browser-clock-road.mjs');
    return playClockRoad(ctx,route);
  }
  if(route.startsWith('--track-shore-')){
    const {playShoreKey}=await import('./browser-shore-key.mjs');
    return playShoreKey(ctx,route);
  }
  if(route==='--track-saved-light'){
    const {playSavedLight}=await import('./browser-saved-light.mjs');
    return playSavedLight(ctx);
  }
  if(route.startsWith('--track-glass-')){
    const {playGlassGround}=await import('./browser-glass-ground.mjs');
    return playGlassGround(ctx,route);
  }
  if(route.startsWith('--track-lid-')){
    const {playLid}=await import('./browser-tower-lid.mjs');
    return playLid(ctx,route);
  }
  if(route.startsWith('--track-tool-')){
    const {playTowerTool}=await import('./browser-tower-tool.mjs');
    return playTowerTool(ctx,route);
  }
  if(route.startsWith('--track-bench-')){
    const {playYardRoute}=await import('./browser-yard-route.mjs');
    return playYardRoute(ctx,route);
  }
  if(route.startsWith('--track-ground-')){
    const {playGroundRoute}=await import('./browser-ground-route.mjs');
    return playGroundRoute(ctx,route);
  }
  if(route.startsWith('--track-offer-')){
    const {playTowerOffer}=await import('./browser-tower-offer.mjs');
    return playTowerOffer(ctx,route);
  }
  if(route.startsWith('--track-detail-')){
    const {playCaseDetail}=await import('./browser-case-detail.mjs');
    return playCaseDetail(ctx,route);
  }
  if(route.startsWith('--track-rungs-')){
    const {playRungs}=await import('./browser-tower-rungs.mjs');
    return playRungs(ctx,route);
  }
  if(route.startsWith('--track-ring-') || route.startsWith('--track-still-') || route.startsWith('--track-dawn-') || route.startsWith('--track-west-') || ['--track-washes','--track-east-shoulder','--track-road-forks','--track-south-loop','--track-south-bank'].includes(route)){
    const {playWashes}=await import('./browser-washes.mjs');
    return playWashes({...ctx,sign,sprint,follow},route);
  }
  if(['--track-foothill','--track-eastward','--track-north-slope'].includes(route)){
    const {playFoothill}=await import('./browser-foothill.mjs');
    return playFoothill({...ctx,sign,sprint,follow},route);
  }
  if(['--track-north','--track-east','--track-ridge','--track-spurs','--track-bearing','--track-rise'].includes(route)){
    const {playFlats}=await import('./browser-flats.mjs');
    return playFlats({...ctx,sign,sprint,follow},route);
  }
  if(['--track-beacon','--track-cut','--track-loop','--track-frame'].includes(route)){
    const {playBypass}=await import('./browser-tower-bypass.mjs');
    return playBypass({...ctx,sign,sprint,follow},route);
  }
  if(['--track-shoulder','--track-dunes','--track-retreat','--track-lights','--track-risk','--track-driver','--track-portrait'].includes(route)){
    const {playLights}=await import('./browser-road-lights.mjs');
    return playLights({...ctx,sign,sprint,follow},route);
  }
  if(route==='--track-spur'){
    await act('examine dirt road',[154,122],crossing);
    await sprint('nw',[92,101],south);
    await sign('se',/十字路口.*15秒/);
    await help(/东南.*十字路口.*15秒/,'short');
    const arrival=await mark('short-road');
    await act('examine dirt road',[332,183],south);
    await act('examine tower',[424,64],south);
    await act('se',[456,247],crossing);
    await mark('home');
    await act('examine dirt road',[154,122],crossing);
    await load(arrival);
    await point(421,174);
    await sign('e',/十字路口.*赶路也来不及/);
    await shot('long-road');
    return;
  }
  if(route==='--track-wall'){
    await act('run n',follow(244,109),south,{cost:10});
    assert.equal((await state()).roadrunner.visible,true);
    await sign('s',/碉堡外.*赶路也来不及/);
    await help(/两条路都得绕远/,'over-sand');
    await mark('north');
    await load();
    await help(/西北.*15秒.*两分半/,'corner');
    await point(36,161);
    await sign('nw',/15秒.*来不及折返/);
    await shot('wall-turn');
    await act('nw',[21,136],south);
    await sign('se',/碉堡外.*赶路也来不及/);
    await help(/走鹃.*没跟上来.*绕远/,'missing');
    const away=await mark('separated');
    for(const [i,[what,point]] of [['dirt road',[332,183]],['tower',[424,65]],['mountains',[325,68]]].entries()){
      await act('examine '+what,point,south);
      assert.equal((await state()).roadrunner.visible,i===2);
    }
    await mark('reunited');
    await load(away,{birdVisible:false});
    await point(456,247);
    await until(s=>s.lastCommand==='se','东南长路');
    await ctx.drain();
    const end=await until(s=>s.mode==='ending','绕远超时');
    assert.equal(end.lastCommand,'se');assert.equal(end.desertClock.seconds,19785);
    assert.equal(await page.locator('#ending-portal').textContent(),'回到十字路口');
    await shot('too-late');
    return;
  }
  if(route==='--track-crossing'){
    const bend='tower_crossroads_highway',cross='tower_desert_crossroads',wall='desert_blockhouse';
    await sprint('n',[212,147],fork);
    await help(/左上方/,'fork');
    await sprint('nw',[89,136],bend);
    await help(/十字路口/,'bend');
    await sprint('nw',[150,147],cross);
    await help(/碉堡/,'cross');
    const junction=await mark('crossroads');
    await sprint('se',[414,231],bend);
    await sprint('se',[375,241],fork);
    await mark('back');
    await load(junction);
    await sprint('sw',[57,218],wall);
    assert.ok((await saved()).flags.includes('runner_perched_on_shepherd'));
    await shot('shepherd');
    await help(/呼吸声/,'wall');
    const wallSave=await mark('wall');
    const wallPacket=JSON.parse(await readFile(wallSave,'utf8'));
    const origin=wallPacket.encounterDeparture.engine.state;
    assert.equal(origin.room,cross);
    assert.ok(wallPacket.portalDeparture);
    await help(/多看一眼.*回到十字路口/,'warning');
    await point(140,158);
    await until(s=>s.lastCommand==='examine dog','惊醒');
    await ctx.drain();
    await until(s=>s.mode==='ending','牧羊犬惊醒');
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);await ctx.click('#ending-next');
    }
    assert.equal(await page.locator('#ending-portal').innerText(),'回到十字路口');
    await shot('captured');page.once('dialog',d=>d.accept());
    await ctx.click('#ending-portal');
    await until(s=>s.room===cross && s.turns===origin.turns,'回到十字路口');
    await ctx.drain();await tick(550);
    const replay=await saved();
    for(const key of ['itemLoc','flags','counters','score','turns'])assert.deepEqual(replay[key],origin[key]);
    const restored=await mark('retry');
    const after=JSON.parse(await readFile(restored,'utf8'));
    assert.equal(after.encounterDeparture,undefined);
    assert.deepEqual(after.portalDeparture,wallPacket.portalDeparture);
    await sprint('sw',[57,218],wall);
    await sprint('ne',[364,137],cross);
    await mark('recalled');
    await load(junction);
    await act('sw',[8,242],wall,{cost:20});
    assert.ok(!(await state()).objects.some(o=>o.id===wall+':dog'));
    await help(/没有动静/,'empty');
    await shot('empty-wall');
    await mark('empty');
    return;
  }
  if(route==='--track-shed'){
    await help(/正东/,'around');
    await point(439,167);
    await sign('e',/15秒.*来不及折返/);
    await shot('east');
    await act('e',touch?[475,180]:'f',dirt);
    await sign('w',/赶路也来不及/);
    await help(/绕远.*来不及/,'late');
    await mark('late');
    await inspect();
    assert.match(await page.locator('#hint').innerText(),/赶路也来不及/);
    await act('examine tower',[24,99],dirt);
    await sign('nw',/赶路也来不及/);
    await shot('ridge');
    const before=await state();
    await point(35,120);
    await until(s=>s.lastCommand==='nw','走上长路');
    await ctx.drain();
    const end=await until(s=>s.mode==='ending','沙漠截止');
    assert.equal(end.room,dirt);assert.equal(end.lastCommand,'nw');
    assert.equal(end.desertClock.seconds,19785);assert.equal(end.score,before.score);
    await shot('deadline');
    return;
  }
  if(route==='--track-fork'){
    await sprint('se',[425,205],dirt);
    await help(/公路岔口/,'return');
    const fromFork=await mark('from-fork');
    await inspect();
    assert.match(await page.locator('#hint').innerText(),/15秒/);
    await act('nw',touch?[107,156]:'f',fork);
    await mark('returned');
    await load(fromFork);
    await act('w',[8,161],fork);
    await mark('west');
    assert.equal((await saved()).itemLoc.screwdriver,'inventory');
    return;
  }
  await sprint('w',[37,156],'south_of_tower');
  await sprint('s',[240,239],'tower_south_highway');
  await sprint('s',[99,241],fork);
  if(route==='--track-return'){
    await sprint('s',[230,241],shed);
    await mark('early-shed');
    await act('e',[477,180],dirt);
    await inspect();
    const tracked=await mark('long');
    await act('run nw',follow(110,157),shed,{cost:20});
    await mark('fast');
    await load(tracked);
    await act('w',[8,165],shed,{cost:30});
    await mark('slow');
    return;
  }
  await sprint('se',[425,205],dirt);
  const sand=await mark('before-hills');
  await sprint('e',[424,173],hills,20);
  await sign('w',/去向不定/);
  await shot('uncertain');
  await mark('hills');
  await help(/碎石坡/,'slope');
  await act('examine foothills',[360,136],hills,{choice:'#foothills-climb'});
  await act('climb foothills',async()=>{
    await ctx.click('#foothills-climb');
    await until(s=>s.lastCommand==='climb foothills' && s.mode==='dialogue','碎石坡');
    await tick(485);
    await shot('scree');
  },hills);
  await sprint('sw',[134,237],dirt,20);
  await act('nw',[36,120],fork);
  await mark('from-hills');
  await load(sand);
  const before=await state();
  await point(238,119);
  await sign('n',/7分30秒|5分/);
  assert.equal((await state()).room,dirt);
  assert.equal((await state()).turns,before.turns);
  await shot('horizon');
  await sprint('n',[234,156],flat,20);
  await shot('beacon');
  await help(/塔光/,'flat');
  await act('examine tower',[79,101],flat);
  await mark('flat');
  await sprint('s',[239,236],dirt,20);
  await act('w',[9,164],fork);
  await mark('from-flat');
  assert.equal((await saved()).itemLoc.skink,'pocket');
}
