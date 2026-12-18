import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const north='north_of_tower',sand='tower_eastern_desert';
const hits={
  [north]:{tower:[265,89],mountains:[40,92]},
  ne_of_tower:{tower:[370,109],mountains:[44,132]},
  east_of_tower:{tower:[71.6,110],mountains:[440,105]},
  [sand]:{tower:[164.5,84],mountains:[428,80]},
};
const clock=t=>19740+15*(t-286);

export async function playHorizonLens(context){
  const {entry,northSave,late,load,page,touch,state,checkpoint,point,until,shot,records,perform,
    menu,click,press,finishEnding,watch}=context;
  const {label}=journeyActions(context);
  async function aim(target,adjust,branch=''){
    const before=await state(),room=before.room,ending=before.turns===289;
    const name=branch+room+'-'+(ending?'289-last':before.turns+1);
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    const command='look at '+target+' through binoculars';
    const detail=target==='tower'?/探照灯仍照在塔身上/:/远山一片荒芜/;
    const obj=(await state()).objects.find(o=>o.id===room+':'+target);
    assert.equal(obj?.actions[0].command,command);
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hits[room][target]);
      else{
        if((await state()).nearby!==obj.label)await point(obj.x,obj.y);
        const near=await until(v=>!v.navigation.path.length&&v.nearby===obj.label,'靠近'+obj.label);
        assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
      const view=await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&
        v.narrative.elapsed>1.05,'举镜 '+name);
      assert.match(view.dialogue.text,detail);
      assert.equal(view.dialogue.text.includes('调好焦距'),adjust);
      assert.ok(!await page.locator('.location').isVisible());
      await shot(name);
    },{to:room,delta:ending?0:1});
    assert.equal(s.score,30);assert.deepEqual(s.inventory,before.inventory);
    if(ending){
      assert.match(lines[0],detail);assert.match(lines.slice(1).join(''),/闪光/);
      assert.ok(s.flags.includes('desert_time_terminal_river'));
      await finishEnding(s,before,name);
      assert.deepEqual((await state()).inventory,before.inventory);
      const restored=await checkpoint(name+'-restored');
      assert.equal(restored.counters.binoculars_shore_target,10);
      await shot(name+'-restored');
      return;
    }
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.binoculars,'inventory');
    assert.equal(saved.counters.binoculars_shore_target,target==='tower'?18:10);
    assert.equal(s.desertClock.seconds,clock(saved.turns));
    records.push({target,room,turn:saved.turns,adjust,focus:saved.counters.binoculars_shore_target});
  }

  for(const [dir,at,to] of [['n',[172,151],north],['ne',[314,137],'ne_of_tower'],['e',[425,194],'east_of_tower']]){
    assert.equal((await load(entry)).turns,266);
    const {lines}=await perform('run '+dir,()=>label(dir,at),{to,delta:10});
    assert.match(lines.join(''),/远处的光照亮/);
    await aim('tower',true);await aim('tower',false);
    await aim('mountains',true);await aim('mountains',false);await aim('tower',true);
  }
  assert.equal((await load(northSave)).turns,277);
  const crossing=await perform('run n',()=>label('n',[236,234]),{to:sand,delta:10});
  assert.match(crossing.lines.join(''),/提前熄灭.*第三道亮光/s);
  const carried=await checkpoint('sand-carried-focus');
  assert.equal(carried.counters.binoculars_shore_target,18);
  assert.equal(carried.counters.desert_flare_count,3);
  await aim('tower',false);await aim('mountains',true);await watch(clock(289));
  await aim('tower',true);

  // Without a previous observation both the initial focus and the last change are required.
  assert.equal((await load(late)).turns,286);
  await aim('tower',true,'late-');await aim('mountains',true,'late-');
  await aim('mountains',false,'late-');await aim('tower',true,'late-');
}
