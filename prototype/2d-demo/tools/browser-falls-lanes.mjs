import assert from 'node:assert/strict';
import {dialPoint} from '../dial-inspection.js';

// T68 reached the river with the spade through ordinary play.
export async function playFalls(ctx,route,{step,road,watch}){
  const {state,page,point,shot,mark,touch,until,saved,click,records,choose,drain,tick}=ctx;
  const variant=route.split('-').at(-1);
  const flip=variant==='mirror'||variant==='reverse';
  const flight=variant==='orbit'||variant==='reverse';
  const east=flip?'w':'e',west=flip?'e':'w';
  const x=a=>flip?480-a:a;
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const falls='waterfall',cave='ice_cavern',stairs='bottom_of_stairs',rim='craters_edge';
  const at=async name=>{
    const o=(await state()).objects.find(o=>o.id===name||o.itemId===name);
    assert.ok(o,name);
    const shape=o.pointerShape;
    await point(...(o.focusPoint??[shape?.x??o.x,shape?.y??o.y]));
  };
  const clear=async()=>{if((await state()).heldItem)await click('#clear-hand');};
  if(touch)await page.setViewportSize({width:320,height:568});
  await go('nw',stairs);
  if(flip){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  assert.equal((await state()).flipped,flip);
  if(flight){
    await step('u',[245,102],'vertex');
    await step('pull lever',[180,135],'vertex');
    await step('turn ring',[286,132],'vertex',async()=>{
      const {x,y,radius}=(await until(s=>s.dialInspection,'转盘')).dialInspection.box;
      const p=dialPoint(1,radius*.77,flip);
      await point(x+p.x,y+p.y);
      assert.equal((await state()).dialInspection.selection,2);
    });
    await step('push lever',[180,135],'vertex');
    await step('d',[200,222],stairs);
    assert.ok([31,32].includes((await saved()).counters.vertex_shadow_tick));
  }
  await go(west,'south_bog');await go(west,falls);
  if(!flight){
    await go('n'+east,'north_bog');await go('s'+west,falls);
    await go('s'+east,'forest_clearing');await go('n'+west,falls);
    await go(east,'south_bog');await go(west,falls);
    const view=await step('examine waterfall',[x(106),56],falls);
    assert.match(view,/白色水帘/);
    assert.ok(!(await state()).exits.some(e=>e.target===cave));
    await shot('spray');
    const before=await state();
    await point(x(147),79);
    const stop=await until(s=>Math.abs(s.player.x-x(147))<4&&!s.navigation.path.length,'岩沿');
    assert.equal(stop.turns,before.turns);
  }
  const find=await step('search waterfall',[x(126),74],falls);
  assert.match(find,/发现.*开口/);
  assert.equal((await state()).exits.find(e=>e.target===cave)?.dir,west);
  await shot('opening');
  if(!flight)await mark('shore');
  const enter=()=>step(west,[x(126),74],cave);
  const leave=()=>step('out',[x(47),103],falls);
  const inside=await enter();
  assert.match(inside,flip?/西壁/:/东壁/);
  if(!flight){
    await mark('light');await leave();await enter();
  }
  await step('examine icicles',[x(273),76],cave);
  await choose(/^铲子$/);
  await step('throw spade at icicles',[x(273),76],cave);
  await shot('ice');
  if(!flight)await mark('ice');
  for(const id of ['spade','icicle']){
    const s=await state(),item=s.objects.find(o=>o.itemId===id);
    assert.ok(item,id);assert.equal(item.x,x(id==='spade'?293:272));
    if(!s.observed.includes(item.id))await step('examine '+id,()=>at(id),cave);
    await step('take '+id,()=>at(id),cave);
    assert.ok((await state()).inventory.includes(id));
    await clear();
  }
  await leave();
  if(!flight){
    await mark('bank');await enter();await leave();
    return mark('return');
  }
  await go(east,'south_bog');await go(east,stairs);
  await step('u',[245,102],'vertex');await step('d',[200,222],stairs);
  await go('n'+east,'under_cliff');await go(east,rim);
  await step('d',[x(332),143],'crater');
  await choose(/^冰锥$/);
  await step('put icicle on lump',[x(286),215],'crater');
  await step('take lump',[x(286),215],'crater');await clear();
  await step('u',[x(64),40],rim);await mark('magnet');
  await go(west,'under_cliff');await go(west,'chasms_brink');
  await go('n'+west,'promontory');
  await at('promontory:dish');
  const dish=await until(s=>s.lastCommand==='examine dish'&&s.dialogue,'肥皂水碟');
  records.push({command:dish.lastCommand,turns:dish.turns,score:dish.score});
  for(let i=0;i<6&&!await page.locator('#dish-enter').isVisible();i++)await click('#next');
  await step('enter dish',()=>click('#dish-enter'),'promontory');
  for(let i=0;i<4&&!(await state()).giantFilm.wrapped;i++)
    await step('wait',touch?()=>at('promontory:dish'):()=>page.keyboard.press('f'),'promontory');
  assert.ok((await state()).giantFilm.wrapped);
  await go('s','north_bog');await go('s'+west,falls);
  const before=await state();
  await at('waterfall:mushroom');
  const flightStart=await until(s=>s.room==='orbit_space','进入轨道');
  assert.equal(flightStart.turns,before.turns);
  records.push({command:flightStart.lastCommand,turns:flightStart.turns,score:flightStart.score,to:flightStart.room});
  await drain();await tick(550);
  for(let i=1;i<=6;i++){
    await step('look',watch,'orbit_space');
    assert.equal((await state()).orbit.age,i);
  }
  await choose(/^铲子$/);
  const film=(await state()).objects.find(o=>o.kind==='orbit_membrane').pointerShape;
  await step('pop bubble with spade',[film.x-(film.rx+film.innerRx)/2,film.y],falls);
  const back=await state();
  assert.equal(back.score,before.score);
  assert.equal(back.player.x,x(350));assert.ok(back.inventory.includes('spade'));
  assert.ok(back.flags.includes('waterfall_door_spent'));
  await shot('returned');await mark('home');await clear();
  await enter();await leave();
  return mark('after');
}
