import assert from 'node:assert/strict';

export async function playIslandRuby(ctx,route){
  const {state,load,source,point,click,page,touch,touchSession,until,tick,shot,drain,mark,saved,records,act}=ctx;
  const key=k=>page.keyboard.press(k);
  const watch=async()=>{
    if(!touch)return key('l');
    await ctx.menu();await click('#tab-controls');await click('#menu-look');
  };
  const choose=async(id,xy)=>{
    if(touch)return xy?point(...xy):click('#perch-'+id);
    for(let i=0;i<4;i++){
      await key('ArrowRight');
      if(await page.evaluate(()=>document.activeElement.id)==='perch-'+id)return key('f');
    }
    assert.fail(id);
  };
  const hold=async(x,y)=>{
    const b=await page.locator('canvas').boundingBox();
    const finger={x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:1};
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
    await page.waitForTimeout(630);await tick(40);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const ask='ask roadrunner for ruby',show='examine roadrunner',gesture='point at ruby',see='examine ruby';
  async function step(command,input,{choice,shotName,arrive='islet',check}={}){
    const a=await state();
    if(Array.isArray(input))await point(...input);else await input();
    const b=await until(s=>s.lastCommand===command&&(s.turns>a.turns||s.mode==='dialogue'),command);
    assert.equal(b.room,arrive);assert.equal(b.turns-a.turns,command===ask?0:1);assert.equal(b.score,30);
    if(check)await check(b);
    if(shotName)await shot(shotName);
    const lines=[];
    if(choice){
      for(let i=0;i<6&&!(await page.locator('#perch-'+choice).isVisible());i++){
        lines.push((await state()).dialogue.text);await click('#next');
      }
      assert.ok(await page.locator('#perch-'+choice).isVisible(),choice);
      if(choice!=='survey')assert.equal((await state()).perch.visible,true);
      lines.push((await state()).dialogue.text);
    }else{lines.push(...await drain());await tick(540);}
    records.push({command,from:a.room,to:b.room,turns:b.turns,score:b.score,lines});
    return lines.join(' ');
  }
  async function through(n){
    let i=(await state()).turns;
    for(;i<n;i++)await step('look',watch);
    assert.equal((await state()).turns,n);
  }
  async function resting(){
    const s=await state();
    assert.equal((await saved()).itemLoc.ruby,'islet_crown');
    assert.equal(s.roadrunner.rubyInBeak,false);
    assert.deepEqual(s.objects.filter(o=>o.itemId==='ruby').map(o=>o.id),['islet:crown-ruby']);
  }
  const drop=async b=>{
    assert.equal(b.perch.pose.bird.carrying,true);
    const falling=await until(s=>s.perch.pose?.gem?.y<52,'落下');
    assert.equal(falling.perch.pose.bird.carrying,false);
    // Check the captured frame itself. Encoding a screenshot can outlast
    // the interval between the landing and the opening on a busy device.
    if(falling.isletDoor.open)assert.equal(falling.islandLight.turn,0);
    await shot('drop');
    await tick(600);
  };
  await load(source,{birdVisible:true});
  const name=route.split('-').at(-1);
  const bird=[373,43],cap=[390,52],crown=[409,85];
  if(name==='last'){
    await through(181);
  }
  if(name==='again'){
    await step('examine toadstool',crown,{choice:'survey'});
    assert.match(await step('look on toadstool',()=>choose('survey')),/没什么特别/);
    await step(show,bird);
    if(touch)await step(ask,()=>hold(...bird),{check:drop});
    else{
      await step(ask,async()=>{
        for(let i=0;i<8;i++){
          await key('Tab');
          if((await state()).nearby==='向它伸手讨要')return key('f');
        }
        assert.fail('索要');
      },{check:drop});
    }
    await resting();
    await step(show,bird,{choice:'ask'});
    assert.match(await step(ask,()=>choose('ask'),{shotName:'head'}),/歪了歪/);
    await resting();
    await step(see,cap,{choice:'reach',shotName:'cap'});
    assert.match(await step('take ruby',()=>choose('reach')),/够不着/);
    await mark('high');return;
  }
  await step(show,bird,{choice:'point',shotName:'beak'});
  if(name==='ask'){
    assert.match(await step(ask,()=>choose('ask',[380,67]),{check:drop}),/落在菌盖/);
    await resting();await mark('released');
    await step('examine toadstool',crown,{choice:'survey'});
    await step('look on toadstool',()=>choose('survey'),{choice:'reach',shotName:'cap'});
    assert.match(await step('take ruby',()=>choose('reach')),/够不着/);
  }else{
    const lines=await step(gesture,()=>choose('point',[416,47]),{check:async b=>{
      if(name!=='last')return drop(b);
      assert.equal(b.narrative.currentEvent,'companion_door');
      assert.equal(b.islandLight.turn,0);
      await drop(b);
      const flight=await until(s=>s.narrative.groundActors.some(o=>o.visualOptions?.pose==='flutter'),'飞下');
      assert.ok(!flight.narrative.groundActors.some(o=>o.visualOptions?.carrying));
      await shot('flight');
    }});
    assert.match(lines,name==='last'?/落在菌盖.*打开了.*穿过/:/落在菌盖/);
  }
  await resting();
  await through(183);
  await resting();await mark('waiting');
  assert.equal((await state()).roadrunner.visible,false);
  if(name==='point'){
    await step(see,cap,{choice:'reach',shotName:'alone'});
    assert.match(await step('take ruby',()=>choose('reach',[397,79])),/够不着/);
    await resting();return;
  }
  if(name==='last')await step('look',watch);
  await step('enter door',[363,135],{arrive:'shack'});
  assert.equal((await state()).desertClock.seconds,17925);
  for(let i=0;i<5;i++)await act('look',watch,'shack');
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  assert.equal((await state()).desertClock.seconds,18045);
  assert.equal((await saved()).itemLoc.ruby,'tower_ruby_box');
  await shot('box');
  await act(see,[190,159],'base_of_tower');
  await act('take ruby',[190,159],'base_of_tower',{score:1});
  assert.equal((await saved()).itemLoc.ruby,'inventory');
  await mark('collected');
}
