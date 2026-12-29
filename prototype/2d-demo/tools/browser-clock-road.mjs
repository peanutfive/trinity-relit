import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

// Two independent player exports from the shed. No clock adjustment or
// inventory construction: in both cases north is already out of reach.
export async function playClockRoad(ctx,route){
  const {mark,page,state,point,until,shot,tick,records,source,touch,load,drain,click,saved,original}=ctx;
  if(route==='--track-clock-early')return tryEarlyRoad(ctx);
  const {label}=journeyActions(ctx);
  const highway='tower_south_highway',fast=route==='--track-clock-inspect';
  const before=await state(),time=fast?19710:19680;
  const hold=async (x,y)=>{
    const b=await page.locator('canvas').boundingBox();
    await ctx.touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
    await page.waitForTimeout(620);
    await ctx.touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const unchanged=async name=>{
    const s=await state(),resume=await saved();
    assert.equal(s.mode,'exploring');assert.equal(s.room,highway);
    assert.equal(s.desertClock.seconds,time);assert.equal(s.turns,before.turns);
    assert.deepEqual(s.inventory,before.inventory);assert.equal(s.score,before.score);
    assert.ok(s.roadrunner.visible);
    for(const k of ['turns','score','flags','itemLoc','counters'])assert.deepEqual(resume[k],original[k],k);
    records.push({room:s.room,turns:s.turns,name,feet:[s.player.x,s.player.y]});
  };
  await unchanged('entry');
  const approach=async()=>{
    const s=await until(s=>s.dead||(!s.navigation.path.length&&s.routeMarker?.exit?.dir==='n'),'靠近北路');
    assert.ok(!s.dead);
    assert.match(s.routeMarker.text,/赶路也来不及/);
    assert.ok(s.player.x>136&&s.player.x<172&&s.player.y>=133&&s.player.y<167);
    await shot('preview');
    await unchanged('approach');
  };
  // A tap well beyond the traveller must reach the painted road first.
  if(fast&&touch)await hold(154,120);
  else if(fast){
    await page.keyboard.down('Shift');
    try{await point(154,120);}finally{await page.keyboard.up('Shift');}
  }else await point(154,120);
  await approach();
  if(!touch){
    await load(source);
    if(fast)await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    try{
      await tick(3100);
      await approach();
      const {player:p}=await state();
      await page.keyboard.down('w');await tick(400);
      assert.equal((await state()).player.y,p.y);
    }finally{
      await page.keyboard.up('w');
      if(fast)await page.keyboard.up('Shift');
    }
  }
  await ctx.help(/下一段公路/,'check');
  await mark('by-tower');
  await unchanged('resume');
  const wait=await state();
  if(touch||fast)await label('n',null,fast);
  else{
    await page.keyboard.down('ArrowUp');
    try{await until(s=>s.dead,'再次前行');}
    finally{await page.keyboard.up('ArrowUp');}
  }
  const end=await until(s=>s.dead,'时限');
  assert.equal(end.room,highway);
  assert.equal(end.lastCommand,fast?'run n':'n');
  assert.equal(end.turns-before.turns,fast?5:7);
  assert.equal(end.desertClock.seconds,19785);
  assert.equal(end.score,before.score);
  const lines=await drain();
  assert.match(lines.join(''),/第三道亮光/);
  records.push({room:end.room,command:end.lastCommand,turns:end.turns,score:end.score,lines});
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);
    if(touch)await click('#ending-next');else await page.keyboard.press('f');
  }
  await shot('river');
  await click('#ending-restore');
  await until(s=>!s.ending&&!s.dead&&s.room===highway,'恢复');await drain();
  await unchanged('restored');
  const {player:p}=await state();
  assert.deepEqual([p.x,p.y],[wait.player.x,wait.player.y]);
  await shot('restored');
}

async function tryEarlyRoad(ctx){
  const {page,touch,act,point,state,until,tick,shot,mark}=ctx;
  const road='tower_south_highway';
  const start=await state();
  const step=async(dir,room,at)=>{
    await tick(560);
    await act(dir,async()=>{
      if(touch){
        if((await state()).routeMarker?.exit?.dir!==dir)await point(...at);
        const approach=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'触屏先沿公路靠近');
        assert.match(approach.routeMarker.text,/长按跑/);
        await point(...at);
      }else{
        const key=dir==='n'?'w':'s';
        await page.keyboard.down(key);
        try{await until(s=>s.room===room,'沿弯路只按 '+key);}
        finally{await page.keyboard.up(key);}
      }
    },room,{cost:20});
    await shot('arrival-'+dir+'-'+room);
  };
  await step('s',road,[240,275]);
  await step('s','tower_far_south_highway',[89,273]);
  await step('n',road,[240,111]);
  await step('n','south_of_tower',[154,117]);
  const end=await state();
  assert.equal(end.turns,start.turns+80);
  assert.equal(end.score,start.score);
  assert.deepEqual(end.inventory,start.inventory);
  await mark('daylight-return');
}
