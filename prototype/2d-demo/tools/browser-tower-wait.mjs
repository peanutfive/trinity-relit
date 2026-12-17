import assert from 'node:assert/strict';

const base='base_of_tower';
export async function playTowerWait({page,touch,entry,load,point,until,state,tick,shot,records,
  checkpoint,perform,watch,clockShortcut,finishEnding}){
  async function check(turns){
    const s=await state();
    assert.equal(s.mode,'exploring');assert.equal(s.room,base);
    assert.equal(s.turns,turns);assert.equal(s.score,30);
    assert.equal(s.desertClock.seconds,19740+15*(turns-286));
    assert.ok(s.inventory.includes('ruby')&&s.roadrunner.visible);
    assert.equal(s.objects.filter(o=>o.kind==='companion_bird').length,1);
    return s;
  }
  async function save(name,turns){
    const before=await check(turns);
    await checkpoint(name);const after=await check(turns);
    assert.deepEqual(before.roadrunner,after.roadrunner);await shot(name);
  }
  async function down(name,turns){
    const {lines}=await perform('look down',async()=>{
      if(touch)await point(198,181);
      else{
        if((await state()).nearby!=='箱前地面')await point(222,199);
        await until(s=>!s.navigation.path.length&&s.nearby==='箱前地面','走到箱前');
        await page.keyboard.press('f');
      }
    },{to:base,delta:1,screenshot:name});
    assert.match(lines.join(''),/走鹃.*木箱/);await check(turns);
  }
  async function wait(name,delta){
    const result=await perform('wait',async()=>{
      await clockShortcut(true);
      const s=await until(s=>s.mode==='dialogue','等候反馈');
      await tick(420);await shot(name);
      if(name.endsWith('-wait')){await tick(660);await shot(name+'-settled');}
      records.push({name,turns:s.turns,bird:s.dialogue.text});
    },{to:base,delta});
    return {...result,text:result.lines.join('')};
  }
  for(const prior of [false,true]){
    const name=prior?'after-look':'immediate';
    await load(entry);await check(286);
    if(prior){
      await down('before-wait',287);
      await save('one-beat-left',287);
    }
    const first=await wait(name+'-wait',prior?1:2);
    await check(288);
    assert.match(first.text,/时间流逝.*走鹃.*短/s);
    await watch(19770,name+'-watch');
    await save(name+'-paused',288);
    const before=await state();
    const second=await wait(name+'-again',1);
    assert.equal(second.s.mode,'ending');
    assert.ok(second.s.flags.includes('desert_time_terminal_river'));
    assert.match(second.text,/走鹃.*高塔消失/s);
    await finishEnding(second.s,before,name);await check(288);
    await down(name+'-restored-look',289);await watch(19785,name+'-last-watch');
    await save(name+'-last-chance',289);
  }
}
