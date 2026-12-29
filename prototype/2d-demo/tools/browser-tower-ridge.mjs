import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const east='east_of_tower',ne='ne_of_tower',crater='shallow_crater',ridge='ranch_foothills';
const inbound={e:[61,185],ne:[111,238],se:[78,165]};
const back={e:'w',ne:'sw',se:'nw'};
const near={w:[57,184],sw:[108,229],nw:[82,157]};
const clock=t=>18045+(t-173)*15;
const feet=s=>[s.player.x,s.player.y];

export async function playTowerRidge(context){
  const {page,touch,entry,early,load,checkpoint,state,shot,records,perform,watch,menu,click,press,
    until,point,road,finishEnding,tick}=context;
  const {label,previewLateWalk}=journeyActions(context);
  async function run(dir,at,to,spot,moves=10){
    await tick(550);
    const before=await state();
    if(before.room===east&&dir==='ne'){
      assert.deepEqual(feet(before),[420,177]);
      assert.equal(before.routeMarker?.exit.dir,'e');
      await shot('east-before-turn');
      await point(...at);
      const ready=await until(s=>s.turns!==before.turns||(!s.navigation.path.length&&s.routeMarker?.exit.dir===dir),'塔东直接转向东北');
      records.push({tap:at,feet:feet(ready),room:ready.room,turn:ready.turns,dir:ready.routeMarker?.exit.dir});
      await shot('east-after-turn');
      assert.equal(ready.room,east);assert.equal(ready.turns,before.turns);
      assert.equal(ready.desertClock.seconds,before.desertClock.seconds);
      assert.equal(ready.routeMarker?.exit.dir,dir);
    }
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:moves});
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(s.turns));assert.deepEqual(feet(s),spot);
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===to);
    const bird=s.objects.find(o=>o.kind==='companion_bird');
    assert.ok(bird&&Math.hypot(bird.x-s.player.x,bird.y-s.player.y)>12);
    records.push({from:before.room,dir,to,feet:feet(s),bird:[bird.x,bird.y],turn:s.turns});
    return lines.join('');
  }
  async function save(name,origin,turn){
    const before=await state(),saved=await checkpoint(name);
    assert.deepEqual(feet(await state()),feet(before));assert.equal(saved.turns,turn);
    if(origin)assert.equal(saved.counters.ranch_foothills_origin,origin);
    await shot(name);return saved;
  }
  async function view(noun,hit,turn,focus){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    const command='look at '+noun+' through binoculars';
    const {lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        const o=(await state()).objects.find(o=>o.id===ridge+':'+noun);
        await point(o.x,o.y);await until(s=>!s.navigation.path.length&&s.nearby===o.label,'靠近'+o.label);
        await page.keyboard.press('f');
      }
      await until(s=>s.lastCommand===command&&s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>1,noun);
      await shot(noun+'-view');
    },{delta:1,to:ridge});
    assert.match(lines.join(''),/调好焦距/);
    const saved=await save(noun+'-focused',3,turn);
    assert.equal(saved.itemLoc.binoculars,'inventory');assert.equal(saved.counters.binoculars_shore_target,focus);
  }
  const start=await load(entry);
  assert.equal(start.turns,266);assert.equal(start.itemLoc.binoculars,'inventory');
  assert.match(await run('e',[425,194],east,[58,175]),/远处的光照亮/);
  await save('east-with-glass',null,276);await watch(clock(276));
  assert.match(await run('e',[417,177],ridge,inbound.e),/提前熄灭.*第三道亮光/s);
  const late=await save('ridge-with-glass',3,286);assert.equal(late.counters.desert_flare_count,3);
  await watch(clock(286));await view('mountains',[375,55],287,10);await view('foothills',[263,97],288,11);

  // Three western approaches to the ridge, with different saved return paths.
  for(const [toward,approach,region,arrival,origin,routes] of [
    ['e',[425,194],east,[58,175],3,[['e',[417,177],[420,177]],['ne',[368,158],[376,159]],['se',[353,219],[352,221]]]],
    ['se',[411,258],crater,[42,140],4,[['e',[425,129],[430,139]],['ne',[385,117],[375,134]]]],
    ['ne',[314,137],ne,[338,183],5,[['e',[55,202],[58,201]],['se',[116,177],[109,181]]]],
  ]){
    await load(early);await run(toward,approach,region,arrival);
    for(const [i,[dir,at,returned]] of routes.entries()){
      await run(dir,at,ridge,inbound[dir]);
      await save('ridge-from-'+region+'-'+dir,origin,193+i*30);
      const reverse=back[dir];
      await run(reverse,near[reverse],region,returned,20);
      await shot('return-'+region+'-'+reverse);
    }
  }
  await load(entry);await run('e',[425,194],east,[58,175]);
  await save('before-walk',null,276);
  const before=await previewLateWalk('e');
  const {s}=await road('e',ridge,{to:east,delta:13});
  assert.ok(s.flags.includes('desert_time_terminal_river'));
  await finishEnding(s,before,'walk');
}
