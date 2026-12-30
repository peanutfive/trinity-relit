import assert from 'node:assert/strict';

// Start from the cooled lump picked up on the two real waterfall routes.
export async function playDish(ctx,route,{step,road,watch}){
  const {state,page,point,shot,mark,touch,until,click,records,tick,load}=ctx;
  const flip=route.endsWith('reverse'),east=flip?'w':'e',west=flip?'e':'w';
  const x=a=>flip?480-a:a;
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const cliff='promontory',brink='chasms_brink';
  if(touch)await page.setViewportSize({width:320,height:568});
  await go(west,'under_cliff');await go(west,brink);await go('n'+west,cliff);
  const start=await mark('cliff');
  await go('s'+east,brink);await go('n'+west,cliff);
  await step('examine headphones',[x(157),79],cliff);

  const button=async id=>{
    for(let i=0;i<6&&!await page.locator(id).isVisible();i++)await click('#next');
    assert.ok(await page.locator(id).isVisible(),id);
  };
  async function enter(lookFirst,leave=false){
    await load(start);
    if(lookFirst)await step('examine boy',[x(190),114],cliff);
    await point(x(132),171);
    const dish=await until(s=>s.lastCommand==='examine dish'&&s.dialogue,'肥皂水碟');
    records.push({command:dish.lastCommand,turns:dish.turns,score:dish.score});
    await button('#dish-enter');
    await click('#dish-enter');
    const inDish=await until(s=>s.lastCommand==='enter dish','进碟');
    assert.equal(inDish.turns,dish.turns+1);
    assert.equal(inDish.giantFilm.inDish,!lookFirst);
    records.push({command:inDish.lastCommand,turns:inDish.turns,score:inDish.score});
    if(leave){
      await button('#dish-exit');
      await step('exit dish',()=>click('#dish-exit'),cliff);
      assert.equal((await state()).giantFilm.wrapped,false);
      return;
    }
    if(lookFirst){
      await lift(inDish);await ctx.drain();
    }else{
      await ctx.drain();await mark('in-dish');
      assert.ok((await state()).giantFilm.inDish);
      await step('wait',touch?()=>point(x(132),171):()=>page.keyboard.press('f'),cliff,lift);
    }
    await tick(2600);
    const down=await state();
    assert.ok(down.giantFilm.wrapped&&!down.wand.caught);
    assert.equal(down.giantFilm.age,0);
    await shot(lookFirst?'instant-down':'down');
    async function lift(b){
      assert.ok(b.giantFilm.wrapped&&b.wand.caught);
      assert.match(b.dialogue.text,/男孩把泡泡棒浸进碟子里/);
      await tick(920);assert.ok((await state()).wand.caught);
      await shot(lookFirst?'instant-lift':'lift');
    }
  }
  await enter(false,true);
  await enter(true);
  await enter(false);
  await mark('wrapped');assert.ok(!(await state()).wand.caught);
  await go('s','north_bog');await go('s'+west,'waterfall');
  assert.equal((await state()).giantFilm.age,2);
  await step('look',watch,'waterfall');assert.ok((await state()).giantFilm.wrapped);
  await step('look',watch,'waterfall');assert.ok(!(await state()).giantFilm.wrapped);
  return mark('spent');
}
