import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const crossing='tower_desert_crossroads',highway='tower_southwest_road',flank='sw_of_tower';
const south='tower_southern_desert',wall='desert_blockhouse',base='base_of_tower',east='south_of_tower';
const read=async file=>JSON.parse(await readFile(file,'utf8'));

export async function playBypass(ctx,route){
  const {act,mark,point,sign,sprint,state,help,shot,page,until,touch,load,drain,tick,saved,follow}=ctx;
  async function scout(x,y,dir){
    const start=await state();
    await point(x,y);
    await sign(dir,/分|来不及/);
    assert.equal((await state()).turns,start.turns);
    assert.equal((await state()).room,start.room);
  }
  if(route==='--track-beacon'){
    await help(/到塔底.*三段/,'three');
    const before=await state();
    await shot('return-sign');
    const m=before.routeMarker;
    for(const [x,y] of [[251,141],[228,151],[110,188],[308,169],[418,86],[439,268]]){
      assert.ok(!m || m.left>x || m.left+m.width<x || m.top>y || m.top+m.height<y,
        '返程路牌挡住十字路口 '+[x,y]);
    }
    await point(251,141);
    const center=await until(s=>!s.navigation.path.length,'路口中心');
    assert.equal(center.room,crossing);assert.equal(center.turns,before.turns);
    assert.equal(center.routeMarker,null);
    await scout(418,86,'ne');
    await sprint('ne',null,highway);
    await help(/赶不到塔底/,'two');
    await mark('paved');
    await act('examine road',touch?[187,198]:async()=>{
      await point(260,176);
      await until(s=>!s.navigation.path.length,'查看公路');
      await page.keyboard.press('f');
    },highway);
    await sprint('ne',[415,102],flank);
    await help(/土路.*塔西.*不够/,'last');
    await act('examine road',touch?[165,186]:async()=>{
      await point(286,162);
      await until(s=>!s.navigation.path.length,'查看路面');
      await page.keyboard.press('f');
    },flank);
    await scout(222,104,'n');
    await shot('no-time');
    await mark('late-flank');
    return;
  }
  if(route==='--track-cut'){
    await sprint('w',[37,156],east);
    await help(/往西.*近路/,'west');
    await shot('gravel');
    await sprint('w',[55,170],flank);
    await help(/西南公路/,'turn');
    await mark('flank');
    await sprint('sw',[63,237],highway);
    await help(/十字路口/,'highway');
    await sprint('sw',[62,239],crossing);
    await mark('early-cross');
    await sprint('sw',[57,218],wall);
    assert.equal((await state()).desertClock.seconds,19095);
    const packet=await read(await mark('early-wall'));
    assert.equal(packet.encounterDeparture.engine.state.room,crossing);
    assert.notEqual(packet.engine.state.itemLoc.screwdriver,'inventory');
    return;
  }
  if(route==='--track-frame'){
    await scout(454,84,'ne');
    await sprint('ne',null,base);
    await mark('tower');
    await act('run sw',follow(99,275),flank,{cost:10});
    await sprint('e',[427,164],east);
    await mark('back-at-south');
    await load();
    await sprint('sw',[63,237],highway);
    await sprint('nw',[91,122],south);
    await help(/西南公路.*长路/,'long-return');
    await sprint('se',null,highway,20);
    await mark('returned');
    return;
  }
  const original=await read(ctx.source);
  const start=original.encounterDeparture.engine.state;
  await act('nw',[21,136],south);
  const out=await read(await mark('round-wall'));
  assert.deepEqual(out.encounterDeparture,original.encounterDeparture);
  assert.equal((await state()).roadrunner.visible,false);
  await help(/走鹃.*回到十字路口/,'return-warning');
  await follow(456,247)();
  await until(s=>s.room===wall && s.lastCommand==='run se','返回碉堡');
  const lines=await drain();
  assert.match(lines.join(''),/走鹃惦记着/);
  const end=await until(s=>s.mode==='ending','再次惊犬');
  assert.equal(end.turns-start.turns,30);
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);await ctx.click('#ending-next');
  }
  assert.equal(await page.locator('#ending-portal').innerText(),'回到十字路口');
  await shot('return-retry');
  page.once('dialog',d=>d.accept());
  await ctx.click('#ending-portal');
  await until(s=>s.room===crossing && s.turns===start.turns,'重回十字路口');
  await drain();await tick(550);
  const restored=await saved();
  for(const key of ['itemLoc','flags','counters','score','turns'])assert.deepEqual(restored[key],start[key]);
  await sprint('sw',[57,218],wall);
  await sprint('n',[261,153],south);
  await mark('north-early');
  await act('s',[260,273],wall,{cost:30});
  const late=await state();
  assert.equal(late.desertClock.seconds,19695);
  assert.equal(late.roadrunner.visible,true);
  assert.ok(!late.objects.some(o=>o.id===wall+':dog'));
  await shot('recalled');
  const back=await read(await mark('empty-wall'));
  assert.equal(back.encounterDeparture,undefined);
  assert.deepEqual(back.portalDeparture,original.portalDeparture);
}
