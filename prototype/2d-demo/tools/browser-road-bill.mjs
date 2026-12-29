import assert from 'node:assert/strict';
import {roadSprint} from './browser-yard-route.mjs';
import {journeyActions} from './browser-tower-journey.mjs';

const key='key_padlock',beak='roadrunner_beak';
const shed='tower_roadside_shed',fork='tower_far_south_highway',road='tower_south_highway';
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
const floor=(s,id)=>s.objects.find(o=>o.itemId===id);
export async function relayKey(ctx,route){
  const {act,state,saved,shot,mark,page,touch,touchSession,until,tick,choose,help,point,drain,click,records}=ctx;
  const sprint=roadSprint(ctx);
  const before=await state();
  const check=async(id,where)=>{
    const s=await state();
    assert.equal(s.score,before.score);
    assert.equal((await saved()).itemLoc[id],where);
    assert.equal(s.inventory.includes(id),where==='inventory');
    assert.equal(bird(s).visualOptions.beakItem===id,where===beak);
    assert.equal(s.objects.filter(o=>o.itemId===id).length,Number(where===s.room));
  };
  const give=async(name,cn)=>{
    await choose(new RegExp('^'+cn));
    const s=await state(),b=bird(s);
    await act('give '+name+' to roadrunner',[b.x,b.y-9],s.room,{frame:['companion_exchange',.28,'give-'+s.room+'-'+name]});
    await check(name==='steel key'?key:name,beak);
  };
  const pick=async(id,command)=>{
    const s=await state(),o=floor(s,id);
    const marker=s.routeMarker;
    if(marker)assert.ok(o.x<marker.left-10||o.x>marker.left+marker.width+10||
      o.y<marker.top-8||o.y>marker.top+marker.height+12,'路牌覆盖实际拾取区');
    await act(command,[o.x,o.y-3],s.room);
    await check(id,'inventory');
  };
  const release=async()=>{
    const s=await state(),b=bird(s);
    await act('ask roadrunner for key',async()=>{
      if(touch){
        const r=await page.locator('canvas').boundingBox();
        const finger={x:r.x+b.x*r.width/480,y:r.y+(b.y-9)*r.height/288,id:0};
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
        await page.waitForTimeout(650);await tick(20);
        await shot('ask');
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await point(b.x,b.y+5);
        await until(s=>!s.navigation.path.length,'走鹃旁');
        for(let i=0;i<10&&(await state()).nearby!=='让它放下钢钥匙';i++)await page.keyboard.press('Tab');
        assert.equal((await state()).nearby,'让它放下钢钥匙');
        await shot('ask');await page.keyboard.press('f');
      }
    },s.room,{cost:0});
    await check(key,s.room);
    await mark('at-feet');await shot('dropped');
    await pick(key,'take steel key');
  };
  assert.equal(before.room,shed);
  await give('steel key','钢钥匙');
  await shot('held-by-bird');await mark('bill');
  await check(key,beak);
  const jewel=route==='--track-bill-ruby';
  if(!jewel){
    await help(/四段.*只能到塔南公路/,'north');
    await sprint('n',[215,151],fork);
    await check(key,beak);
    await shot('junction');
  }
  if(route!=='--track-bill-road'){
    const item=jewel?'ruby':'bandage';
    await give(item,jewel?'红宝石':'绷带');
    await check(key,jewel?shed:fork);
    await shot('traded');await mark('swap');
    await pick(key,'take steel key');
    await give('steel key','钢钥匙');
    await check(item,jewel?shed:fork);
    await shot('returned');
    await pick(item,'take '+item);
    await release();
    await mark('both');
    return;
  }
  await sprint('n',[240,142],road);
  await check(key,beak);
  await mark('last-possible');await shot('last');
  const start=await state();
  assert.equal(start.desertClock.seconds,19665);
  await point(154,120);
  const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='n','临近北口');
  assert.match(near.routeMarker.text,/赶路也来不及/);
  await journeyActions(ctx).label('n');
  const end=await until(s=>s.dead,'到期');
  assert.equal(end.room,road);
  assert.ok(end.flags.includes('desert_time_terminal_river'));
  const lines=await drain();
  records.push({room:end.room,command:end.lastCommand,turns:end.turns,score:end.score,lines});
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);
    if(touch)await click('#ending-next');else await page.keyboard.press('f');
  }
  await click('#ending-restore');
  await until(s=>!s.ending&&!s.dead&&s.room===road,'恢复');await drain();
  await check(key,beak);
  const restored=await state();
  assert.equal(restored.turns,start.turns);
  const b=bird(restored);
  await act('take steel key from roadrunner',[b.x,b.y-9],road);
  await check(key,'inventory');await mark('reclaimed');
}
