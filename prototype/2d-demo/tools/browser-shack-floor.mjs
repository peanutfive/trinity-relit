import assert from 'node:assert/strict';

export async function playFloor(ctx,route){
  const {load,source,original,state,act,mark,point,click,page,touch,tick,saved,shot,until,drain,choose}=ctx;
  await load(source,{birdVisible:false});
  const bag=async()=>{if(touch){await ctx.menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');};
  const use=async(name,at)=>{
    const id='leaf-'+name;
    if(touch)return at?point(...at):click('#'+id);
    for(let i=0;i<5;i++){
      await page.keyboard.press('ArrowRight');
      if(await page.evaluate(()=>document.activeElement.id)===id)return page.keyboard.press('f');
    }
    assert.fail(name);
  };
  const floor=async()=>{
    if(touch)return point(386,216);
    for(let i=0;i<10;i++){
      if((await state()).nearby==='橡木地板')return page.keyboard.press('f');
      await page.keyboard.press('Tab');
    }
    assert.fail('地板 '+(await state()).nearby);
  };
  const see=(cmd,move,choice,score=0)=>act(cmd,move,'shack',{choice:'#leaf-'+choice,score});
  const bagTurn=async()=>{
    await choose(/^平装书/);await bag();await click('#inventory-page-turn');
  };
  const after=async (turns,score=0)=>{
    const s=await state();
    assert.equal(s.turns,original.turns+turns);
    assert.equal(s.score,original.score+score);
    assert.equal(s.desertClock.seconds,17925+15*(turns+original.turns-original.counters.desert_clock_arrival_turn));
  };
  const where=async (id,value)=>assert.equal((await saved()).itemLoc[id],value,id);

  if(route.endsWith('empty')){
    const lines=await act('examine floor',floor,'shack');
    assert.match(lines.join(''),/没有什么特别/);
    await where('slip','paperback');
    await see('turn page',bagTurn,'gather');
    await drain();await tick(900);
    await where('slip','shack');await mark('fallen');
    const seen=await see('examine floor',floor,'gather');
    assert.match(seen.join(''),/硬纸片|书签/);
    assert.doesNotMatch(seen.join(''),/绷带|木片|平装书|铲子/);
    await shot('loose');await act('take all',()=>use('gather'),'shack',{score:1});
    await where('slip','inventory');await after(4,1);return;
  }
  const lines=await see('examine floor',floor,'gather');
  assert.match(lines.join(''),/平装书/);assert.doesNotMatch(lines.join(''),/硬纸片|书签/);
  await after(1);await tick(540);await shot('boards');
  if(route.endsWith('book')){
    await see('take book',[225,82],'open');
    await drain();await tick(660);
    await where('slip','paperback');await where('paperback','inventory');await mark('held');
    await see('turn page',bagTurn,'gather');
    await drain();await tick(910);await after(3);await where('slip','shack');return;
  }
  assert.match(lines.join(''),/木片.*发着光.*铲子.*绷带/);
  if(route.endsWith('single')){
    await act('take spade',touch?[153,99]:async()=>{
      for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#leaf-gather').innerText(),'拾起铲子 F');
      assert.equal(await page.locator('#next').innerText(),'收起');
      await shot('reach');await page.keyboard.press('f');
    },'shack');
    await where('spade','inventory');await where('bandage','shack');
    await mark('single');
    const seen=await see('examine floor',floor,'gather');
    assert.doesNotMatch(seen.join(''),/铲子/);
    assert.match(seen.join(''),/平装书.*木片.*绷带/);
    await shot('without-spade');
    await act('take all',()=>use('gather'),'shack');
    await where('paperback','inventory');await where('slip','paperback');await after(4);return;
  }

  await see('take all',()=>use('gather'),'turn');
  for(const id of ['bandage','paperback','splinter','spade'])await where(id,'inventory');
  await where('slip','paperback');await shot('cover');
  await see('turn page',()=>use('turn',[225,82]),'gather');
  await tick(730);await shot('inside');
  await where('slip','shack');
  await see('take all',()=>use('gather'),'diagram',1);
  await where('slip','inventory');await tick(700);await shot('card');
  const legend=await see('examine diagram',()=>use('diagram',[297,81]),'poem',3);
  assert.match(legend.join(''),/RD=\w+ BL=\w+ ST=\w+ WH=\w+/);
  await tick(820);await shot('legend');await drain();await tick(670);
  await after(5,4);await mark('read');
  assert.equal((await saved()).counters.bookmark_printing,original.counters.bookmark_printing);
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  await after(8,4);await mark('tower');
}
