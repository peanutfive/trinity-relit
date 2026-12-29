import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

// Follow the actual south-bank exports. The pocket, clock and underwater
// losses are part of this trip, including different charges on each device.
export async function playShoreKey(ctx,route,offset=0){
  const {act,mark,state,point,until,choose,tick,shot,page,touch,saved,original}=ctx;
  const {label}=journeyActions(ctx);
  const inspect=route==='--track-shore-inspect';
  const stopAtDelivery=route==='--track-handful-full'||route.startsWith('--track-protect-');
  const burden=route==='--track-shore-both'||route==='--track-shore-split';
  const early=offset>0||burden||route==='--track-shore-lens'||route==='--track-shore-pack';
  const start=early?18690+offset:18735;
  const shed='tower_roadside_shed',fork='tower_far_south_highway';
  const time=async seconds=>assert.equal((await state()).desertClock.seconds,seconds);
  const run=(dir,at,to,cost=10)=>act('run '+dir,()=>label(dir,at),to,{cost});
  assert.equal(original.itemLoc.binoculars,'inventory');
  if(early)assert.equal(original.itemLoc.splinter,offset>0||burden||route==='--track-shore-pack'?'inventory':'underwater');
  else assert.equal(original.itemLoc.lantern,'underwater');
  await time(start);
  if(burden){
    await choose(/^绷带/);
    const [x,y]=(await state()).objects.find(o=>o.kind==='companion_bird').drawAt;
    await act('give bandage to roadrunner',[x,y-9],'south_reservoir');
    assert.equal((await saved()).itemLoc.bandage,'roadrunner_beak');
    await shot('cloth');
  }
  await run('sw',[121,226],'southern_foothills');
  await run('s',[237,240],'southern_dirt_road',20);
  await act('nw',[48,121],fork);
  await run('s',[236,240],shed);
  await time(start+615+(burden?15:0));
  if(!early)await mark('shed');
  await choose(/^望远镜/);
  await act('look at shelter through binoculars',touch?(early?[405,135]:[404,120]):async()=>{
    await point(370,157);
    await until(s=>!s.navigation.path.length&&s.nearby==='覆土掩体','靠近掩体');
    await page.keyboard.press('f');
  },shed,{score:3,choice:'#shed-key-look'});
  await tick(720);
  await shot('lens');
  const bird=(await state()).objects.find(o=>o.kind==='companion_bird');
  assert.ok(bird);
  const [bx,by]=bird.drawAt;
  if(burden||offset&&!stopAtDelivery){
    const {collectPair}=await import('./browser-shed-delivery.mjs');
    return collectPair(ctx,route,bird,offset?'ruby':'bandage',start+630+(burden?15:0));
  }
  if(inspect){
    await act('examine steel key',[163,91],shed,{choice:'#shed-key-point'});
    await tick(630);await shot('lock');
    await act('point at key','#shed-key-point',shed,{score:3});
  }else await act('ask roadrunner for key',[bx,by-9],shed,{cost:0,score:3});
  await shot('returned');
  const key=(await state()).objects.find(o=>o.itemId==='key_padlock');
  assert.ok(key);
  if(stopAtDelivery)return key;
  await act('take steel key',touch?(key.drawAt??[key.x,key.y]):async()=>{
    await page.keyboard.down('a');
    try{await until(s=>s.nearby===key.label,'靠近落地钥匙');}
    finally{await page.keyboard.up('a');}
    await page.keyboard.press('f');
  },shed,{score:1});
  await time(start+645+(inspect?30:0));
  // Stay in the same play session. Reloading would stow the glasses.
  if(early){
    const {bringKeyNorth}=await import('./browser-key-north.mjs');
    return bringKeyNorth(ctx);
  }
  await mark('collected');
  const data=await saved();
  assert.equal(data.itemLoc.key_padlock,'inventory');
  assert.equal(data.itemLoc.binoculars,'inventory');
  assert.equal(data.itemLoc.lemming,'cage');
  assert.equal(data.itemLoc.skink,'pocket');
  assert.equal(data.itemLoc.cage,'under_windmill');
  await ctx.help(/四段.*只能到塔南公路/,'shed-budget');
  await run('n',[215,151],fork);
  await ctx.help(/三段.*只能到塔南公路/,'fork-budget');
  await run('n',[240,142],'tower_south_highway');
  await time(19680+(inspect?30:0));
  await mark('northbound');
  await shot('northbound');
  await ctx.help(/两段.*下一段公路的时间都不够/,'road-budget');
  assert.equal((await saved()).itemLoc.key_padlock,'inventory');
}
