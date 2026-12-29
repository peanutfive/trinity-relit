import assert from 'node:assert/strict';

const foot='base_of_tower',landing='tower_landing';
export async function playRungs(ctx,route){
  const {page,state,touch,point,until,act,load,help,shot,tick,records,click,choose,mark,saved}=ctx;
  const first=await state(),hint=()=>page.locator('#hint').innerText();
  async function stand(x,y){
    const before=await state();
    await tick(560);await point(x,y);
    const s=await until(s=>!s.navigation.path.length,'走到 '+[x,y]);
    assert.equal(s.room,before.room);assert.equal(s.turns,before.turns);
    assert.equal(s.mode,'exploring');
    assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<4);
    return s;
  }
  async function atFoot(){
    const s=await stand(122,174);
    assert.equal(s.nearby,'上梯');
    return hint();
  }
  const climb=()=>touch?point(118,91):page.keyboard.press('f');
  if(route==='--track-rungs-focus'){
    // Standing in the same place, use the painted objects on touch and
    // cycle the two nearby choices in both directions on the keyboard.
    for(const [x,y,label,command,spot,pattern] of [
      [132,176,'线缆','examine lines',[107,201],/看线缆/],
      [146,178,'木箱','examine box',[175,168],/看木箱/],
      [136,158,'钢塔','examine tower',[88,78],/仰望钢塔/],
    ]){
      await load();
      const start=await stand(x,y);
      if(!touch){
        await page.keyboard.press('Tab');
        const next=await state();
        assert.notEqual(next.nearby,start.nearby,label+' @ '+[start.player.x,start.player.y]);
        assert.match(await hint(),/Tab/);
        await page.keyboard.press('Shift+Tab');
        if(start.nearby)assert.equal((await state()).nearby,start.nearby);
        if((await state()).nearby!==label)await page.keyboard.press('Tab');
        assert.equal((await state()).nearby,label);
        assert.match(await hint(),pattern);
      }
      assert.equal((await state()).turns,first.turns);
      await shot('focus-'+x);
      await act(command,touch?spot:'f',foot);
    }
    return;
  }
  if(route==='--track-rungs-last'||route==='--track-rungs-now'){
    const atLimit=route.endsWith('-now');
    assert.equal(first.desertClock.seconds,atLimit?19785:19770);
    assert.match(await atFoot(),/时间不够/);
    await help(/半分钟.*来不及/,'deadline');
    await climb();
    await until(s=>s.flags.includes('desert_time_terminal_river'),'梯上到时');
    await ctx.drain();
    const end=await state();
    assert.equal(end.room,atLimit?foot:landing);
    assert.equal(end.mode,'ending');
    assert.ok(!end.flags.includes('tower_lights_terminal_river'));
    assert.equal(end.turns,first.turns+(atLimit?0:1));
    records.push({from:foot,to:end.room,turns:end.turns,command:end.lastCommand});
    return;
  }
  if(route==='--track-rungs-early'){
    assert.equal(first.desertClock.seconds,18645);
    await act('examine ropes',[55,107],foot);
    await act('examine lines',[107,201],foot);
    await stand(181,175);
    await shot('beside-the-lock');
    await act('examine box',[183,169],foot);
    await act('look down',[198,181],foot);
    await load();
    assert.doesNotMatch(await atFoot(),/发现/);
    await act('u',climb,landing,{cost:2,frame:['tower_climb',.7,'climb']});
    const arrived=await state();
    assert.deepEqual([arrived.player.x,arrived.player.y],[198,200]);
    assert.ok(!arrived.roadrunner.visible);
    async function checkEntry(){
      assert.ok(!(await state()).nearby);
      await page.keyboard.press('f');
      await tick(160);
      const still=await state();
      assert.equal(still.mode,'exploring');
      assert.equal(still.turns,arrived.turns);
      assert.ok(!still.dead);
    }
    await shot('on-landing');
    await checkEntry();
    await mark('landing');
    await checkEntry();
    assert.equal((await saved()).counters.tower_exposure,3);
    await help(/探照灯.*左下.*地面.*右上.*塔顶/,'which-way');
    await act('d',[151,218],foot);
    const back=await state();
    assert.deepEqual([back.player.x,back.player.y],[152,178]);
    assert.equal(back.turns,first.turns+3);assert.ok(back.roadrunner.visible);
    await mark('back');
    assert.equal((await saved()).counters.tower_exposure,3);
    assert.match(await atFoot(),/上梯.*发现/);
    return;
  }
  assert.equal(first.desertClock.seconds,19695);
  assert.match(await atFoot(),/上梯.*发现/);
  await help(/探照灯.*梯台.*发现/,'warning');
  await choose(/^望远镜$/);
  assert.match(await hint(),/举镜看梯级/);
  await shot('aim');
  const lines=await act('look at ladder through binoculars',climb,foot,
    {frame:['ranch_focus',1,'focus']});
  assert.match(lines.join(''),/梯子/);
  const focused=await state();
  assert.deepEqual(focused.inventory,first.inventory);
  assert.equal(focused.heldItem,'binoculars');
  assert.equal(focused.roadrunner.visible,true);
  await click('#clear-hand');
  assert.match(await hint(),/上梯.*发现/);
  await shot('climb-warning');
  await mark('aimed');
  const data=await saved();
  assert.equal(data.counters.binoculars_shore_target,68);
  assert.equal(data.counters.tower_exposure,3);
  assert.equal(data.turns,first.turns+1);
  await climb();
  const hit=await until(s=>s.flags.includes('tower_lights_terminal_river'),'上梯被发现');
  assert.equal(hit.lastCommand,'u');assert.equal(hit.room,landing);assert.ok(hit.dead);
  assert.equal(hit.turns,first.turns+2);
  records.push({from:foot,to:landing,command:'u',turns:hit.turns,score:hit.score});
}
