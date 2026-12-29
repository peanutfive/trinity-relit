import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const flat='crossroads_southern_desert',west='junction_western_desert',wall='desert_blockhouse',sand='tower_southern_desert';
const arrival=19395;
const tower=[138,102],hills=[429,97];

export async function playDawnFlat(ctx,route){
  const {state,load,point,until,act,sign,tick,mark,help,sprint,preview,check,follow,touch}=ctx;
  const reload=async file=>{await load(file);await tick(550);};
  const free=(m,places)=>{
    for(const [x,y] of places)assert.ok(x<m.left||x>m.left+m.width||y<m.top||y>m.top+m.height,
      m.text+' 遮住 '+[x,y]);
  };
  async function stepBack(x,y){
    const before=await state();
    await point(x,y);
    const after=await until(s=>!s.navigation.path.length,'退回沙地');
    assert.ok(Math.hypot(after.player.x-x,after.player.y-y)<6);
    for(const k of ['room','turns','score','inventory','desertClock'])assert.deepEqual(after[k],before[k]);
  }
  const flatSights=[tower,hills,[231,118],[378,119],[463,173]];
  const wallSights=[[138,157],[159,75],[405,110],[305,109],[338,130],[460,194],[395,264]];
  if(route==='--track-dawn-flat'){
    await check(arrival,423,173);
    await help(/东.*东北.*岔口西侧/,'dawn-help');
    for(const [dir,p,to,feet] of [
      ['e',[474,181],west,[75,209]],
      ['ne',[390,114],west,[132,246]],
      ['n',[219,114],sand,[261,235]],
    ]){
      if(dir!=='e')await reload();
      const warning=touch?/步行来不及.*长按跑 5分/:/只够赶路/;
      free(await sign('e',warning),flatSights);
      await stepBack(298,171);
      free(await preview(dir,p,warning,'opening-'+dir),flatSights);
      if(dir==='e')await sprint(dir,null,to,20);
      else await act('run '+dir,follow(...p),to,{cost:20});
      await check(arrival+300,...feet);
      if(to===west){
        const reverse=(await state()).exits.find(e=>e.dir==='w');
        assert.deepEqual(new Set(reverse.possibleTargets),new Set([wall,flat]));
        await help(/往西.*未必/,'return-'+dir);
      }
      await mark('after-'+dir);
    }
    return;
  }
  if(route==='--track-dawn-sky'){
    await check(arrival);
    for(const [id,p] of [['tower',tower],['mountains',hills]])await act('examine '+id,p,flat);
    for(const [dir,p] of [['nw',[79,118]],['w',[16,175]],['sw',[74,273]],['s',[235,274]],['se',[330,263]]]){
      await act(dir,p,flat,{cost:0});
      free(await sign(dir,/路迹消失/),flatSights);
      await check(arrival+30);
    }
    await stepBack(245,183);
    await preview('n',[231,118],/长按跑|只够赶路/,'escape');
    await sprint('n',null,sand,20);
    await check(arrival+330,261,235);
    await mark('north-after-sights');
    return;
  }
  if(route==='--track-dawn-wall'){
    for(const [dir,p,feet] of [['e',[476,195],[54,131]],['se',[394,280],[125,137]]]){
      if(dir==='se')await reload();
      await check(arrival,414,194);
      await help(/走鹃.*醒来/,'wall-danger');
      free(await sign('e',/来不及折返/),wallSights);
      await stepBack(306,201);
      free(await preview(dir,p,/来不及折返/,'wall-'+dir),wallSights);
      await act('run '+dir,follow(...p),west,{cost:10});
      await check(arrival+150,...feet);
      await help(/西北.*碉堡外/,'wall-back-'+dir);
      await mark('clear-'+dir);
    }
    return;
  }
  const read=async file=>JSON.parse(await readFile(file,'utf8'));
  if(route==='--track-dawn-retry'||route==='--track-dawn-detour'){
    const fromWest=route==='--track-dawn-retry';
    const source=await read(ctx.source);
    const label=fromWest?'回到岔口西侧荒地':'回到十字路口';
    await check(19095);
    if(fromWest){
      await preview('nw',[87,116],/碉堡外/,'before-dog');
      await sprint('nw',null,wall,20);
      await check(19395,363,235);
    }else{
      await preview('s',[249,280],/往返至少跑一程/,'south-road');
      await sprint('s',null,flat);
      await check(19245,231,155);
    }
    const current=await read(await mark('before-alarm'));
    const origin=current.encounterDeparture;
    assert.equal(origin.engine.state.room,fromWest?west:'tower_desert_crossroads');
    const original=fromWest?source.engine:source.encounterDeparture.engine;
    // A new checkpoint has its own timestamp, but retains the exact game state.
    assert.ok(Number.isFinite(Date.parse(origin.engine.savedAt)));
    assert.deepEqual({...origin.engine,savedAt:original.savedAt},original);
    assert.deepEqual(current.portalDeparture,source.portalDeparture);
    await help(new RegExp(label),'retry-hint');
    if(fromWest){
      await point(140,158);
      await until(s=>s.lastCommand==='examine dog','惊醒牧羊犬');
    }else{
      await tick(550);
      await follow(231,118)();
      await until(s=>s.room===wall && s.lastCommand==='run n','赶回墙边');
    }
    await ctx.drain();
    const dead=await until(s=>s.mode==='ending','惊犬结尾');
    assert.ok(dead.flags.includes('blockhouse_terminal_river'));
    assert.equal(dead.turns-current.engine.state.turns,fromWest?0:19);
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      await ctx.click('#ending-next');
    }
    assert.equal(await ctx.page.locator('#ending-portal').innerText(),label);
    const viewport=ctx.page.viewportSize();
    const sizes=touch?[[320,568],[360,480],[844,390],[viewport.width,viewport.height]]:[[viewport.width,viewport.height]];
    for(const [width,height] of sizes){
      await ctx.page.setViewportSize({width,height});
      const layout=await ctx.page.locator('#river-ending').evaluate(host=>{
        const text=host.querySelector('#ending-text');
        const rect=el=>el.getBoundingClientRect().toJSON();
        const buttons=[...host.querySelectorAll('button:not([hidden])')].map(rect);
        return {summary:rect(text),overflow:text.scrollHeight-text.clientHeight,
          line:parseFloat(getComputedStyle(text).lineHeight),buttons};
      });
      const {summary,buttons}=layout;
      assert.equal(buttons.length,4);
      assert.ok(layout.overflow<=1 && summary.height>=layout.line-1,JSON.stringify(layout));
      for(const [i,b] of buttons.entries()){
        assert.ok(b.top>=summary.bottom && b.bottom<=height && b.left>=0 && b.right<=width && b.height>=40,JSON.stringify(layout));
        for(const a of buttons.slice(0,i))assert.ok(a.right<=b.left||a.bottom<=b.top||a.left>=b.right||a.top>=b.bottom);
      }
      if(width!==viewport.width)await ctx.shot('retry-end-'+width);
    }
    await ctx.shot('retry-end');
    ctx.page.once('dialog',d=>d.accept());
    await ctx.click('#ending-portal');
    await until(s=>s.room===origin.engine.state.room&&s.turns===origin.engine.state.turns,label);
    await ctx.drain();await tick(550);
    const retry=await read(await mark('restored'));
    for(const k of ['itemLoc','flags','counters','score','turns','room'])assert.deepEqual(retry.engine.state[k],origin.engine.state[k]);
    for(const k of ['x','y','face'])assert.equal(retry.visual[k],origin.visual[k]);
    assert.equal(retry.encounterDeparture,undefined);
    assert.deepEqual(retry.portalDeparture,source.portalDeparture);
    await ctx.shot('retry-back');
    return;
  }
  if(route==='--track-dawn-apron'){
    for(const [dir,p,feet,back,home] of [
      ['s',[249,280],[231,155],'n',[240,231]],
      ['w',[7,199],[423,173],'e',[56,192]],
    ]){
      if(dir==='w')await reload();
      await check(19095);
      free(await preview(dir,p,/往返至少跑一程/,'apron-'+dir),wallSights);
      await act('run '+dir,follow(...p),flat,{cost:10});
      await check(19245,...feet);
      const quiet=await state();
      assert.ok(!quiet.roadrunner.visible);
      for(const d of ['n','ne','e'])assert.equal(quiet.exits.find(e=>e.dir===d).target,wall);
      await help(/北、东北和东.*碉堡外.*牧羊犬/,'dog-'+dir);
      await mark('sand-'+dir);await tick(550);
      assert.equal((await state()).roadrunner.birdRoom,wall);
      free(await sign(back,/碉堡外.*分/),flatSights);
      await act(back,dir==='s'?[231,118]:[463,173],wall,{cost:30});
      await check(19695,...home);
      const returned=await state();
      assert.ok(returned.roadrunner.visible);
      assert.ok(!returned.objects.some(o=>o.id===wall+':dog'));
      await help(/没有动静/,'quiet-'+dir);
      assert.equal((await read(await mark('empty-'+dir))).encounterDeparture,undefined);
    }
    return;
  }
  if(route==='--track-dawn-alarm'||route==='--track-dawn-recall'){
    const alarm=route==='--track-dawn-alarm';
    await check(19350);
    await help(/碉堡外.*牧羊犬/,'danger');
    await act('examine tower',tower,flat);
    await act('examine mountains',hills,flat);
    if(!alarm){
      await act('examine tower',tower,flat);
      assert.ok((await state()).roadrunner.visible);
    }
    await stepBack(244,175);
    const p=[391,115];
    await preview('ne',p,/碉堡外.*(只够赶路|长按跑)/,'return');
    if(!alarm){
      await sprint('ne',null,wall,20);
      await check(19695,76,209);
      assert.ok(!(await state()).objects.some(o=>o.id===wall+':dog'));
      await mark('recalled');
    }else{
      const before=await state();
      await follow(...p)();
      await until(s=>s.room===wall && s.lastCommand==='run ne','再次抵达碉堡');
      const text=(await ctx.drain()).join('');
      assert.match(text,/走鹃惦记着.*掀起一只眼皮/s);
      assert.doesNotMatch(text,/扩音器|沃尔夫/);
      const lost=await until(s=>s.mode==='ending','重访惊醒牧羊犬');
      assert.equal(lost.turns-before.turns,19);
      assert.ok(lost.flags.includes('blockhouse_terminal_river'));
      ctx.records.push({from:flat,to:wall,command:'run ne',turns:lost.turns,score:lost.score});
      await ctx.shot('interrupted');
    }
    return;
  }
  assert.fail(route);
}
