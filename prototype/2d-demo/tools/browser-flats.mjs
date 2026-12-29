import assert from 'node:assert/strict';

const bend='nw_of_tower',east='tower_eastern_desert',ridge='tower_eastern_foothills';
const outer='tower_outer_road',north='tower_northern_desert';

export async function playFlats(ctx,route){
  const {act,point,mark,state,sprint,sign,help,shot,load,drain,tick,touch}=ctx;
  const start=await state();
  const clock=async seconds=>assert.equal((await state()).desertClock.seconds,seconds);
  async function approach(dir,xy,pattern){
    const before=await state();
    await point(...xy);
    const marker=await sign(dir,pattern);
    const after=await state();
    assert.equal(after.room,before.room);
    assert.equal(after.turns,before.turns);
    assert.deepEqual(after.desertClock,before.desertClock);
    assert.deepEqual(after.inventory,before.inventory);
    return marker;
  }
  async function refuse(dir,xy,room){
    await act(dir,xy,room,{cost:0,choice:'#next'});
    await tick(330);await shot('blocked-'+dir);
    await drain();await tick(540);
    const marker=await sign(dir,/路迹消失|陡坡/);
    assert.doesNotMatch(marker.text,/长按|步行|赶路|Shift/);
  }
  if(route==='--track-north'){
    await clock(19245);
    await help(/矮桩.*北面荒地/,'posts');
    await approach('n',[197,105],touch?/来回都要长按跑/:/Shift\+F.*来回/);
    await sprint('n',null,north);
    await clock(19395);
    await help(/灯光公路.*向东/,'return');
    const checkpoint=await mark('north');
    await refuse('n',[234,116],north);
    await clock(19395);
    for(const [dir,xy] of [['s',[232,274]],['e',[461,174]]]){
      if(dir==='e'){
        await load(checkpoint);await tick(550);
        await act('examine tower',[461,78],north);
        await act('examine mountains',[375,85],north);
      }
      await approach(dir,xy,touch?/长按跑 5分/:/只够赶路/);
      await sprint(dir,null,outer,20);
      await clock(dir==='e'?19725:19695);
      assert.deepEqual((await state()).inventory,start.inventory);
      await mark('return-'+dir);
    }
    return;
  }
  if(route==='--track-east'){
    for(const [dir,xy,back] of [['e',[472,152],'w'],['ne',[454,108],'sw']]){
      if(dir==='ne'){await load();await tick(550);}
      await clock(19245);
      await approach(dir,xy,touch?/来回都要长按跑/:/Shift\+F.*来回/);
      await sprint(dir,null,east);
      await clock(19395);
      await help(/西南.*灯光公路/,'compass-'+dir);
      const checkpoint=await mark('east-'+dir);
      if(back==='w'){
        await refuse('ne',[377,113],east);
        await approach('s',[236,274],/去向不定/);
        await shot('wandering');
        await load(checkpoint);await tick(550);
      }
      await tick(550); // restore temporarily protects the arrival from a held key
      await sign(back,touch?/长按跑 5分/:/只够赶路/);
      if(touch)await act('run '+back,ctx.follow(...(back==='w'?[17,171]:[138,273])),outer,{cost:20});
      else await sprint(back,null,outer,20);
      await clock(19695);
      assert.deepEqual((await state()).inventory,start.inventory);
      await mark('back-'+back);
    }
    return;
  }
  if(route==='--track-ridge' || route==='--track-spurs'){
    await clock(18795);
    await sprint('nw',[18,131],bend);
    const viaNorth=route==='--track-ridge';
    await sprint(viaNorth?'n':'ne',viaNorth?[231,112]:[265,100],east);
    await clock(19095);
    await help(/西南.*塔西北.*迷路/,'tower-trail');
    const checkpoint=await mark(viaNorth?'east':'spur');
    await approach('w',[17,169],/去向不定/);
    await shot('west-fork');
    if(!viaNorth){
      for(const [dir,xy] of [['s',[236,274]],['sw',[139,269]]]){
        if(dir==='sw'){await load(checkpoint);await tick(550);}
        else await approach(dir,xy,/塔西北/);
        await sprint(dir,null,bend,20);
        await clock(19395);
        await mark('return-'+dir);
      }
      return;
    }
    await approach('e',[461,172],touch?/来回都要长按跑/:/Shift\+F.*来回/);
    if(touch){
      await shot('sign-'+ridge);
      await act('run e',ctx.follow(461,172),ridge,{cost:20});
    }else await sprint('e',null,ridge,20);
    await clock(19395);
    const west=await sign('w',/东面荒地/);
    assert.ok(west.left>319 || west.left+west.width<319 || west.top>186 || west.top+west.height<186,
      '西返路牌不能挡住东北坡下的空地');
    await shot('ridge-arrival');
    await help(/碎石坡.*向西.*东面荒地/,'slope');
    await mark('ridge');
    await refuse('e',[462,180],ridge);
    await refuse('n',[207,156],ridge);
    const sw=await approach('sw',[129,268],/去向不定.*步行来不及/);
    assert.doesNotMatch(sw.text,/长按|Shift/);
    await shot('slow-fork');
    await act('examine foothills',[395,124],ridge);
    await act('examine mountains',[414,72],ridge);
    await act('examine tower',[45,137],ridge);
    await approach('w',[16,185],touch?/长按跑.*来不及折返/:/只够跑去.*来不及折返/);
    await sprint('w',null,east,20);
    await clock(19740);
    await help(/西边.*未必.*来不及/,'nightfall');
    assert.deepEqual((await state()).inventory,start.inventory);
    await mark('back-from-ridge');
    return;
  }
  if(route==='--track-bearing' || route==='--track-rise'){
    const base='base_of_tower',above='north_of_tower',corner='ne_of_tower';
    const facingSouth=async expected=>{
      assert.equal(await ctx.page.locator('.compass').evaluate(c=>c.classList.contains('south-view')),expected);
    };
    const northRoute=route==='--track-bearing';
    const room=northRoute?above:corner;
    const dir=northRoute?'n':'ne';
    await approach(dir,northRoute?[184,126]:[344,126],/分/);
    await sprint(dir,null,room);
    await clock(18945);
    await facingSouth(true);
    await help(northRoute?/北在下方.*往左.*塔东北/:/北在下方.*右上方.*西南/,'orientation');
    const entry=await mark('reversed');
    if(northRoute){
      await approach('e',[18,174],/← 东 .*塔东北/);
      await sprint('e',null,corner);
      await facingSouth(true);
      await sign('w',/西 .*塔北 →/);
      await sprint('w',null,above);
      await approach('s',[265,118],/↑ 南 .*塔底/);
      await sprint('s',null,base);
      await clock(19395);
      await facingSouth(false);
      await mark('home');
      await load(entry);await tick(550);
    }
    for(const way of northRoute?['ne']:['n','ne']){
      if(!northRoute && way==='ne'){await load(entry);await tick(550);}
      const target=way==='n'?[230,275]:northRoute?[118,268]:[108,271];
      await approach(way,target,way==='n'?/北 .*山麓 ↓/:/↙ 东北 .*山麓/);
      await sprint(way,null,ridge);
      await facingSouth(false);
      await help(northRoute?/西南.*塔北/:/南或西南.*塔东北/,'return-'+way);
      await mark('approach-'+way);await tick(550);
      const back=way==='n'?'s':'sw';
      await sign(back,northRoute?/塔北/:/塔东北/);
      await sprint(back,null,room,20);
      await facingSouth(true);
      await clock(19395);
      const last=northRoute?'s':'sw';
      await approach(last,northRoute?[265,118]:[368,159],northRoute?/↑ 南 .*塔底/:/↗ 西南 .*塔底/);
      await sprint(last,null,base);
      await clock(19545);
      await facingSouth(false);
      assert.deepEqual((await state()).inventory,start.inventory);
      await mark('home-'+way);
    }
    return;
  }
  assert.fail(route);
}
