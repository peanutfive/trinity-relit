import assert from 'node:assert/strict';

export async function playFork(ctx,route,{step,road,vessel}){
  const {state,shot,choose,mark}=ctx;
  const stairs='bottom_of_stairs',river='the_river',forest='forest_clearing',arch='trellises';
  const go=(dir,room)=>step(dir,()=>road(dir),room);
  const across=async()=>{
    await go('s',arch);
    await go('se',(await state()).flipped?'arborvitaes_s':'arborvitaes_n');
    await go('w','arboretum');
    await go('n','north_arbor');
    await go('u','top_of_arbor');
    await go('s','south_arbor');
    await go('d','arboretum');
    await go('e',(await state()).flipped?'arborvitaes_s':'arborvitaes_n');
    await go('nw',arch);
    await go('n',stairs);
  };
  await go('nw',stairs);
  if(route.endsWith('sail')){
    await step('u',[245,102],'vertex');
    await step('pull lever',[180,135],'vertex');
    await step('d',[200,222],stairs);
    await across();
    assert.equal((await state()).flipped,true);
    if(ctx.touch)await ctx.page.setViewportSize({width:320,height:690});
    await ctx.point(84,252);
    const {routeMarker:m}=await ctx.until(s=>s.routeMarker?.exit?.dir==='sw'&&!s.navigation.path.length,'西南路标');
    assert.equal(m.exit.target,river);
    assert.ok(m.fontSize>=(ctx.touch?17:8));
    await shot('west-sign');
    await step('sw',[m.left+m.width/2,m.top+m.height/2],river);
    const bank=await state();
    assert.equal(bank.ferry.docked,true);
    assert.equal(bank.navigation.arrival.entrance,'ne');
    const ferry=bank.objects.find(o=>o.id==='the_river:ferry');
    assert.ok(ferry.pointerShape.points.every(([x])=>x<150));
    await shot('left-bank');await mark('landing');
    await step('enter dory',()=>vessel('ferry'),river);
    await choose(/^银币/);
    await step('give silver coin to oarsman',()=>vessel('oarsman'),'sand_bar');
    await go('s','islet');
    assert.equal((await state()).turns,173);
    await mark('island');return;
  }
  const mirrored=route.endsWith('loop');
  if(mirrored)await across();
  assert.equal((await state()).flipped,mirrored);
  const [r,f,backR,backF,e,w]=mirrored?['sw','se','ne','nw','w','e']:['se','sw','nw','ne','e','w'];
  await go(f,forest);await shot('clearing');await mark('wood');
  await go(backF,stairs);
  const foot=async x=>{
    const s=await state();
    assert.equal(s.player.x,x);
    assert.equal(s.player.facing,x>240?'left':'right');
    assert.ok(s.navigation.arrival.matched);
  };
  await foot(mirrored?356:110);
  await go(r,river);await shot('bank');
  await go(backR,stairs);await foot(mirrored?110:356);
  await go(f,forest);await go(e,arch);await go(e,river);
  await go(w,arch);await go(w,forest);await go(backF,stairs);
  if(mirrored)await across();
  assert.equal((await state()).flipped,false);
  await go('se',river);await mark('home');
}
