import assert from 'node:assert/strict';

const foot='base_of_tower',lid='tower_ruby_box',hand='inventory',box=[175,168];
export async function playLid(ctx,route){
  const {state,act,mark,saved,choose,point,shot,page,tick,touch}=ctx;
  const start=await state();
  assert.ok(start.roadrunner.rubyOnBox&&start.inventory.includes('screwdriver'));
  const tap=(u,v)=>async()=>{
    const left=Math.min(264,Math.max(208,(await state()).player.x+24));
    const scale=(464-left)/262;
    await point(left+scale*u,43+scale*v);
  };
  const check=async(name,tool,ruby,delta,score=0)=>{
    const s=await state();
    assert.equal(s.room,foot);assert.ok(!s.dead);
    assert.equal(s.turns,start.turns+delta);
    assert.equal(s.desertClock.seconds,start.desertClock.seconds+delta*15);
    assert.equal(s.score,start.score+score);
    await mark(name);
    const restored=await state(),{itemLoc}=await saved();
    for(const [id,where] of [['screwdriver',tool],['ruby',ruby]]){
      assert.equal(itemLoc[id],where);
      assert.equal(restored.inventory.includes(id),where===hand);
      assert.equal(restored.objects.filter(o=>o.itemId===id).length,Number(where===lid));
    }
    if(name==='both'||name==='tool-only')assert.ok(restored.player.x<=153,'角色挡住了箱盖左侧');
    await shot(name);
  };
  await choose(/^螺丝刀/);
  await act('examine box',box,foot,{choice:'#case-place-tool'});
  assert.ok(await page.locator('.location').isHidden());
  await shot('placing');
  await act('put screwdriver on box',tap(196,43),foot);
  await check('both',lid,lid,2);
  if(route==='--track-lid-stow'){
    const down=await act('look down',[198,181],foot);
    assert.doesNotMatch(down.join(''),/螺丝刀/);
    await act('take screwdriver from box',[175,160],foot);
    return check('direct',hand,lid,4);
  }
  const lines=await act('examine box',box,foot,{choice:'#case-take-tool'});
  assert.match(lines.join(''),/螺丝刀.*红宝石/s);
  await tick(240);await shot('pair');
  if(route==='--track-lid-pair'){
    await act('take screwdriver from box',tap(80,43),foot);
    return check('tool-only',hand,lid,4);
  }
  await act('examine ruby',tap(161,38),foot,{choice:'#case-take'});
  await act('take ruby',tap(131,65),foot,{score:1});
  await check('tool-stays',lid,hand,5,1);
  await choose(/^红宝石/);
  await act('put ruby on box',[193,161],foot);
  await check('reverse',lid,lid,6,1);
  const reverse=await act('examine box',box,foot,{choice:'#case-take-tool'});
  assert.match(reverse.join(''),/红宝石.*螺丝刀/s);
  await shot('replaced');
  await act('take screwdriver from box',touch?tap(84,43):'#case-take-tool',foot);
  await act('take ruby',[190,159],foot);
  await check('both-back',hand,hand,9,1);
}
