import assert from 'node:assert/strict';

const corner='ne_of_tower',hill='ranch_foothills',base='base_of_tower';
const feet={e:[61,185],se:[78,165],ne:[111,238]};
const reverse={e:'w',se:'nw',ne:'sw'};

export async function playFoothill(ctx,route){
  const {point,state,load,act,sign,tick,mark,shot,help,page,touch,sprint,drain}=ctx;
  const start=await state();
  async function check(seconds,south,xy){
    const s=await state();
    assert.equal(s.desertClock.seconds,seconds);
    assert.deepEqual(s.inventory,start.inventory);
    assert.equal(await page.locator('.compass').getAttribute('aria-label'),south?'北在下方':'北在上方');
    if(xy)assert.deepEqual([s.player.x,s.player.y],xy);
  }
  async function preview(dir,xy,pattern){
    const before=await state();
    await point(...xy);
    const marker=await sign(dir,pattern);
    const after=await state();
    for(const key of ['room','turns','inventory','desertClock','score'])assert.deepEqual(after[key],before[key]);
    return marker;
  }
  async function fromArrival(key,dir,target,edge){
    if(touch)return act('run '+dir,ctx.follow(...edge),target,{cost:10});
    await act('run '+dir,async()=>{
      await page.keyboard.down('Shift');
      try{
        await page.keyboard.down(key);
        await ctx.until(s=>s.room===target,'落地后直行 '+key);
      }finally{
        await page.keyboard.up(key);
        await page.keyboard.up('Shift');
      }
    },target,{cost:10});
  }
  async function climb(dir,xy){
    await act(dir,xy,hill,{cost:0,choice:'#next'});
    await tick(340);await shot('slope-'+dir);
    await drain();await tick(540);
    const m=await sign(dir,/陡坡/);
    assert.doesNotMatch(m.text,/长按|赶路|跑|步行/);
  }

  if(route==='--track-foothill'){
    await check(18945,true);
    await help(/左或左上.*牧场北麓.*左下.*东面山麓/,'facing-south');
    for(const [dir,xy] of [['e',[3,195]],['se',[77,160]]]){
      if(dir==='se'){await load();await tick(550);}
      await preview(dir,xy,dir==='e'?/← 东 .*牧场北麓/:/↖ 东南 .*牧场北麓/);
      await sprint(dir,null,hill);
      await check(19095,false,feet[dir]);
      await help(/西或西北.*塔东北.*岔路/,'facing-north');
      const entry=await mark('ridge-'+dir);
      await tick(550);
      if(dir==='e'){
        for(const [way,at] of [['ne',[194,156]],['e',[328,177]],['se',[453,196]]])await climb(way,at);
        await check(19095,false);
        for(const [way,at] of [['s',[228,274]],['sw',[78,267]]]){
          const m=await preview(way,at,/去向不定.*步行 7分30秒/);
          assert.doesNotMatch(m.text,/长按|赶路|跑/);
          await shot('fork-'+way);
        }
        await load(entry);await tick(550);
      }
      const back=reverse[dir];
      await sign(back,touch?/塔东北.*长按跑 5分/:/塔东北.*步行 7分30秒/);
      await sprint(back,null,corner,20);
      await check(19395,true,dir==='e'?[58,201]:[109,181]);
      await mark('return-'+back);
      await preview('sw',[368,159],/↗ 西南 .*塔底/);
      await sprint('sw',null,base);
      await check(19545,false);
      await mark('home-'+back);
    }
    return;
  }
  const east='east_of_tower',crater='shallow_crater';
  if(route==='--track-eastward'){
    await check(18945,true);
    await preview('se',[61,119],/↖ 东南 .*塔东/);
    await sprint('se',null,east);
    await check(19095,false,[103,153]);
    await help(/西边.*塔底.*南边.*浅坑.*牧场北麓/,'eastward');
    const branch=await mark('east');
    for(const [dir,xy,backFeet] of [
      ['ne',[406,131],[376,159]],['e',[461,176],[420,177]],['se',[385,253],[352,221]],
    ]){
      await load(branch);await tick(550);
      await preview(dir,xy,/牧场北麓.*往返至少跑一程/);
      await shot('approach-'+dir);
      await sprint(dir,null,hill);
      await check(19245,false,feet[dir]);
      await help(/西南.*西北.*回到塔东/,'return');
      await mark('ridge-'+dir);await tick(550);
      await sign(reverse[dir],/塔东.*分/);
      await sprint(reverse[dir],null,east,20);
      await check(19545,false,backFeet);
      await mark('back-'+dir);
      await preview('w',[4,168],touch?/塔底.*长按跑 2分30秒/:/塔底.*只够赶路/);
      await sprint('w',null,base);
      await check(19695,false,[425,194]);
      await mark('home-'+dir);
    }
    return;
  }
  if(route==='--track-north-slope'){
    await check(18945,true);
    await preview('s',[231,158],/↑ 南 .*塔东/);
    await sprint('s',null,east);
    await check(19095,false,[239,159]);
    const branch=await mark('east');
    await preview('s',[218,284],/南 .*浅坑 ↓ .*分/);
    await sprint('s',null,crater);
    await check(19245,false,[285,118]);
    await help(/北坡通往塔东/,'rim');
    const rim=await mark('crater');await tick(550);
    await sign('n',/↑ 北 .*塔东/);
    await fromArrival('w','n',east,[303,71]);
    await check(19395,false,[237,235]);
    await mark('returned');
    await preview('n',[240,128],/↑ 北 .*塔东北/);
    await sprint('n',null,corner);
    await check(19545,true,[231,191]);
    await mark('home');
    await load(rim);await tick(550);
    await preview('ne',[410,92],touch?/来回都要长按跑/:/来回都得赶路/);
    await sprint('ne',null,hill);
    await check(19395,false,feet.ne);
    await help(/西或西南.*浅坑.*西北.*难辨/,'crater-return');
    await mark('ridge');await tick(550);
    await sprint('sw',null,crater,20);
    await check(19695,false,[375,134]);
    await mark('late');
    await preview('n',[303,71],/赶路也来不及/);
    await shot('late');
    await load(rim);await tick(550);
    await preview('e',[478,124],touch?/来回都要长按跑/:/来回都得赶路/);
    await sprint('e',null,hill);
    await check(19395,false,feet.e);
    await sprint('w',null,crater,20);
    await check(19695,false,[430,139]);
    await mark('late-east');
    await load(branch);await tick(550);
    await act('examine tower',[72,110],east);
    await act('examine mountains',[438,104],east);
    await check(19125,false);
    return;
  }
  assert.fail(route);
}
