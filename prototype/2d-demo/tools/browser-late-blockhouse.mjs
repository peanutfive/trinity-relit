import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const bunker='desert_blockhouse',sand='tower_southern_desert';
const clock=t=>19740+15*(t-286);
const feet=s=>[s.player.x,s.player.y];
const dogTargets=s=>s.objects.filter(o=>/:(dog|muzzle|breathing|voice)$/.test(o.id)||
  o.actions?.some(a=>/\bdog\b/.test(a.command)));
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');

export async function playLateBlockhouse(context){
  const {page,touch,entry,late,early,load,checkpoint,point,until,state,shot,records,perform,tick,watch,finishEnding}=context;
  const {label}=journeyActions(context);
  function check(s,turn,room=bunker){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,30);
    assert.equal(s.mode,'exploring');assert.equal(s.desertClock.seconds,clock(turn));
    assert.equal(dogTargets(s).length,0);
    assert.ok(!s.flags.includes('blockhouse_terminal_river'));
    assert.ok(s.roadrunner.visible&&s.roadrunner.birdRoom===room);
    const actor=bird(s);
    assert.ok(actor);assert.notDeepEqual(actor.drawAt,[153,154]);
    if(room===bunker)assert.ok(s.objects.some(o=>o.id===bunker+':searchlight'));
    records.push({room,turn,feet:feet(s),bird:actor.drawAt,targets:s.objects.map(o=>o.id)});
  }
  async function save(name,turn,room=bunker){
    const before=await state();check(before,turn,room);
    await checkpoint(name);
    const after=await state();check(after,turn,room);
    assert.deepEqual(feet(after),feet(before));
    assert.deepEqual(after.roadrunner,before.roadrunner);
    assert.deepEqual(bird(after).drawAt,bird(before).drawAt);
    await tick(550);await shot(name);
  }
  async function examine(target,hit,turn,pattern){
    const command='examine '+target;
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        const obj=(await state()).objects.find(o=>o.id===bunker+':'+target);
        await point(obj.x,obj.y);
        await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'走近'+obj.label);
        await page.keyboard.press('f');
      }
      await until(v=>v.mode==='dialogue'&&v.lastCommand===command,command);
      await tick(540);await shot(target+'-detail');
    },{to:bunker,delta:1});
    assert.match(lines.join(''),pattern);assert.doesNotMatch(lines.join(''),/牧羊犬|狗|站住/);
    check(s,turn);
  }

  // Control: the earlier real save must still show the sleeping dog and perched bird.
  assert.equal((await load(early)).turns,250);
  const asleep=await state();
  assert.equal(dogTargets(asleep).length,4);
  assert.deepEqual(bird(asleep).drawAt,[153,154]);await shot('early-control');
  assert.equal((await load(entry)).turns,275);
  const arrived=await perform('run sw',()=>label('sw',[52,217]),{to:bunker,delta:10});
  assert.deepEqual(feet(arrived.s),[364,137]);
  assert.match(arrived.lines.join(''),/探照灯.*东北/);
  assert.doesNotMatch(arrived.lines.join(''),/牧羊犬|狗|站住/);
  await save('late-blockhouse',285);await watch(clock(285));
  await examine('blockhouse',[104,119],286,/窗户.*入口/);
  await examine('searchlight',[161,75],287,/强光.*东北/);
  const wall=await perform('nw',()=>label('nw',[28,153],false),{to:sand,delta:1});
  assert.match(wall.lines.join(''),/沿着墙根绕过碉堡/);
  assert.deepEqual(feet(wall.s),[399,240]);
  await save('around-wall',288,sand);
  await watch(clock(288));

  await load(late);
  const before=await state();check(before,285);
  const end=await perform('run sw',()=>label('sw',[57,240]),{delta:4});
  assert.ok(end.s.flags.includes('desert_time_terminal_river'));
  assert.ok(!end.s.flags.includes('blockhouse_terminal_river'));
  assert.doesNotMatch(end.lines.join(''),/牧羊犬|狗|站住/);
  await finishEnding(end.s,before,'southwest');
  check(await state(),285);await shot('restored-at-wall');
}
