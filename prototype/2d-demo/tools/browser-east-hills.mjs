import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const north='north_of_tower',ne='ne_of_tower',ridge='tower_eastern_foothills';
const clock=t=>18045+(t-173)*15;
const feet=s=>[s.player.x,s.player.y];
const toNorth=['n',[172,151],north,[261,150]],toNE=['ne',[314,137],ne,[338,183]];
const fromNorth=['ne',[142,235],ridge,[156,238]];

export async function playEastHills(context){
  const {page,touch,entry,early,load,checkpoint,state,shot,records,perform,watch,menu,click,press,
    until,point,road,finishEnding,tick}=context;
  const {label,previewLateWalk}=journeyActions(context);
  async function run(dir,at,to,spot,moves=10){
    await tick(550);
    const before=await state();
    const m=before.routeMarker;
    if(m&&m.exit?.dir!==dir&&at[0]>m.left-12&&at[0]<m.left+m.width+12&&at[1]>m.top-12&&at[1]<m.top+m.height+12){
      await point(243,190);
      await until(s=>!s.navigation.path.length,'绕开来路标识');
    }
    const {s,lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:moves});
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,clock(s.turns));assert.deepEqual(feet(s),spot);
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===to);
    const bird=s.objects.find(o=>o.kind==='companion_bird');
    assert.ok(bird&&Math.hypot(bird.x-s.player.x,bird.y-s.player.y)>12);
    assert.equal(await page.locator('.compass').getAttribute('aria-label'),to===ridge?'北在上方':'北在下方');
    records.push({from:before.room,dir,to,feet:feet(s),bird:[bird.x,bird.y],turn:s.turns});
    return lines.join('');
  }
  async function save(name,origin,turn){
    const before=await state(),saved=await checkpoint(name);
    assert.deepEqual(feet(await state()),feet(before));assert.equal(saved.turns,turn);
    if(origin)assert.equal(saved.counters.eastern_foothills_origin,origin);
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
    const saved=await save(noun+'-focused',1,turn);
    assert.equal(saved.itemLoc.binoculars,'inventory');assert.equal(saved.counters.binoculars_shore_target,focus);
  }
  const start=await load(entry);
  assert.equal(start.turns,266);assert.equal(start.itemLoc.binoculars,'inventory');
  assert.match(await run(...toNorth),/远处的光照亮/);
  await save('north-with-glass',null,276);await watch(clock(276));
  assert.match(await run(...fromNorth),/提前熄灭.*第三道亮光/s);
  const late=await save('east-hills-with-glass',1,286);
  assert.equal(late.counters.desert_flare_count,3);
  await watch(clock(286));await view('mountains',[412,60],287,10);await view('foothills',[399,129],288,11);

  // The same southwest marker leads to a different room after each approach.
  for(const [outward,inward,origin] of [
    [toNorth,fromNorth,1],
    [toNE,['n',[234,234],ridge,[235,237]],2],
    [toNE,['ne',[134,236],ridge,[156,238]],2],
  ]){
    for(const back of origin===1?['sw']:['s','sw']){
      const name=[outward[0],inward[0],back].join('-');
      assert.equal((await load(early)).turns,173);
      await run(...outward);await run(...inward);
      await save('hills-'+name,origin,193);
      const south=back==='s';
      // Leave the gravel inspection target at [153,223] clear on touch screens.
      const returned=south?[227,234]:origin===1?[145,237]:[137,237];
      await run(back,south?[235,234]:[128,240],outward[2],returned,20);
      await save('return-'+name,null,213);
    }
  }
  await load(entry);await run(...toNorth);
  await save('before-walk',null,276);
  const before=await previewLateWalk('ne');
  const {s}=await road('ne',ridge,{to:north,delta:13});
  assert.ok(s.flags.includes('desert_time_terminal_river'));
  await finishEnding(s,before,'walk');
}
