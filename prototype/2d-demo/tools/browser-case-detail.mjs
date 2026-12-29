import assert from 'node:assert/strict';

const foot='base_of_tower',lid='tower_ruby_box',box=[176,167],gem=[190,159];
export async function playCaseDetail(ctx,route){
  const {state,act,mark,saved,choose,click,point,shot,page,tick,drain,until}=ctx;
  const start=await state();
  assert.ok(start.roadrunner.rubyOnBox);
  // Replay the visible artwork, independently of production picking.
  const tap=(u,v)=>async()=>{
    const x=(await state()).player.x;
    const left=Math.min(264,Math.max(208,x+24)),scale=(464-left)/262;
    await point(left+u*scale,43+v*scale);
  };
  async function check(name,where,delta){
    const s=await state();
    assert.equal(s.room,foot);assert.ok(!s.dead);
    assert.equal(s.roadrunner.rubyOnBox,where===lid);
    assert.equal(s.inventory.includes('ruby'),where==='inventory');
    assert.equal(s.objects.filter(o=>o.itemId==='ruby').length,Number(where===lid));
    assert.equal(s.turns-start.turns,delta);assert.equal(s.score,start.score+1);
    await mark(name);
    assert.equal((await saved()).itemLoc.ruby,where);
    await shot(name);
  }
  async function inspect(){
    await act('examine box',box,foot,{choice:'#case-lock'});
    await shot('inspect');
  }
  if(route==='--track-detail-lens'){
    await choose(/^望远镜$/);
    await act('look at box through binoculars',box,foot,{choice:'#case-lens-ruby'});
    await tick(3100);
    assert.equal((await state()).narrative.currentEvent,null);
    await shot('settled');
    const corner=()=>page.locator('canvas').evaluate(c=>[...c.getContext('2d').getImageData(5,5,1,1).data]);
    assert.deepEqual(await corner(),[12,18,17,255]);
    await act('look at ruby through binoculars',[275,111],foot);
    assert.ok((await state()).roadrunner.rubyOnBox);
    await act('look at box through binoculars',box,foot,{choice:'#case-lens-lock'});
    await act('look at padlock through binoculars',[224,154],foot);
    await click('#clear-hand');
    await act('take ruby',gem,foot,{score:1});
    await check('last-gem','inventory',5);
    return;
  }
  if(route==='--track-detail-last'){
    assert.equal(start.desertClock.seconds,19710);
    await choose(/^望远镜$/);
    await act('look at box through binoculars',box,foot,{choice:'#case-lens-lock'});
    await act('look at padlock through binoculars','#case-lens-lock',foot);
    await act('look at ruby through binoculars',gem,foot);
    assert.equal((await state()).heldItem,'binoculars');
    await click('#clear-hand');
    assert.match(await page.locator('#hint').innerText(),/拿起红宝石/);
    await act('take ruby',gem,foot,{score:1});
    await check('last-in-hand','inventory',4);
    await choose(/^红宝石$/);
    await act('put ruby on box',[186,161],foot);
    await check('last-on-lid',lid,5);
    assert.equal((await state()).desertClock.seconds,19785);
    await point(...box);
    const end=await until(s=>s.dead,'最后一次观察');
    assert.equal(end.room,foot);assert.equal(end.turns,start.turns+5);
    assert.equal(end.score,start.score+1);
    return;
  }
  assert.equal(start.desertClock.seconds,18690);
  if(route==='--track-detail-lock'){
    await inspect();
    await tap(14,9)();await drain();await tick(480);
    assert.equal((await state()).turns,start.turns+1);
    for(const [input,y] of [['pull padlock',35],['touch padlock',80]]){
      await inspect();
      await act('examine padlock',tap(117,76),foot,{choice:'#case-touch'});
      await shot(input.split(' ')[0]);
      await act(input,tap(128,y),foot);
    }
    await choose(/^绷带$/);
    await inspect();
    await act('examine padlock',tap(117,76),foot,{choice:'#case-try-item'});
    await act('put bandage in padlock',tap(131,70),foot,{choice:'#next'});
    await shot('cloth');await drain();
    assert.ok((await state()).inventory.includes('bandage'));
    await mark('lock-tested');
    return;
  }
  await inspect();
  await act('examine ruby',tap(161,38),foot,{choice:'#case-take'});
  await shot('ruby');
  await act('take ruby',tap(131,65),foot,{score:1});
  const take=await state();
  assert.ok(take.player.x>=202,'从木箱左边走到宝石一侧');
  await check('in-hand','inventory',3);
  await choose(/^红宝石$/);
  await inspect();
  await act('examine padlock',tap(117,76),foot,{choice:'#case-try-item'});
  await act('put ruby in padlock',tap(131,70),foot,{choice:'#next'});
  await shot('trial');await drain();await tick(500);
  assert.equal((await state()).heldItem,'ruby');
  await inspect();
  await act('put ruby on box',tap(165,38),foot);
  await check('replaced',lid,8);
  await act('take ruby',gem,foot);
  await check('retaken','inventory',9);
}
