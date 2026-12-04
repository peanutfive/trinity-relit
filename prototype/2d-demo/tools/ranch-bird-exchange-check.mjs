import assert from 'node:assert/strict';

// Called on the played return from the assembly room. All moves use the same
// inventory, dialogue choices and painted bird as the player.
export async function checkBirdExchange({page,state,openBag,press,button,point,until,drain,packet,shot,exportRoom,records}){
  async function select(label){
    await openBag();
    await press(page.getByRole('button',{name:label,exact:true}));
  }
  async function choice(selector){
    for(let n=0;n<10 && !await page.locator(selector).isVisible();n++)await button('#next');
    assert.ok(await page.locator(selector).isVisible(),selector);
    await button(selector);
  }
  async function useBird(command){
    const before=await state();
    const bird=before.objects.find(o=>o.id==='companion:roadrunner');
    assert.ok(bird);
    await point(bird.pointerShape.x,bird.pointerShape.y);
    await until(s=>s.lastCommand===command&&s.turns===before.turns+1,command);
    const done=await drain();
    assert.equal(done.s.score,before.score);
    records.push({command,turns:[before.turns,done.s.turns],pages:done.pages});
  }
  await select('鸟笼');
  await openBag();await button('#inventory-cage-door');await drain();
  await openBag();await button('#inventory-cage-look');
  await choice('#cage-observe-lemming');await choice('#cage-reach-lemming');await drain();
  assert.equal((await packet()).engine.state.itemLoc.dead_lemming,'inventory');
  await select('溺死的旅鼠');
  await useBird('give dead lemming to roadrunner');
  assert.equal((await packet()).engine.state.itemLoc.dead_lemming,'roadrunner_beak');
  await shot('bird-holding-lemming');
  await exportRoom('bird-holding-lemming');
  assert.equal((await state()).objects.find(o=>o.id==='companion:roadrunner').visualOptions.beakItem,'dead_lemming');
  await useBird('take dead lemming from roadrunner');
  assert.equal((await packet()).engine.state.itemLoc.dead_lemming,'inventory');
}
