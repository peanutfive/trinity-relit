import assert from 'node:assert/strict';

export async function playVigil(ctx,route){
  const {page,click,point,touch,state,saved,until,shot,tick,drain,records,mark,act}=ctx;
  const leg=route.split('-').at(-1);
  await ctx.load(ctx.source,{birdVisible:leg==='first'});
  const key=k=>page.keyboard.press(k);
  const door=[363,135];
  async function menuWait(){
    if(!touch)return key('r');
    await ctx.menu();await click('#tab-controls');await click('#menu-wait');
  }
  async function reachButton(){
    for(let i=0;i<12;i++){
      const a=await until(()=>true,'末页');
      if(a.narrative.busy){await tick(440);continue;}
      if(await page.locator('#keep-watch').isVisible())return;
      assert.equal(a.mode,'dialogue');await click('#next');
    }
    assert.fail('守候按钮');
  }
  async function start(cmd,action){
    const a=await state();
    await action();
    const b=await until(s=>s.turns>a.turns&&s.mode==='dialogue',cmd);
    assert.equal(b.lastCommand,cmd);
    await reachButton();
    records.push({command:cmd,turns:b.turns,room:b.room,score:b.score});
  }
  async function go(){
    await reachButton();
    if(touch)await click('#keep-watch');
    else if(leg==='first'){
      await key('ArrowRight');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'keep-watch');
      await key('f');
    }else await key('r');
    assert.equal((await state()).keepingWatch,true);
  }
  async function settle(turn){
    const a=await state();
    await go();
    const seen=new Set();
    let s;
    for(let i=0;i<80;i++){
      await tick(370);
      s=await until(()=>true,'守候');
      if(!s.keepingWatch)break;
      if(s.turns===a.turns)continue;
      assert.equal(s.mode,'exploring');
      assert.equal(s.lastCommand,'wait');
      assert.ok(!s.isletDoor.open);
      if(s.sun===2&&!seen.has(2)&&leg==='missed')await shot('south');
      seen.add(s.sun);
    }
    assert.equal(s.keepingWatch,false);assert.equal(s.turns,turn);
    assert.equal(s.lastCommand,'wait');assert.equal(s.score,a.score);
    assert.equal((await saved()).turns,turn);
    assert.deepEqual([s.player.x,s.player.y],[a.player.x,a.player.y]);
    if(turn===347)assert.deepEqual([...seen],[0,1,2,3,4]);
    await tick(1100);
    assert.equal((await state()).turns,turn);
    records.push({command:'wait',room:s.room,turns:turn,score:s.score,fromTurn:a.turns});
    if(s.isletDoor.open){
      assert.equal(await page.locator('#keep-watch').isVisible(),false);
      const lines=await drain();await tick(560);
      assert.match(lines.join(''),/打开了/);
      await shot('open');
    }else{
      await reachButton();
      assert.match((await state()).dialogue.text,turn===347||turn===178?/移入视野/:/太阳|东方/);
    }
  }
  if(leg==='first'){
    await start('examine door',()=>point(...door));
    await shot('offer');await settle(178);await settle(183);
  }else if(leg==='missed'){
    assert.equal((await saved()).itemLoc.bandage,'shack');
    await start('wait',menuWait);
    assert.equal((await state()).turns,189);await settle(191);
    await settle(347);await settle(352);
  }else if(leg==='still'){
    await ctx.menu();await click('#tab-video');await click('#effects');await click('#resume');
    const sun=(await state()).objects.find(o=>o.id==='islet:sun');
    await start('examine sun',()=>point(...sun.faceAt));
    await settle(347);await settle(352);
  }else{
    await ctx.choose(/^铲子|^铁锹|^铁铲/);
    await start('wait',menuWait);
    await go();
    if(touch)await point(...door);else await key('f');
    const b=await state();
    assert.equal(b.keepingWatch,false);
    assert.equal(b.heldItem,'spade');assert.equal(b.mode,'exploring');
    await tick(1500);assert.equal((await state()).turns,b.turns);
    await start('wait',menuWait);await go();
    await tick(490);
    const c=await until(s=>s.turns>b.turns+4,'守候中');
    if(touch)await ctx.menu();else await key('Escape');
    if(touch)await click('#resume');
    await tick(980);
    const d=await state();
    assert.equal(d.keepingWatch,false);assert.equal(d.turns,c.turns);
    assert.equal(d.heldItem,'spade');
    await mark('break');
    await tick(1600);assert.equal((await state()).turns,d.turns);
    assert.equal((await state()).keepingWatch,false);return;
  }
  await mark('gate');
  const open=await state();assert.equal(open.isletDoor.open,true);
  await point(...door);
  const arrived=await until(s=>s.room==='shack','进棚屋');
  assert.equal(arrived.turns,open.turns+1);assert.equal(arrived.desertClock.seconds,17925);
  await drain();await tick(550);
  records.push({command:'enter door',turns:arrived.turns,room:arrived.room,score:arrived.score});
  if(leg==='missed'){
    const cloth=(await state()).objects.find(o=>o.itemId==='bandage');
    const [x,y]=cloth.drawAt;
    await shot('cloth');await act('take bandage',[x,y-4],'shack');
    assert.equal((await saved()).itemLoc.bandage,'inventory');
    await mark('recovered');
  }
}
