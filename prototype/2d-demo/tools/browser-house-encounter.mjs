// Begin with T439/T442's unmodified player exports. Only use the public
// controls for gameplay; read the persisted state to compare occupations.
import assert from 'node:assert/strict';
import {VISUAL_SAVE_KEY} from '../save.js';

export async function playRanchHouse(ctx,route){
  const {page,state,load,click,menu,until,tick,records,drain,point,shot,source,original,saveReload,touch,touchSession}=ctx;
  const packet=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),VISUAL_SAVE_KEY);
  const saved=async()=> (await packet()).engine.state;
  const key=k=>page.keyboard.press(k);
  const mark=async name=>saveReload(name,undefined,{},await saved());
  const choose=async re=>{
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await key('i');
    const item=page.getByRole('button',{name:re});
    if(touch)await item.tap();else await item.click();
  };
  async function help(re,name){
    const a=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-help');}else await key('h');
    assert.match(await page.locator('#quest').innerText(),re);
    await shot(name);await click('#close-quest');assert.equal((await state()).turns,a.turns);
  }
  async function act(command,input,to,{cost=1,score=0,frame,choice}={}){
    const a=await state();
    if(Array.isArray(input))await point(...input);
    else if(typeof input==='function')await input();
    else if(input.startsWith('#'))await click(input);
    else await key(input);
    const b=await until(s=>s.room!==a.room||s.turns!==a.turns||s.lastCommand!==a.lastCommand||s.mode==='ending',command);
    assert.equal(b.lastCommand,command);
    assert.equal(b.room,to);
    assert.equal(b.turns-a.turns,cost,command);
    assert.equal(b.score-a.score,score,command);
    assert.equal(b.desertClock.seconds-a.desertClock.seconds,cost*15);
    if(b.room!==a.room){
      assert.equal(b.navigation.arrival.fromRoom,a.room);assert.ok(b.navigation.arrival.matched);
    }
    if(frame){
      const [event,elapsed,label]=frame;
      await until(s=>s.narrative.currentEvent===event&&s.narrative.elapsed>=elapsed,label);
      if(event!=='ranch_focus')assert.equal(await page.locator('#dialogue').isVisible(),false,label);
      await shot(label);
    }
    let lines;
    if(choice){
      await until(s=>s.mode==='dialogue'&&!s.narrative.busy,'等待 '+choice);
      const beforeChoice=[];
      while(!(await page.locator(choice).isVisible())&&beforeChoice.length<6){
        beforeChoice.push((await state()).dialogue.text);await click('#next');
      }
      assert.ok(await page.locator(choice).isVisible(),choice);
      lines=[...beforeChoice,(await state()).dialogue.text];
    }else{
      lines=await drain();await tick(540);
    }
    records.push({from:a.room,to,command,turns:b.turns,score:b.score,lines});
    return lines;
  }
  const deck='front_deck',yard='front_yard',se='se_room',hall='hallway',assembly='assembly_room';
  const waitingForBird=original.counters.runner_leaves_dog>original.turns && original.room==='crossroads_southern_desert';
  if(route.startsWith('--track-vigil-')){
    const {playVigil}=await import('./browser-islet-vigil.mjs');
    return playVigil({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-attention-')){
    const {playAttention}=await import('./browser-islet-attention.mjs');
    return playAttention({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-sun-')){
    const {playSun}=await import('./browser-river-sun.mjs');
    return playSun({...ctx,mark,saved},route);
  }
  if(route.startsWith('--track-island-ruby-')){
    const {playIslandRuby}=await import('./browser-islet-ruby.mjs');
    return playIslandRuby({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-shadow-')){
    const {playShadow}=await import('./browser-islet-shadow.mjs');
    return playShadow({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-floor-')){
    const {playFloor}=await import('./browser-shack-floor.mjs');
    return playFloor({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-outbound-')){
    const {playOutbound}=await import('./browser-islet-parcel.mjs');
    return playOutbound({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-parcel-')){
    const {playParcel}=await import('./browser-islet-parcel.mjs');
    return playParcel({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-stair-')){
    const {playStairs}=await import('./browser-stair-fork.mjs');
    return playStairs({...ctx,mark},route);
  }
  if(route.startsWith('--track-paper-')){
    const {playPaperDoor}=await import('./browser-paper-door.mjs');
    return playPaperDoor({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-east-')){
    const {playEastDoor}=await import('./browser-east-door.mjs');
    return playEastDoor({...ctx,act,mark,saved},route);
  }
  if(route.startsWith('--track-shack-')){
    const {playFixture}=await import('./browser-shack-fixture.mjs');
    return playFixture({...ctx,act,mark,saved},route);
  }
  if(route.startsWith('--track-leaf-')){
    const {playLeaves}=await import('./browser-leaves.mjs');
    return playLeaves({...ctx,act,mark,choose,saved},route);
  }
  await load(source,waitingForBird?{birdVisible:false}:undefined);
  if(route.startsWith('--track-protect-')){
    const {playProtectedPages}=await import('./browser-protected-pages.mjs');
    return playProtectedPages({...ctx,act,mark,choose,saved},route);
  }
  if(route.startsWith('--track-page-')){
    const {playBirdPages}=await import('./browser-bird-pages.mjs');
    return playBirdPages({...ctx,act,mark,choose,saved},route);
  }
  if(route==='--track-handful-pack'){
    const {playRepack}=await import('./browser-repack.mjs');
    return playRepack({...ctx,act,mark,saved});
  }
  if(route==='--track-handful-full'){
    const {playHandful}=await import('./browser-handful.mjs');
    return playHandful({...ctx,act,mark,choose,saved,help},route);
  }
  if(route.startsWith('--track-')){
    const {playTrack}=await import('./browser-southern-track.mjs');
    return playTrack({...ctx,act,mark,choose,saved,help},route);
  }
  if(route.startsWith('--yard-')){
    const {playYardRoute}=await import('./browser-yard-route.mjs');
    return playYardRoute({...ctx,act,mark,choose,saved,help},route);
  }
  if(route==='--house-north'){
    assert.equal(original.itemLoc.screwdriver,'inventory');
    assert.equal(original.itemLoc.lemming,'destroyed');
    const nw='nw_room',spare='spare_room',bath='bathroom';
    await act('w',[31,131],nw);
    await help(/窗子/,'north-window');
    const room=await act('n',[223,23],spare);
    assert.match(room.join(''),/北、东、南/);
    await help(/折痕/,'paper-hint');
    for(const [action,cmd] of [['behind','look behind map'],['under','look under map'],['take','take map']]){
      const choice='#ranch-map-'+action;
      const detail=await act('examine map',[321,30],spare,{choice});
      assert.match(detail.at(-1),/地图/);
      await tick(220);
      assert.equal(await page.locator('.location').isVisible(),false);
      await shot('map-'+action);
      await act(cmd,choice,spare);
      assert.ok(await page.locator('.location').isVisible());
    }
    await help(touch?/菜单打开探索地图/:/M 打开探索地图/,'map-hint');
    await mark('map');
    for(let i=0;i<2;i++){
      await act('n',[223,15],bath);
      if(!i){
        await help(/池底/,'basin-hint');
        await act('examine sink',[199,78],bath,{choice:'#basin-under'});
        await act('look under sink','#basin-under',bath,{choice:'#basin-listen'});
        await act('listen to sink','#basin-listen',bath);
        await mark('basin');
      }
      await act('s',[221,275],spare);
    }
    await act('e',[425,122],'bedroom');
    await help(/西边的门洞/,'bedroom-hint');
    await act('examine corner',[122,78],'bedroom');
    await act('w',[35,130],spare);
    await act('s',[237,282],nw);
    await act('e',[432,101],assembly);
    const returned=await packet();
    assert.equal(returned.encounterDeparture,undefined);
    assert.deepEqual(returned.engine.state.itemLoc,original.itemLoc);
    assert.equal(returned.engine.state.score,original.score);
    await mark('returned');return;
  }
  assert.equal(original.itemLoc.lemming,'cage');
  if(route==='--house-lens'){
    await act('run sw',async()=>{
      if(!touch){
        await page.keyboard.down('Shift');
        try{await point(54,283);}finally{await page.keyboard.up('Shift');}
      }else{
        await point(95,225);
        const {routeMarker:m}=await until(s=>s.routeMarker?.exit?.dir==='sw'&&!s.navigation.path.length,'靠近南岸');
        const box=await page.locator('canvas').boundingBox();
        const x=box.x+(m.left+m.width/2)*box.width/480,y=box.y+(m.top+m.height/2)*box.height/288;
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
        await page.waitForTimeout(610);await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    },'south_reservoir',{cost:10});
    await act('nw',[23,8],yard);
    await choose(/^望远镜/);
    for(const [id,x,y] of [['reservoir',336,145],['water',403,125]]){
      await act('look at '+id+' through binoculars',[x,y],yard,{frame:['ranch_focus',.95,id]});
    }
    await click('#clear-hand');
  }
  await act('w',[132,110],deck,{frame:['ranch_yard_ramp',.45,'ramp']});
  await help(/左手/,'deck-help');
  await mark('deck');
  if(route==='--house-west'){
    await act('open left door',[74,195],deck);
    assert.match(await page.locator('#hint').innerText(),/穿过门口/);
    await act('sw',touch?[78,188]:'f',se);
    await act('w',[33,142],'kitchen');
    const {x,y}=(await state()).objects.find(o=>o.itemId==='knife'&&o.visualOptions?.onShelf).pointerShape;
    await act('take knife from cupboard',[x,y],'kitchen',{score:1});
    await act('open outer door',[40,175],'kitchen');
    await act('w',touch?[39,171]:'f',hall);
    await help(/台阶/,'hall');
    const stairs='ranch_cellar_stairs';
    const down=await act('w',[113,171],'icehouse',{frame:[stairs,.43,'down']});
    assert.ok(down.length<=2);
    await mark('icehouse');await shot('icehouse');
    await act('e',[387,120],hall,{frame:[stairs,.41,'up']});
    await act('e',[319,152],'kitchen');
    await act('e',[440,144],se);
    await act('close front door',[435,166],se);
    await act('examine front door',[442,140],se,{choice:'#room-push-door'});
    await act('open front door','#room-push-door',se);
    assert.match(await page.locator('#hint').innerText(),/穿过门口/);
    await act('e',touch?[440,140]:'f',deck);
    const back=await saved();
    assert.ok(back.flags.includes('front_deck_left_door_open')&&!back.flags.includes('front_deck_right_door_open'));
    await act('e',[304,129],yard,{frame:['ranch_yard_ramp',.42,'ramp-back']});
    assert.equal((await saved()).itemLoc.knife,'inventory');
    assert.equal((await saved()).itemLoc.skink,'pocket');
    await mark('returned-yard');return;
  }
  await act('open right door',[102,76],deck);
  const origin=await saved();
  const enter=async()=>{
    const lines=await act('nw',touch?[102,76]:'f',assembly,{frame:['companion_standoff',1.35,'standoff']});
    assert.match(lines.join(''),/旅鼠.*发抖/);
    assert.ok(lines.length<=3);
    assert.deepEqual((await packet()).encounterDeparture.engine.state,origin);
  };
  await enter();await help(/北墙/,'warning');
  if(route==='--house-lens'){
    await act('e',[452,153],deck);
    const back=await packet();
    assert.equal(back.encounterDeparture,undefined);
    assert.equal(back.engine.state.itemLoc.binoculars,'inventory');
    assert.equal(back.engine.state.itemLoc.lemming,'cage');
    await mark('glasses-deck');return;
  }
  await mark('warning');
  await choose(/^鸟笼/);await point(262,117);
  await until(s=>s.player.x<300&&!s.navigation.path.length,'持笼靠近响尾蛇');
  assert.match(await page.locator('#hand-status').innerText(),/笼闩/);
  assert.equal((await state()).turns,origin.turns+1);
  await shot('cage-response');await click('#clear-hand');
  await act('examine rattlesnake',[262,117],assembly);
  assert.ok((await state()).flags.includes('ranch_snake_bitten'));
  await help(/脚踝/,'bite-help');
  await key('r');await drain();
  await until(s=>s.mode==='ending','中咬结局');
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);await click('#ending-next');
  }
  assert.equal(await page.locator('#ending-portal').innerText(),'回到遭遇前');
  await shot('ending');page.once('dialog',d=>d.accept());await click('#ending-portal');
  await until(s=>s.room===deck&&s.turns===origin.turns,'重试');await drain();await tick(550);
  const retry=await packet();
  assert.equal(retry.encounterDeparture,undefined);
  for(const k of ['turns','score','counters','itemLoc','flags'])assert.deepEqual(retry.engine.state[k],origin[k]);
  records.push({restored:deck,turns:origin.turns});
  await enter();
  await act('n',[237,58],'closet');
  await shot('ring');
  assert.match(await page.locator('#hint').innerText(),/合上/);
  await act('close closet door',touch?[260,128]:'f','closet');
  await help(/笼/,'dark-help');await mark('shut');
  assert.equal((await state()).closet.lit,false);
  await choose(/^鸟笼/);
  await act('open cage',touch?'#held-item':'f','closet');
  assert.equal((await saved()).itemLoc.lemming,'closet');
  assert.ok(!(await state()).objects.some(o=>o.itemId==='lemming'));
  await act('open closet door',touch?'#arbor-dark-routes [data-dir="open closet door"]':'f','closet',
    {score:3,frame:['ranch_closet_escape',.7,'escape']});
  assert.equal((await packet()).encounterDeparture,undefined);
  if((await state()).heldItem)await click('#clear-hand');
  await act('s',[238,133],assembly);
  await mark('safe-room');await shot('bench-uncovered');
  const marker=(await state()).routeMarker;
  if(marker)assert.ok(marker.left+marker.width<270||marker.left>330||marker.top+marker.height<63||marker.top>100);
  await act('examine paper',[310,71],assembly,{choice:'#paper-edge'});
  await act('look under paper','#paper-edge',assembly,{frame:['ranch_paper_roll',.48,'falling-tool']});
  const tool=(await state()).objects.find(o=>o.itemId==='screwdriver');
  assert.ok(tool);assert.match(await page.locator('#hint').innerText(),/捡起螺丝刀/);
  await act('take screwdriver',touch?[tool.pointerShape.x,tool.pointerShape.y]:'f',assembly,{score:1});
  await act('examine paper',[310,71],assembly,{choice:'#paper-edge'});
  await act('look under paper','#paper-edge',assembly);
  assert.ok(!(await state()).objects.some(o=>o.itemId==='screwdriver'));
  await mark('tool');await act('e',[452,153],deck);
  const safe=await saved();
  assert.equal(safe.itemLoc.screwdriver,'inventory');assert.equal(safe.itemLoc.lemming,'destroyed');
  assert.equal(safe.score,original.score+4);await mark('tool-deck');
}
