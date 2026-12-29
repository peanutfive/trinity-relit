import assert from 'node:assert/strict';

const top='tower_platform',mid='tower_landing',foot='base_of_tower';
const insist='#tower-descend-now',question=/你真的要现在下去吗/;
const positions={shack:[68,181],tower_platform:[179,164],tower_landing:[166,198]};

export async function playTowerGuard({page,touch,entry,load,checkpoint,clockShortcut,prop,
  until,click,state,tick,shot,records}){
  const first=await load(entry),start=await state();
  assert.equal(first.turns,165);assert.equal(first.counters.desert_clock_arrival_turn,165);
  const next=(id='#next')=>touch?click(id):page.keyboard.press('f');
  async function hint(go){
    const labels=await page.locator('#tower-descend-now, #next').allTextContents();
    assert.deepEqual(labels,touch?['现在下梯','先不下去']:go?['现在下梯 F','先不下去']:['现在下梯','先不下去 F']);
  }
  function check(s,beat,room=top){
    assert.equal(s.room,room);assert.equal(s.turns,165+beat);assert.equal(s.score,29);
    assert.equal(s.desertClock.seconds,start.desertClock.seconds+15*beat);
    assert.deepEqual(s.inventory,start.inventory);
  }
  async function approach(dir){
    await tick(560);
    const {room}=await state();
    if(touch)return prop(room+':passage:'+dir);
    // Walk to the visible doorway or rungs, then interact without a click.
    const [x,y]=positions[room];
    for(let i=0;i<90;i++){
      const {player}=await state(),dx=x-player.x,dy=y-player.y;
      if(Math.hypot(dx,dy)<5)return next();
      const vertical=Math.abs(dy)>5&&Math.abs(dx)<70;
      const key=vertical?(dy>0?'s':'w'):(dx>0?'d':'a');
      await page.keyboard.down(key);
      try{await tick(45);}finally{await page.keyboard.up(key);}
    }
    assert.fail('未走到 '+room+' 的 '+dir+' 入口');
  }
  async function read(beat,action,asking=false){
    const lines=[];
    for(let i=0;i<100;i++){
      const s=await until(()=>true,action);
      if(s.narrative.busy){await tick(160);continue;}
      if(s.mode!=='dialogue')break;
      lines.push(s.dialogue.text);
      if(asking&&await page.locator(insist).isVisible())break;
      if(s.dialogue.text.includes('宪兵'))await shot('arrest-'+beat);
      await next();
    }
    const s=await state();
    records.push({action,beat,room:s.room,turns:s.turns,score:s.score,time:s.desertClock.display,lines});
    return {s,text:lines.join('')};
  }
  async function advance(beat,command,room=top){
    if(command==='wait')await clockShortcut(true);
    else await approach(command);
    await until(s=>s.lastCommand===command&&s.turns===165+beat,command);
    const {s,text}=await read(beat,command);
    check(s,beat,room);assert.equal(s.mode,'exploring');assert.doesNotMatch(text,question);
    if(beat===6)assert.match(text,/吉普车驶上南边的公路/);
  }
  async function ask(beat){
    await approach('d');
    await until(s=>s.mode==='dialogue','下梯前的犹豫');
    const {s,text}=await read(beat,'d?',true);
    check(s,beat);assert.match(text,question);
    assert.ok(await page.locator(insist).isVisible());
    assert.equal(await page.locator(insist+':focus').count(),0,'默认不应执意下梯');
    await hint(false);
    await shot('question-'+beat);
  }
  async function arrest(beat){
    if(touch)await click(insist);
    else{
      const key=beat===1?'Tab':'ArrowLeft';
      await page.keyboard.press(key);
      assert.ok(await page.locator(insist+':focus').isVisible(),key+' 应聚焦执意下梯');
      await hint(true);
      await shot('focused-'+beat);await next();
    }
    await until(s=>s.dead,'执意下梯');
    const {s,text}=await read(beat,'insist');
    check(s,beat,mid);assert.match(text,/站住.*宪兵/s);assert.doesNotMatch(text,/吉普车驶上南边的公路/);
    assert.ok(s.flags.includes('tower_guard_terminal_river'));
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      await next('#ending-next');
    }
    const end=(await state()).ending;
    assert.equal(end.phase,'menu');assert.equal(end.score,29);assert.equal(end.turns,165+beat);
    records.push({action:'river',beat,input:touch?'tap':beat===1?'Tab F':'ArrowLeft F',...end});
    await shot('restore-'+beat);
    if(touch)await click('#ending-restore');
    else await page.keyboard.press('Enter');
    await until(s=>!s.dead&&!s.ending&&s.room===top,'恢复下梯前进度');
    const restored=await read(beat,'restored');
    check(restored.s,beat);assert.equal(restored.s.mode,'exploring');
    assert.doesNotMatch(restored.text,question);
  }
  for(let beat=1;beat<=5;beat++){
    await advance(beat,beat===1?'w':'wait');
    await ask(beat);
    if(!touch&&beat===3){
      await page.keyboard.press('ArrowLeft');await hint(true);
      await page.keyboard.press('ArrowRight');await hint(false);
      assert.ok(await page.locator('#next:focus').isVisible());
    }
    await next();
    await until(s=>s.dialogue?.text.includes('明智'),'默认暂缓');
    if(beat===1)await shot('declined');
    const {s,text}=await read(beat,'decline');
    check(s,beat);assert.equal(s.mode,'exploring');assert.match(text,/明智/);
    if(beat===1||beat===5){await ask(beat);await arrest(beat);}
  }
  await advance(6,'wait');await checkpoint('after-guard');
  await advance(7,'d',mid);await advance(8,'d',foot);
  const saved=await checkpoint('safe-tower-foot');
  assert.equal(saved.itemLoc.ruby,'tower_ruby_box');assert.equal(saved.counters.tower_exposure,3);
  await shot('safe-tower-foot');
}
