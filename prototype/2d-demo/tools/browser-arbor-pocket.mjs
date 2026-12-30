import assert from 'node:assert/strict';

// Start at the shore with the installed gnomon, not a constructed bag.
export async function playPockets(ctx,route,{step,road,vessel}){
  const {page,choose,click,point,shot,mark,until,touch,saved,state,menu,records}=ctx;
  const lane='arborvitaes_n',arch='trellises',stairs='bottom_of_stairs',garden='arboretum';
  const boat=route.endsWith('boat'),heavy=route.endsWith('heavy');
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const where=async(id,loc)=>assert.equal((await saved()).itemLoc[id],loc,id);
  const coin='silver_coin',cloth='bandage',pocket='pocket';
  async function select(id,action){
    await choose(id===coin?/^银币/:/^绷带/);
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const selector='#inventory-'+(action==='wear'?'wear-'+id:id+'-pocket');
    const button=page.locator(selector);
    if(action==='take'){
      assert.equal(await page.locator('#inventory-drop').count(),0);
      assert.match(await button.innerText(),/取出/);
      await shot('draw');
    }
    await click(selector);
  }
  async function spot(id){
    const p=(await state()).objects.find(o=>o.id===id)?.pointerShape;
    assert.ok(p,id);
    if(p.points){
      return point(...p.points.reduce(([x,y],[a,b])=>[x+a/p.points.length,y+b/p.points.length],[0,0]));
    }
    return point(p.x,p.y);
  }
  await go('nw',stairs);
  if(boat||heavy){
    await step('u',[245,102],'vertex');
    if(boat)await step('pull lever',[180,135],'vertex');
    else for(const [id,cmd] of [
      ['fixed-gnomon','examine shadow'],['fixed-gnomon','unscrew gnomon'],
      ['dial-gnomon','examine gnomon'],['dial-gnomon','take gnomon']
    ])await step(cmd,()=>spot('vertex:'+id),'vertex');
    await step('d',[200,222],stairs);
  }
  await go('s',arch);await go('se',lane);
  if(!boat&&!heavy){
    await step('put bandage in pocket',()=>select(cloth),lane);
    await where(cloth,pocket);await mark('cloth');
    await step('wear bandage',()=>select(cloth,'wear'),lane);
    await where(cloth,'worn');
    await step('put bandage in pocket',()=>select(cloth),lane);
    await where(cloth,pocket);
    await step('take bandage from pocket',()=>select(cloth,'take'),lane);
    await where(cloth,'inventory');
    await step('put silver coin in pocket',()=>select(coin),lane);
    await where(coin,pocket);
    await step('take silver coin from pocket',()=>select(coin,'take'),lane);
    await where(coin,'inventory');await mark('drawn');return;
  }
  if(boat){
    await step('put silver coin in pocket',()=>select(coin),lane);
    await where(coin,pocket);
  }else{
    await point(185,90);await until(s=>Math.hypot(s.player.x-185,s.player.y-90)<6,'路旁');
    await choose(/^铲子/);
    await step('drop spade',()=>touch?click('#put-down'):page.keyboard.press('g'),lane);
    await where('spade',lane);
  }
  await go('w',garden);await go('n','north_arbor');await go('u','top_of_arbor');
  if(heavy){
    await step('examine axe',()=>spot('arbor:item:axe'),'top_of_arbor');
    await step('take axe',()=>spot('arbor:item:axe'),'top_of_arbor');
    await where('axe','inventory');
  }
  await go('s','south_arbor');await go('d',garden);
  assert.equal((await state()).flipped,true);
  if(heavy){
    await go('w',lane);
    const before=await state(),item=before.objects.find(o=>o.itemId==='spade');
    const at=[item.pointerShape.x,item.pointerShape.y];
    await point(...at);
    const b=await until(s=>s.mode==='dialogue'&&s.lastCommand==='take spade','负重');
    assert.equal(b.turns,before.turns+1);assert.match(b.dialogue.text,/负重/);
    await where('spade',lane);
    records.push({command:'take spade',from:lane,to:lane,turns:b.turns,score:b.score,lines:[b.dialogue.text]});
    await click('#travel-pack');await shot('pack');
    assert.equal(await page.locator('#pack-silver_coin').count(),0);
    assert.equal((await state()).turns,b.turns);
    await step('put bandage in pocket',()=>click('#pack-bandage'),lane);
    await where('spade',lane);await where(cloth,pocket);
    await step('take spade',at,lane);
    await where('spade','inventory');await mark('lighter');
    assert.match(await step('take bandage from pocket',()=>select(cloth,'take'),lane),/取出了绷带/);
    await where(cloth,'inventory');await where('spade','inventory');
    await step('drop bandage',()=>touch?click('#put-down'):page.keyboard.press('g'),lane);
    const clothSpot=(await state()).objects.find(o=>o.itemId===cloth).pointerShape;
    assert.match(await step('take bandage',[clothSpot.x,clothSpot.y],lane),/负重/);
    await where(cloth,lane);await where('spade','inventory');return;
  }
  await go('e','arborvitaes_s');await go('nw',arch);await go('n',stairs);await go('sw','the_river');
  await mark('bank');await where(coin,pocket);
  await step('enter dory',()=>vessel('ferry'),'the_river');
  await choose(/^银币/);await shot('fare');
  const paid=await step('give silver coin to oarsman',()=>vessel('oarsman'),'sand_bar');
  assert.match(paid,/口袋/);await where(coin,'destroyed');
  await go('s','islet');assert.equal((await state()).turns,174);
  await mark('island');
}
