import assert from 'node:assert/strict';

const crater='shallow_crater',flat='highway_eastern_desert';

export async function playWashes(ctx,route){
  const {point,state,load,act,sign,tick,mark,shot,help,sprint}=ctx;
  const start=await state();
  async function check(seconds,x,y){
    const s=await state();
    assert.equal(s.desertClock.seconds,seconds);
    assert.deepEqual(s.inventory,start.inventory);
    if(x!==undefined)assert.deepEqual([s.player.x,s.player.y],[x,y]);
  }
  async function preview(dir,xy,pattern,name){
    const before=await state();
    await point(...xy);
    const marker=await sign(dir,pattern);
    const after=await state();
    for(const k of ['room','turns','inventory','desertClock','score'])assert.deepEqual(after[k],before[k]);
    if(name)await shot(name);
    return marker;
  }
  if(route.startsWith('--track-ring-')){
    const {playTowerJunctions}=await import('./browser-tower-junctions.mjs');
    return playTowerJunctions({...ctx,check,preview},route);
  }
  if(route.startsWith('--track-still-')){
    const {playStillWall}=await import('./browser-still-wall.mjs');
    return playStillWall({...ctx,check,preview},route);
  }
  if(route.startsWith('--track-dawn-')){
    const {playDawnFlat}=await import('./browser-dawn-flat.mjs');
    return playDawnFlat({...ctx,check,preview},route);
  }
  if(route.startsWith('--track-west-')){
    const {playWestFlat}=await import('./browser-west-flat.mjs');
    return playWestFlat({...ctx,check,preview},route);
  }
  const road='tower_south_highway',fork='tower_far_south_highway',south='south_of_tower';
  const ambiguous=async()=>{
    const s=await state();
    for(const d of ['n','ne'])assert.equal(s.exits.find(e=>e.dir===d).possibleTargets?.length,2);
    await preview('n',[237,112],/去向不定/,'north-fork');
    await preview('ne',[394,115],/去向不定/,'northeast-fork');
  };
  if(route==='--track-east-shoulder'){
    await check(18345);
    await preview('s',[239,279],/公路东侧荒地/);
    await sprint('s',null,flat);
    await preview('w',[6,172],/塔南公路/,'pavement');
    await sprint('w',null,road,20);
    await check(18795,423,181);
    await help(/三条沙路/,'shoulder');
    const shoulder=await mark('road');
    for(const [dir,edge,x,y,back,rx,ry] of [
      ['e',[474,178],57,177,'w',423,181],
      ['ne',[367,112],124,236,'sw',320,148],
      ['se',[415,280],110,146,'nw',364,234],
    ]){
      await load(shoulder);await tick(550);
      if(dir==='e'){
        await shot('road-clearance');
        await point(275,190);
        const inland=await ctx.until(s=>!s.navigation.path.length,'从路肩回到空地');
        assert.equal(inland.room,road);
        assert.ok(Math.hypot(inland.player.x-275,inland.player.y-190)<5);
        await check(18795);
      }
      await preview(dir,edge,/公路东侧荒地/,'shoulder-'+dir);
      await sprint(dir,null,flat);
      await check(18945,x,y);
      await help(/西北、正西或西南.*塔南公路.*难辨/,'road-'+dir);
      const start=await mark('from-road-'+dir);
      for(const d of ['w','sw','nw'])assert.equal((await state()).exits.find(e=>e.dir===d).target,road);
      if(dir==='e'){
        await ambiguous();
        await load(start);
      }
      await tick(550);
      await sign(back,/塔南公路.*分/);
      await sprint(back,null,road,20);
      await check(19245,rx,ry);
      await mark('return-'+back);
    }
    return;
  }
  if(route==='--track-road-forks'){
    await check(18345);
    await sprint('w',[37,156],south);
    await help(/东南是荒地/,'tower-south');
    const below=await mark('south');await tick(550);
    await preview('se',[400,282],/公路东侧荒地/,'from-south');
    await sprint('se',null,flat);
    await check(18645,110,146);
    await help(/西北走.*塔南。/,'towards-tower');
    await sign('nw',/塔南 ·/);
    await sprint('nw',null,south,20);
    await check(18945,343,235);
    await mark('returned-south');
    await load(below);await tick(550);
    await sprint('s',[240,239],road);
    for(const [x,y] of [[106,225],[94,246]]){
      await point(x,y);
      const step=await ctx.until(s=>!s.navigation.path.length,'沿南向路面向前');
      assert.ok(Math.hypot(step.player.x-x,step.player.y-y)<5);
      await check(18645);
    }
    await shot('south-clearance');
    await sprint('s',null,fork);
    await check(18795);
    await help(/东北是荒地.*东南是土路/,'road-fork');
    await preview('ne',[411,140],/公路东侧荒地/,'fork-ne');
    await sprint('ne',null,flat);
    await check(18945,124,236);
    await help(/西南.*南部公路岔口/,'return-fork');
    await ambiguous();
    await preview('nw',[67,114],/去向不定/,'tower-fork');
    await preview('sw',[78,277],/公路岔口/,'road-return');
    await sprint('sw',null,fork,20);
    await check(19245,361,166);
    await mark('returned-fork');
    return;
  }
  if(route==='--track-south-bank'){
    const bank='south_reservoir',hills='southern_foothills';
    for(const [dir,edge,x,y] of [
      ['e',[462,152],73,195],['s',[267,273],180,195],
      ['se',[372,254],103,184],['sw',[96,257],242,197],
    ]){
      if(dir!=='e'){await load();await tick(550);}
      await check(18930);
      const m=await preview(dir,edge,/南部山麓.*分/,'bank-'+dir);
      // These are walkable return steps. A sign here spends twenty beats instead.
      for(const [px,py] of [[352,146],[230,168],[146,193],[309,176],[300,60],[300,95],edge]){
        assert.ok(px<m.left || px>m.left+m.width || py<m.top || py>m.top+m.height,
          dir+' 路牌拦住岸边 '+px+','+py);
      }
      await act('run '+dir,ctx.follow(...edge),hills,{cost:10});
      await check(19080,x,y);
      await help(/东北.*水库南岸/,'bank-hills');
      if(dir!=='sw')await preview('ne',[225,168],/东北 · 水库南 ·/);
      assert.equal((await sign('ne',/东北 · 水库南 ·/)).exit.target,bank);
      await sprint('ne',null,bank,20);
      await check(19380,126,218);
      await mark('back-on-bank-'+dir);
    }
    return;
  }
  if(route==='--track-south-loop'){
    const hills='southern_foothills',dirt='southern_dirt_road';
    await check(18345);
    await preview('s',[239,279],/公路东侧荒地/);
    await sprint('s',null,flat);
    await preview('se',[411,278],/南部山麓/,'approach');
    await sprint('se',null,hills,20);
    await check(18795,103,184);
    await help(/西北.*未必.*土路往北.*十五分钟/,'detour');
    const rise=await mark('upland');await tick(550);
    await sign('nw',/去向不定/);
    await preview('w',[9,213],/去向不定/,'plain');
    await preview('n',[180,157],/去向不定/,'ridge');
    for(const [dir,at] of [['ne',[225,168]],['e',[329,194]],['se',[389,222]]]){
      if(dir==='se'){
        await point(368,231);
        const p=await ctx.until(s=>!s.navigation.path.length,'沿东坡脚向下');
        assert.equal(p.mode,'exploring');
        assert.ok(Math.hypot(p.player.x-368,p.player.y-231)<5);
      }
      await act(dir,at,hills,{cost:0,choice:'#next'});
      await tick(325);await shot('rocks-'+dir);
      await ctx.drain();await tick(550);
      const m=await sign(dir,/陡坡/);
      assert.doesNotMatch(m.text,/步行|长按|赶路/);
    }
    await point(242,244);
    const clear=await ctx.until(s=>!s.navigation.path.length,'坡脚转向南边');
    assert.equal(clear.mode,'exploring');
    assert.ok(Math.hypot(clear.player.x-242,clear.player.y-244)<5);
    await check(18795);
    for(const [dir,p] of [['s',[264,278]],['sw',[111,271]]]){
      await load(rise);await tick(550);
      await preview(dir,p,/南部土路/,'down-'+dir);
      await sprint(dir,null,dirt,20);
      await check(19095,359,147);
      if(dir==='s'){
        await act('s',[240,274],dirt,{cost:0,choice:'#next'});
        await tick(350);await shot('no-track');
        await ctx.drain();await tick(550);
        await sign('s',/路迹消失/);
      }
      await preview('n',[237,117],/公路东侧荒地/,'north-'+dir);
      await sprint('n',null,flat,20);
      await check(19395,239,237);
      await help(/往南能回到土路/,'after-loop');
      await mark('circuit-'+dir);
    }
    return;
  }
  if(route==='--track-washes'){
    await check(19245,285,118);
    await help(/南边和西南.*干沟/,'washes');
    for(const [dir,xy,entry,x,y] of [['s',[252,283],'n',237,154],['sw',[42,283],'ne',364,148]]){
      if(dir==='sw'){await load();await tick(550);}
      await preview(dir,xy,/公路东侧荒地.*来回都/,'wash-'+dir);
      await sprint(dir,null,flat);
      await check(19395,x,y);
      const at=await mark('sand-'+dir);
      await tick(550);
      await sign(entry,/浅坑.*(只够赶路|长按跑 5分)/);
      if(dir==='s'){
        await help(/北或东北.*浅坑.*西北和西南.*迷路/,'return');
        for(const [way,spot] of [['sw',[94,264]],['nw',[79,119]],['e',[462,178]]])
          await preview(way,spot,/去向不定/,'fork-'+way);
        await act('examine tower',[79,100],flat);
        await act('examine mountains',[437,98],flat);
        await check(19425);
        await shot('observed');
      }
      for(const [back,p,xx,yy] of [['n',[251,111],237,241],['ne',[411,111],98,246]]){
        await load(at);await tick(550);
        if(back!==entry)await preview(back,p,/浅坑/,'across-'+dir);
        await sprint(back,null,crater,20);
        await check(19695,xx,yy);
        await mark('late-'+dir+'-'+back);await tick(550);
        await sign(back==='n'?'s':'sw',/赶路也来不及/);
      }
    }
  }
}
