import assert from 'node:assert/strict';

// All runs start from exported play sessions. Do not add time or combine bags.
export async function playYardRoute(ctx,route){
  const {page,state,point,touch,touchSession,act,mark,choose,saved,click,help,shot,until,original,tick}=ctx;
  const yard='back_yard',gate='nw_ranch',spare='spare_room',nw='nw_room',work='assembly_room';
  const entry='shallow_crater',south='south_of_tower',road='tower_south_highway',fork='tower_far_south_highway',shed='tower_roadside_shed';
  const bench=route.startsWith('--track-bench-');
  const returning=route==='--track-ground-return'||bench;
  const early=route==='--yard-shed'||returning,local=route==='--yard-return';
  const arrival=returning?await state():null;
  const pass=async(dir,xy,room)=>{
    const s=await state();
    assert.match(await page.locator('#hint').innerText(),/穿过门口/,JSON.stringify([s.room,s.lastCommand,s.player,s.nearby]));
    await act(dir,touch?xy:'f',room);
  };
  const clock=async seconds=>assert.equal((await state()).desertClock.seconds,seconds);
  const doors=async(screen,iron)=>{
    const {flags}=await saved();
    assert.equal(flags.includes('back_yard_screen_door_open'),screen);
    assert.equal(flags.includes('back_yard_iron_gate_open'),iron);
  };
  const sprint=roadSprint({...ctx,act});
  await doors(false,false);
  if(early){
    await act('open iron gate',[230,132],gate);
    await pass('se',[230,129],yard);
    await doors(false,true);
    await act('open screen door',[407,147],yard);
    await pass('e',[407,147],spare);
    await act('s',[237,282],nw);
    await act('e',[432,101],work,{frame:['companion_standoff',1.28,'from-west']});
    await act('n',[237,58],'closet');
    await act('close closet door',touch?[260,128]:'f','closet');
    await choose(/^鸟笼/);
    await act('open cage',touch?'#held-item':'f','closet');
    await act('open closet door',touch?'#arbor-dark-routes [data-dir="open closet door"]':'f','closet',{score:3});
    if(route!=='--track-bench-items'&&(await state()).heldItem)await click('#clear-hand');
    await act('s',[238,133],work);
    if(bench){
      const {playBenchDetail}=await import('./browser-bench-detail.mjs');
      await playBenchDetail(ctx,route);
      if(route!=='--track-bench-find')return;
    }else{
      await act('examine paper',[310,71],work,{choice:'#paper-edge'});
      await act('look under paper','#paper-edge',work);
      const p=(await state()).objects.find(o=>o.itemId==='screwdriver').pointerShape;
      await act('take screwdriver',touch?[p.x,p.y]:'f',work,{score:1});
    }
    await mark('early-tool');
    await act('w',[31,131],nw);
    await act('n',[223,23],spare);
    await act('w',[50,157],yard);
    await act('nw',[89,48],gate);
    await doors(true,true);
  }else{
    await clock(19125);
    if(local){
      await act('examine screen door',[51,129],spare,{choice:'#room-push-door'});
      await act('open screen door','#room-push-door',spare);
    }else await act('open screen door',[51,153],spare);
    await pass('w',[50,157],yard);
    await doors(true,false);
    await help(/走廊/,'yard-help');
    if(local){
      await act('s',[236,253],'hallway');
      await act('n',[237,24],yard);
      await act('examine stone wall',[239,29],yard,{choice:'#wall-vault'});
      await act('jump over wall','#wall-vault',gate,{frame:['ranch_wall_vault',.58,'vault']});
      await doors(true,false);
      await mark('outside');
      await act('open iron gate',[230,132],gate);
      await pass('se',[230,129],yard);
      await doors(true,true);
      await act('close iron gate',[119,55],yard);
      await doors(true,false);
      await act('examine iron gate',[90,32],yard,{choice:'#room-push-door'});
      await act('open iron gate','#room-push-door',yard);
    }else await act('open iron gate',[87,46],yard);
    await pass('nw',[89,48],gate);
    await doors(true,true);
    if(local){
      await act('se',[230,129],yard);
      await act('e',[407,147],spare);
      await act('close screen door',[63,153],spare);
      await doors(false,true);
      assert.deepEqual((await saved()).itemLoc,original.itemLoc);
      return mark('home');
    }
  }
  if(returning){
    const back=await state();
    assert.equal(back.turns-arrival.turns,bench?19:18);
    assert.equal(back.score-arrival.score,4);
    await mark('gate');
    await sprint('nw',[42,47],entry);
    await mark('crater-back');
    await sprint('nw',[55,110],'base_of_tower');
    await mark('returned');
    const home=await state();
    assert.equal(home.turns-arrival.turns,bench?39:38);
    assert.equal(home.score-arrival.score,4);
    assert.ok(home.inventory.includes('bandage')&&home.inventory.includes('screwdriver'));
    assert.ok(home.roadrunner.visible&&home.roadrunner.rubyOnBox);
    return;
  }
  const departure=early?18915:19185;
  await clock(departure);await mark('gate');
  await sprint('nw',[42,47],entry);
  await help(/塔南/,'fork-help');
  await mark('crater');
  await sprint('w',[40,149],south);
  await help(/电线杆/,'south-help');
  await sprint('s',[240,239],road);
  await sprint('s',[99,241],fork);
  await clock(departure+600);
  await mark('junction');
  assert.equal((await saved()).itemLoc.screwdriver,'inventory');
  if(!early){
    await help(/时间都不够了/,'warning');return;
  }
  await sprint('s',[230,241],shed);
  await clock(19665);const atShed=await mark('shed');
  await help(/隐蔽/,'shed-help');
  await act('examine thin man',async()=>{
    await point(405,122);
    await until(s=>s.navigation.target===shed+':thin-man' && s.navigation.path.length,'走近入口人影');
    await shot('approach');
  },shed,{cost:0,choice:'#shed-listen-to-thin-man'});
  await shot('watch');
  await act('listen to thin man','#shed-listen-to-thin-man',shed);
  await clock(19680);
  await act('examine jeeps',[319,121],shed);
  assert.ok(!(await state()).objects.some(o=>o.id===shed+':thin-man'));
  await act('examine shelter',[405,122],shed);
  await mark('shelter');
  const after=await saved();
  assert.equal(after.itemLoc.screwdriver,'inventory');
  assert.equal(after.itemLoc.skink,'pocket');
  assert.equal(after.score,original.score+4);

  // Replay the actual export, never a state with a manufactured warning.
  await ctx.load(atShed);
  const call='#shed-talk-to-thin-man',second='#shed-talk-to-soldiers';
  await act('examine thin man',[405,122],shed,{cost:0,choice:call});
  assert.match(await page.locator(call).innerText(),/出声/);
  await act('talk to thin man',call,shed,{cost:0,choice:call});
  await tick(350);await shot('alert');
  await ctx.drain();await mark('heard');
  await help(/出声/,'heard-help');
  assert.equal((await state()).objects.some(o=>o.id===shed+':trench'),false);
  await act('examine jeeps',[319,121],shed);
  await help(/壕沟/,'trench-help');
  await act('examine soldiers',[435,132],shed,{choice:second});
  assert.equal(await page.locator(second).innerText(),'再喊一声');
  await shot('trench');
  await act('talk to soldiers',second,shed,{cost:0});
  await until(s=>s.mode==='ending','第二次出声');
  await shot('called-twice');
}

export function roadSprint({point,until,page,touch,touchSession,shot,act,tick}){
  return async(dir,approach,target,cost=10)=>{
    if(approach)await point(...approach);
    const before=await until(s=>s.routeMarker?.exit?.dir===dir&&!s.navigation.path.length,'找路 '+target);
    const m=before.routeMarker;
    await shot('sign-'+target);
    await act('run '+dir,async()=>{
      if(!touch){
        await page.keyboard.down('Shift');
        try{await tick(40);await page.keyboard.press('f');}finally{await page.keyboard.up('Shift');}
      }else{
        const box=await page.locator('canvas').boundingBox();
        const x=box.x+(m.left+m.width/2)*box.width/480,y=box.y+(m.top+m.height/2)*box.height/288;
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
        await page.waitForTimeout(620);
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    },target,{cost});
  };
}
