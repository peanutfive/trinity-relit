import assert from 'node:assert/strict';

// Reach the hill from the river with the dial locked, or go up the
// staircase first and set it running. Never fabricate a phase or a flip.
export async function playCrest(ctx,route,{step,road,wait}){
  const {point,page,tick,touch,mark,state,shot,saved,until,click}=ctx;
  const turned=route.endsWith('west'),running=route.endsWith('dawn');
  const hill='summit',stairs='bottom_of_stairs';
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const look=(noun,where,inspect)=>step('examine '+noun,where,hill,inspect);
  const time=async tick=>assert.equal((await saved()).counters.vertex_shadow_tick,tick);
  await go('nw',stairs);
  if(touch)await page.setViewportSize({width:320,height:600});
  if(turned){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  if(running){
    await step('u',[245,102],'vertex');
    await step('pull lever',[180,135],'vertex');
    await step('d',[200,222],stairs);
  }
  await go(turned?'se':'sw','forest_clearing');await go(turned?'e':'w',hill);
  const x=u=>turned?480-u:u;
  const initial=await state();
  assert.equal(initial.flipped,turned);
  const hold=name=>async()=>{await tick(640);await shot(name);};
  if(!running){
    await time(135);await shot('valley');
    const triangle=await look('triangle',[x(249),34],hold('triangle'));
    assert.match(triangle,/剃刀/);
    await mark('crest');
    const sun=await look('sun',[x(148),23]);
    assert.match(sun,turned?/东边/:/西边/);
    const shade=await look('shadow',[x(298),58],hold('shadow'));
    assert.match(shade,turned?/向西/:/向东/);
    const caps=await look('mushroom',[x(139),86],hold('grove'));
    assert.match(caps,turned?/往东/:/往西/);
    if(!touch){
      await point(x(252),101);
      await until(s=>s.nearby==='三角形'&&!s.navigation.path.length,'从山脊观察');
      await look('triangle',()=>page.keyboard.press('f'));
    }else await look('triangle',[x(249),34]);
    await time(135);
    await go('s','meadow');await go('n',hill);
    await mark('again');return;
  }
  await time(139);
  for(const value of [143,147,151,155,159,163,167]){
    await step('wait',wait,hill);await time(value);
  }
  const suns=await step('wait',wait,hill,async()=>{
    for(let i=0;i<10;i++){
      const s=await state();
      if(s.horizon?.stage===3){
        await tick(1700);await shot('twins');return;
      }
      assert.equal(s.mode,'dialogue');await click('#next');
    }
    assert.fail('双日没有出现');
  });
  assert.match(suns,/日轮|太阳/);await time(0);
  for(const value of [4,8,12,13]){
    await step('wait',wait,hill);await time(value);
  }
  await mark('edge');await shot('tip');
  const a=await state();
  await point(250,241);
  await until(s=>s.turns===a.turns+1,'影尖');
  const read=await state();
  assert.equal(read.lastCommand,'examine shadow');
  ctx.records.push({command:read.lastCommand,from:hill,to:hill,turns:read.turns,score:read.score});
  await time(14);
  assert.ok(await page.locator('#follow-shade').isVisible());
  await step('follow shadow',async()=>{
    if(touch)return click('#follow-shade');
    await page.keyboard.press('ArrowRight');await page.keyboard.press('f');
  },hill,async s=>{
    assert.ok(s.player.y<96&&s.player.facing==='up');
    await shot('brink');
  });
  for(const value of [19,20,24,26]){
    await step('wait',wait,hill);await time(value);
  }
  assert.match(await look('shadow',[161,59]),/向西/);
  assert.equal((await state()).score,initial.score);await mark('gone');
}
