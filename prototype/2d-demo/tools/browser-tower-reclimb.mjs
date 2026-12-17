import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const foot='base_of_tower',landing='tower_landing';
const ladders={
  lower:[[119,108],[145,171],[125,164]],
  upper:[[414,98],[365,177],[389,170]],
  down:[[152,233],[188,199],[158,197]],
};
export async function playTowerReclimb({start,save,load,state,page,device,click,point,shot,records,menu,
  watch,walkWithKeys,tick,until,drain}){
  const touch=device==='touch';
  const confirm=selector=>touch?click(selector):page.keyboard.press('f');
  async function resume(file,turns){
    const folder=file==='early-tower'?'t266-final':'t268-accepted';
    const origin=await start(folder,file,foot,'windmill');
    assert.equal(origin.turns,turns);assert.equal(origin.score,turns===318?36:37);
    assert.equal(origin.counters.desert_clock_arrival_turn,201);
    records.push({loaded:folder+'/'+device+'-'+file+'.json',turns});
    await watch();
  }
  async function ladder(dir,name){
    const before=await state();
    const [tap,near,stand]=ladders[dir==='d'?'down':before.room===foot?'lower':'upper'];
    if(touch)await point(...tap);
    else{
      await point(...near);await until(s=>!s.navigation.path.length,'走近梯子');
      await walkWithKeys(before.room,[stand]);
      assert.equal((await state()).nearby,dir==='u'?'上梯':'下梯');
      await page.keyboard.press('f');
    }
    const after=await until(s=>s.lastCommand===dir&&(s.dead||s.room!==before.room),'沿梯移动');
    assert.deepEqual(after.inventory,before.inventory);assert.equal(after.score,before.score);
    const lines=[],flares=[];
    let climbed=false,headlights=false;
    for(let i=0;i<120;i++){
      const s=await until(()=>true,'查看梯上演出');
      if(s.narrative.busy){
        if(!climbed&&s.narrative.currentEvent==='tower_climb'&&s.narrative.elapsed>=.75){
          climbed=true;await shot(name+'-rungs');
        }
        await tick(100);continue;
      }
      if(s.mode!=='dialogue'){
        assert.equal(s.towerHeadlightsDrawn,false);
        assert.equal(headlights,name==='headlights');
        records.push({name,input:touch?tap:'F',dir,from:before.room,to:s.room,turns:[before.turns,s.turns],
          time:s.desertClock.display,climbed,flares,headlights,lines});
        return {s,before,lines:lines.join(' '),climbed,flares};
      }
      lines.push(s.dialogue.text);
      if(s.desertFlare&&s.desertFlare!==flares.at(-1)){
        flares.push(s.desertFlare);
        await until(v=>v.desertFlareDrawn,'梯中照明弹');
        await tick(680);await shot(name+'-flare');
      }
      if(/车灯/.test(s.dialogue.text)){
        await until(v=>v.towerHeadlightsDrawn,'车灯近景');
        headlights=true;
        await tick(200);await shot(name+'-02');
        await tick(2800);await shot(name+'-30');
        assert.ok((await state()).towerHeadlightsDrawn);
      }else assert.equal(s.towerHeadlightsDrawn,false,'车灯近景不应延续到其他叙事页');
      if(/强光|耀眼/.test(s.dialogue.text)){
        await tick(850);await shot(name+'-warning-'+lines.length);
      }
      await confirm('#next');
    }
    assert.fail('梯上叙事未结束');
  }
  async function live(dir,name){
    const {s,before,climbed,flares}=await ladder(dir,name);
    const up=dir==='u',cost=up?2:1;
    assert.ok(climbed&&!s.dead);assert.equal(s.room,up?landing:foot);
    assert.equal(s.turns,before.turns+cost);assert.equal(s.desertClock.seconds,before.desertClock.seconds+15*cost);
    assert.deepEqual(flares,before.turns===321?[3]:[]);
    assert.deepEqual([s.player.x,s.player.y],up?[198,200]:[152,178]);
    assert.equal(s.roadrunner.birdRoom,foot);assert.equal(s.roadrunner.visible,!up);
    const file=await save(name);
    const {counters}=JSON.parse(await readFile(file)).engine.state;
    assert.equal(counters.tower_exposure,3,'从下方再登梯台后读档应保留已暴露的三拍');
    assert.equal(counters.desert_flare_count,s.turns<322?2:3);
    await shot(name);await watch();
    return file;
  }
  async function ending(name,headlights=false){
    const {s,before,lines,climbed}=await ladder('u',name);
    assert.equal(s.mode,'ending');assert.ok(s.dead);
    if(headlights){
      assert.match(lines,/车灯/);assert.doesNotMatch(lines,/高塔消失/);
      assert.equal(s.turns,before.turns);assert.ok(s.flags.includes('tower_lights_terminal_river'));
    }else{
      assert.match(lines,/高塔.*消失/s);assert.equal(s.turns,325);
      assert.equal(s.room,before.turns===324?landing:foot);
      assert.equal(climbed,before.turns===324);
      assert.ok(s.flags.includes('desert_time_terminal_river'));
    }
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      if(phase==='bank'){await tick(650);await shot(name+'-bank');}
      await confirm('#ending-next');
    }
    const summary=(await state()).ending;
    assert.equal(summary.phase,'menu');assert.equal(summary.score,before.score);assert.equal(summary.turns,s.turns);
    await shot(name+'-menu');await click('#ending-restore');
    await until(v=>!v.ending&&!v.dead&&v.room===before.room,'恢复梯前进度');await drain();
    const restored=await state();
    assert.equal(restored.towerHeadlightsDrawn,false);
    assert.equal(restored.turns,before.turns);assert.equal(restored.score,before.score);
    assert.deepEqual(restored.inventory,before.inventory);assert.deepEqual(restored.desertClock,before.desertClock);
    records.push({restored:name,turn:restored.turns,summary:summary.turns});
    await watch();
  }

  await resume('early-tower',318);
  const early=await live('u','early-landing');
  await live('d','early-returned');
  await load(early,{birdVisible:false});await save('before-headlights');
  await ending('headlights',true);
  await resume('ruby-in-hand',321);
  await live('u','hand-landing');
  if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
  else await page.keyboard.press('i');
  assert.match(await page.locator('#choices').innerText(),/红宝石/);
  await shot('hand-landing-bag');await click('#next');
  assert.equal((await state()).turns,323,'在梯台查阅背包不消耗回合');
  await live('d','hand-returned');
  for(const [file,turns] of [['ruby-retaken',324],['ruby-replaced',325]]){
    await resume(file,turns);await save('before-'+turns);
    await ending('deadline-'+turns);
  }
}
