import assert from 'node:assert/strict';

export async function playMoor(ctx,route,{step,road}){
  const {state,page,point,shot,mark,touch,until,saved,click,records}=ctx;
  const variant=route.split('-').at(-1);
  const flip=variant==='flip'||variant==='sixth';
  const east=flip?'w':'e',west=flip?'e':'w';
  const x=a=>flip?480-a:a;
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const bend='the_bend',rim='craters_edge',cliff='under_cliff',stairs='bottom_of_stairs';
  if(touch)await page.setViewportSize({width:320,height:568});
  if(variant==='return'){
    await step('enter white door',[272,118],'moor');
    assert.ok((await saved()).flags.includes('moor_door_spent'));
    assert.equal((await saved()).itemLoc.spade,'inventory');
    await mark('ashore');
  }else if(variant==='sixth'){
    await go('nw',cliff);await go('sw',stairs);
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
    await step('u',[245,102],'vertex');
    await step('pull lever',[180,135],'vertex');
    await step('turn ring',[286,132],'vertex',async()=>{
      // This save starts at the fifth mark. One turn already selects
      // the sixth. Confirming it again would cost the second open beat.
      assert.equal((await until(s=>s.dialInspection,'转盘')).dialInspection.symbol,6);
    });
    await step('push lever',[180,135],'vertex');
    await step('d',[200,222],stairs);await go('w',bend);await go('w','moor');
    assert.equal((await saved()).counters.vertex_shadow_tick,136);
    await mark('open');
  }else{
    const before=await saved();
    assert.equal((await state()).flipped,flip);
    await go('n'+west,cliff);await go('s'+east,'moor');
    await go(west,bend);await go('n'+east,rim);
    await go('s'+west,bend);await go(east,'moor');
    await go('n',rim);await shot('slope');
    await step('d',[x(332),143],'crater');
    await step('examine lump',[x(286),215],'crater');
    await mark('below');await shot('metal');
    const msg=await step('touch lump',touch?[x(286),215]:()=>page.keyboard.press('f'),'crater');
    assert.match(msg,/烫|灼|哎哟/);
    await step('u',[x(64),40],rim);await go('s','moor');
    const after=await saved();
    assert.equal(after.score,before.score);assert.deepEqual(after.itemLoc,before.itemLoc);
    return mark('back');
  }
  const here=await state();
  assert.equal(here.flipped,flip);
  const shadow=here.objects.find(o=>o.id==='moor:shadow');
  assert.equal(shadow.focusPoint[0],x(284));
  await shot('tip');await point(...shadow.focusPoint);
  const read=await until(s=>s.turns===here.turns+1,'查看影尖');
  assert.equal(read.lastCommand,'examine shadow');
  records.push({command:read.lastCommand,turns:read.turns,from:here.room,to:read.room,score:read.score});
  for(let i=0;i<6&&!await page.locator('#follow-shade').isVisible();i++)await click('#next');
  const reply=await step('follow shadow',()=>click('#follow-shade'),'moor');
  assert.match(reply,/不动/);
  if(variant==='return'){
    assert.ok(!(await state()).exits.some(e=>e.dir==='in'));
    await go('nw',cliff);
    return mark('safe');
  }
  await step('look',[x(351),81],'moor');
  await step('in',[x(351),81],'japan_thin_air');
  return mark('arrival');
}
