import assert from 'node:assert/strict';
import {roadSprint} from './browser-yard-route.mjs';

export async function playVault(ctx,route,arrivalDelay=0){
  const {original,act,saved,state,until,mark,touch,page,touchSession,point,shot,tick}=ctx;
  const sprint=roadSprint(ctx),yard='back_yard',outer='nw_ranch';
  const birdDelays={'--track-vault-gem':30,'--track-vault-close':45,'--track-vault-call':30,'--track-vault-pair':75};
  const ruby=Object.hasOwn(birdDelays,route),offset=birdDelays[route]??arrivalDelay;
  const time=async seconds=>assert.equal((await state()).desertClock.seconds,seconds+offset);
  assert.equal(original.itemLoc.splinter,'inventory');
  if(ruby){
    const {bringGem}=await import('./browser-shed-gem.mjs');
    await bringGem(ctx,route);
  }
  await time(18045);
  await sprint('se',[438,275],'shallow_crater');
  await sprint('se',[422,275],outer);
  await time(18345);
  const atWall=async()=>{
    await point(329,91);
    await until(s=>s.nearby==='石围墙'&&!s.navigation.path.length,'走到西北墙边');
  };
  const hint=()=>page.locator('#hint').innerText();
  const hold=async(x,y,cancel=false)=>{
    const b=await page.locator('canvas').boundingBox();
    const finger=(x,y)=>[{x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:0}];
    const send=(type,touchPoints)=>touchSession.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',finger(x,y));
    await page.waitForTimeout(620);
    await tick(30);
    assert.match(await hint(),/松开.*翻过石墙/);
    if(cancel){
      await send('touchMove',finger(x+23,y));
      await send('touchMove',finger(x,y));
    }
    await send('touchEnd',[]);
  };
  const select=async()=>{
    await page.keyboard.press('Tab');
    await until(s=>s.nearby==='翻过石墙','换为翻墙');
    assert.match(await hint(),/翻过石墙/);
    const s=await state();
    assert.equal(s.player.facing,s.room===outer?'down':'up');
    await shot('grip');
    await page.keyboard.press('f');
  };
  const jump=async(to,input,label,feet)=>{
    const before=await state();
    await act('jump over wall',async()=>{
      if(typeof input==='function')await input();else await ctx.click(input);
      await until(s=>s.narrative.currentEvent==='ranch_wall_vault','翻越起跳');
      const skip=await page.locator('#skip-event').boundingBox();
      const canvas=await page.locator('canvas').boundingBox();
      assert.ok(skip && skip.x+skip.width<canvas.x+canvas.width*.44,'跳过按钮挡住后院墙顶');
    },to,{frame:['ranch_wall_vault',.32,label]});
    const landing=await state();
    assert.deepEqual(landing.inventory,before.inventory);
    assert.equal(landing.roadrunner.birdRoom,to);
    assert.deepEqual([landing.player.x,landing.player.y],feet);
    assert.ok(!(await saved()).flags.includes('back_yard_iron_gate_open'));
    await shot(label+'-landing');
  };
  const north=[239,58],west=[329,91];
  if(route==='--track-vault-look'){
    if(!touch)await atWall();
    await act('examine wall',touch?[335,117]:'f',outer,{choice:'#wall-vault'});
    await jump(yard,'#wall-vault','after-look',north);
    await time(18375);
    await jump(outer,touch?()=>hold(237,29):select,'return',west);
    await time(18390);
    await mark('back-at-stones');
    return;
  }
  if(touch){
    await hold(335,117,true);
    await tick(420);
    assert.ok(!(await state()).navigation.path.length);
  }else{
    await atWall();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    assert.match(await hint(),/观察/);
  }
  await time(18345);
  await jump(yard,touch?()=>hold(335,117):select,'across',north);
  await time(18360);
  assert.match(await hint(),touch?/长按.*翻过石墙/:/Tab/);
  await mark('inside-wall');
  await act('s',[236,253],'hallway');
  await act('s',[236,273],'sw_yard');
  await act('e',[465,92],'se_yard');
  await act('n',[181,16],'front_deck');
  await act('e',[370,146],'front_yard');
  await act('se',[476,279],'south_reservoir');
  if(ruby){
    const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
    const shore=await state();
    await point(435,44);
    const following=await until(s=>bird(s)?.x>153&&bird(s).visualOptions.pose==='run','走鹃沿岸追上');
    assert.equal(bird(following).visualOptions.beakItem,'ruby');
    await shot('bank-run');
    const turn=await until(s=>!s.navigation.path.length&&bird(s)?.visualOptions.pose!=='run','在风车前停步');
    assert.equal(turn.turns,shore.turns);
    assert.ok(bird(turn).x>310&&bird(turn).x<384,'走鹃应在风车西边的弯道等候');
    assert.equal(bird(turn).visualOptions.beakItem,'ruby');
    await shot('bank-turn');
  }
  await sprint('ne',ruby?null:[435,44],'under_windmill');
  await time(18600);
  await mark('early-ladder');
  if(ruby){
    assert.equal((await saved()).itemLoc.ruby,'roadrunner_beak');
    const {playPool}=await import('./browser-pool.mjs');
    await playPool(ctx,'--track-pool-gather',offset);
    const bank=await saved();
    assert.equal(bank.itemLoc.ruby,'roadrunner_beak');
    assert.equal(bank.score,original.score+2);
    await shot('reunion');
    const {playShoreKey}=await import('./browser-shore-key.mjs');
    await playShoreKey({...ctx,original:bank},route,offset);
  }
}
