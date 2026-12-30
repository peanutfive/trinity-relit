import assert from 'node:assert/strict';

export async function playShadow(ctx,route){
  const {state,load,source,point,click,page,touch,until,tick,shot,drain,mark,choose,saved,records}=ctx;
  const key=k=>page.keyboard.press(k);
  const menu=async id=>{
    await ctx.menu();await click('#tab-controls');await click('#menu-'+id);
  };
  const watch=()=>touch?menu('look'):key('l');
  const wait=()=>touch?menu('wait'):key('r');
  async function step(command,move,room,inspect){
    const a=await state();
    if(Array.isArray(move))await point(...move);else await move();
    const b=await until(s=>s.turns!==a.turns,command);
    assert.equal(b.lastCommand,command);
    assert.equal(b.room,room,command);
    if(command!=='wait')assert.equal(b.turns,a.turns+1);
    if(inspect)await inspect(b);
    const lines=await drain();await tick(550);
    const {vertex_shadow_tick:shadow}=(await saved()).counters;
    records.push({command,from:a.room,to:b.room,turns:b.turns,score:b.score,shadow,lines});
    return lines.join(' ');
  }
  const road=async dir=>{
    const path=(await state()).exits.find(o=>o.dir===dir);
    assert.ok(path,dir);await point(path.x,path.y);
  };
  const vessel=async name=>{
    const boat=(await state()).objects.find(o=>o.id==='the_river:'+name);
    assert.ok(boat,name);
    const {points}=boat.pointerShape;
    await point(...points.reduce(([x,y],[px,py])=>[x+px/points.length,y+py/points.length],[0,0]));
  };
  await load(source,{birdVisible:true});
  if(route.startsWith('--track-shadow-dish-')){
    const {playDish}=await import('./browser-dish.mjs');
    return playDish(ctx,route,{step,road,watch});
  }
  if(route.startsWith('--track-shadow-falls-')){
    const {playFalls}=await import('./browser-falls-lanes.mjs');
    return playFalls(ctx,route,{step,road,watch});
  }
  if(route.startsWith('--track-shadow-moor-')){
    const {playMoor}=await import('./browser-moor-lanes.mjs');
    return playMoor(ctx,route,{step,road});
  }
  if(route.startsWith('--track-shadow-fen-')){
    const {playFen}=await import('./browser-north-band.mjs');
    return playFen(ctx,route,{step,road,wait,watch});
  }
  if(route.startsWith('--track-shadow-current-')){
    const {playCurrent}=await import('./browser-river-band.mjs');
    return playCurrent(ctx,route,{step,road,wait,watch,vessel});
  }
  if(route.startsWith('--track-shadow-wood-')){
    const {playWood}=await import('./browser-wood-shadow.mjs');
    return playWood(ctx,route,{step,road,wait,watch});
  }
  if(route.startsWith('--track-shadow-crest-')){
    const {playCrest}=await import('./browser-crest.mjs');
    return playCrest(ctx,route,{step,road,wait});
  }
  if(route.startsWith('--track-shadow-ridge-')){
    const {playRidge}=await import('./browser-summit.mjs');
    return playRidge(ctx,route,{step,road});
  }
  if(route.startsWith('--track-shadow-pocket-')){
    const {playPockets}=await import('./browser-arbor-pocket.mjs');
    return playPockets(ctx,route,{step,road,vessel});
  }
  if(route.startsWith('--track-shadow-ground-')){
    const {playAlley}=await import('./browser-arbor-ground.mjs');
    return playAlley(ctx,route,{step,road});
  }
  if(route.startsWith('--track-shadow-hedge-')){
    const {playTrees}=await import('./browser-arbor-traces.mjs');
    return playTrees(ctx,route,{step,road});
  }
  if(route.startsWith('--track-shadow-mirror-')){
    const {playFork}=await import('./browser-mirror-river.mjs');
    return playFork(ctx,route,{step,road,vessel,wait});
  }
  if(route.includes('shoal-')&&!route.endsWith('bank')){
    const {playSpit}=await import('./browser-sandbar-shadow.mjs');
    return playSpit(ctx,route,{step,road,wait,watch});
  }
  if(route.endsWith('bank')||route.endsWith('late')){
    await step('nw',()=>road('nw'),'bottom_of_stairs');
    await step('u',[245,102],'vertex');
    await step('pull lever',[180,135],'vertex');
    await step('d',[200,222],'bottom_of_stairs');
    await step('se',()=>road('se'),'the_river');
    await step('examine dory',()=>vessel('ferry'),'the_river');
    for(let i=0;i<4;i++)await step('wait',wait,'the_river');
    assert.equal((await state()).turns,169);
    assert.ok((await state()).ferry.docked);
    await step('enter dory',()=>vessel('ferry'),'the_river');
    await choose(/^银币/);
    const disembark=await step('give silver coin to oarsman',()=>vessel('oarsman'),'sand_bar');
    if(route.endsWith('shoal-bank')){
      assert.match(disembark,/三角形/);
      const {playSpit}=await import('./browser-sandbar-shadow.mjs');
      return playSpit(ctx,route,{step,road,wait,watch});
    }
    if(route.endsWith('late')){
      for(let i=0;i<13;i++)await step('look',watch,'sand_bar');
      const lines=await step('s',()=>road('s'),'islet',async b=>{
        assert.equal(b.turns,185);assert.equal(b.isletDoor.open,false);
        assert.equal(b.islandLight.turn,1);
        await until(s=>s.narrative.groundActors?.some(o=>o.visualOptions?.pose==='run'),'到岛时鸟先入门');
        assert.equal((await state()).islandLight.turn,1);
        await shot('last-bird');
        await until(s=>s.islandLight.turn===0,'鸟入后关门');await shot('shut');
      });
      assert.match(lines,/走鹃.*穿过.*移开.*合拢/);
      await mark('late');return;
    }
    await step('s',()=>road('s'),'islet');
    const b=await state();
    assert.equal(b.turns,172);assert.ok(b.roadrunner.perched);
    assert.equal((await saved()).counters.vertex_shadow_tick,150);
    await mark('moving');return;
  }


const door=[363,135],name=route.slice('--track-shadow-'.length);
  const command=(text,move,inspect)=>step(text,move,'islet',inspect);
  const time=async n=>{
    const s=await state();assert.equal(s.turns,n);
    assert.equal(s.isletDoor.open,n===183||n===184);
    assert.equal(s.roadrunner.alreadyCrossed,n>=183);
    assert.equal(s.score,30);assert.equal(s.desertClock,null);
  };
  const tip=async()=>{
    const o=(await state()).objects.find(o=>o.id==='islet:shadow');
    assert.ok(o);const [x,y]=o.faceAt;
    await point(x-5,y+1);
  };
  const testWait=async()=>command('wait',wait);
  await command('examine door',door);
  await testWait();assert.match(await testWait(),/移入视野/);
  await time(178);await shot('approach');
  if(name==='watch'){
    for(let n=179;n<=182;n++){
      await command('examine shadow',tip);await time(n);
    }
    await mark('tip');
  }else await testWait();
  await time(182);
  const crossing=async(b,cast=false)=>{
    assert.equal(b.narrative.currentEvent,'companion_door');
    const birdClear=await page.locator('canvas').evaluate(canvas=>{
      const r=canvas.getBoundingClientRect();
      const top=document.elementFromPoint(r.left+r.width*378/480,r.top+r.height*37/288);
      return top?.closest('button')?.id!=='skip-event';
    });
    assert.ok(birdClear,'跳过按钮挡住了鸟头');
    if(cast){
      assert.ok(b.shackPaper);
      assert.equal(b.islandLight.turn,0);
      await tick(360);assert.equal((await state()).islandLight.turn,0);
      await shot('rebound');
    }
    const first=await until(s=>s.islandLight?.turn>0&&s.islandLight?.turn<1,'开门过程');
    assert.equal(first.islandLight.beat,'open');await shot('swing');
    const flight=await until(s=>s.narrative.groundActors?.some(o=>o.visualOptions?.pose==='flutter'),'飞下菌盖');
    assert.equal(flight.islandLight.turn,1);
    await shot('flutter');
    await until(s=>s.narrative.groundActors?.some(o=>o.visualOptions?.pose==='run'),'落地入门');
    await shot('prance');
  };
  if(name==='still'||name==='skip'){
    if(name==='still'){
      await ctx.menu();await click('#tab-video');await click('#effects');await click('#resume');
    }
    await command('wait',wait,async b=>{
      if(name==='skip'){
        assert.equal(b.narrative.currentEvent,'companion_door');await click('#skip-event');
      }
      const settled=await state();
      assert.equal(settled.islandLight.turn,1);assert.ok(!settled.narrative.busy);
    });
    await time(183);await mark('skipped');await shot('settled');
    await step('enter door',door,'shack');return;
  }
  if(name!=='early'){
    const lines=await command(name==='watch'?'examine shadow':'wait',name==='watch'?tip:wait,crossing);
    assert.match(lines,/影尖触到.*白门打开了.*走鹃/);
    await time(183);
  }
  if(name==='last'||name==='watch'){
    const sweep=await testWait();assert.match(sweep,/影子徐徐掠过/);
    await time(184);await mark('passing');
  }
  if(name==='watch'){
    assert.match(await command('examine shadow',tip),/移开.*合拢/);
    await time(185);
    assert.match(await testWait(),/向南移去/);
    await time(189);await shot('south');
    assert.match(await testWait(),/消失在南方/);
    await time(191);await mark('missed');return;
  }
  await choose(/^绷带/);
  await point(...door);
  const offer=await until(s=>s.shackPaper?.aimed,'举起');
  assert.equal(offer.isletDoor.open,name!=='early');
  const result=await command('throw bandage through door',async()=>{
    if(touch)return click('#east-throw');
    await key('ArrowLeft');await key('f');
  },async b=>{
    if(name==='early')return crossing(b,true);
    assert.equal(b.islandLight.turn,1);
    await tick(390);await shot('flight');
    assert.equal((await state()).islandLight.turn,1);
    if(name==='last'){
      const s=await until(s=>s.islandLight.turn<1&&s.islandLight.turn>0,'门扇落回');
      assert.equal(s.islandLight.beat,'close');await shot('swing-back');
      await tick(460);assert.equal((await state()).islandLight.turn,0);
    }
  });
  const spot=name==='early'?'islet':'shack';
  assert.equal((await saved()).itemLoc.bandage,spot);
  assert.equal((await state()).objects.some(o=>o.itemId==='bandage'),name==='early');
  await time(name==='early'?183:name==='last'?185:184);
  assert.match(result,name==='early'?/绷带.*脚边.*打开了.*走鹃/:name==='first'?/绷带.*消失.*掠过/:/绷带.*消失.*合拢/);
  await mark('thrown');
  const next=name==='last'?'islet':'shack';
  await step('enter door',door,next);
  const reached=await state();
  assert.equal((await saved()).itemLoc.bandage,spot);
  if(next==='shack'){
    assert.equal(reached.desertClock.seconds,17925);
    assert.equal(reached.objects.some(o=>o.itemId==='bandage'),name==='first');
  }else await time(186);
  await mark('arrival');
}
