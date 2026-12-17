import assert from 'node:assert/strict';

const bunker='desert_blockhouse',heard='shepherd_heard_voice',voice='talk to dog';
export async function playBlockhouseVoice({page,touch,entry,load,point,until,state,tick,shot,records,
  finishEnding,perform,click,checkpoint}){
  async function approach([x,y],name){
    await point(x,222);
    await until(s=>!s.navigation.path.length,'走到观察点前');
    for(let i=0;i<45;i++){
      const s=await state(),dx=x-s.player.x,dy=y-s.player.y;
      assert.equal(s.mode,'exploring');assert.equal(s.turns,250);
      if(Math.hypot(dx,dy)<=3){await shot(name+'-near');return;}
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await tick(Math.abs(dx)+Math.abs(dy)>8?42:14);}finally{await page.keyboard.up(key);}
    }
    assert.fail('到不了 '+name);
  }
  const saved=await load(entry);
  assert.equal(saved.room,bunker);assert.equal(saved.turns,250);assert.ok(!saved.flags.includes(heard));
  await tick(540);
  const start=await state();
  function sameTurn(s){
    assert.equal(s.room,bunker);assert.equal(s.turns,250);assert.equal(s.score,start.score);
    assert.deepEqual(s.desertClock,start.desertClock);assert.deepEqual(s.inventory,start.inventory);
    assert.ok(s.flags.includes(heard));
  }
  async function action(name,command,hit,feet){
    const before=await state();
    if(touch)await point(...hit);
    else{
      // After a reload the second call should be possible at the same spot.
      if(feet)await approach(feet,name);
      await page.keyboard.press('f');
    }
    let s=await until(s=>s.mode==='dialogue',name);
    assert.equal(s.lastCommand,command);
    const position=s.player,lines=[];
    for(let i=0;i<100&&s.mode==='dialogue';i++){
      const {page:number,text}=s.dialogue;
      if(!lines[number-1]){
        lines.push(text);
        if(number===1||/咔嚓|掀起|眼皮/.test(text)){
          await tick(420);await shot(name+'-page-'+number);
          if(number===1&&name!=='inspect'){
            const elapsed=async()=>((await state()).player.animation.time-position.animation.time)*1000;
            await tick(Math.max(0,1120-await elapsed()));
            records.push({sample:name,elapsedMs:Math.round(await elapsed())});
            await shot(name+'-1120ms');
            await tick(Math.max(0,2350-await elapsed()));
            await shot(name+'-settled');
          }
          if(text.includes('咔嚓')){await tick(1400);await shot(name+'-sweep');}
        }
      }
      if(s.narrative.busy)await tick(150);
      else if(touch)await click('#next');
      else await page.keyboard.press('f');
      s=await until(()=>true,name);
    }
    records.push({name,command,position,lines,mode:s.mode,turns:s.turns,score:s.score});
    sameTurn(s);
    const text=lines.join('');
    if(name==='first'){
      assert.equal(s.mode,'exploring');assert.ok(!s.dead);
      assert.match(text,/低鸣/);assert.doesNotMatch(text,/咔嚓|眼皮/);
      const saved=await checkpoint('after-first-voice');
      assert.ok(saved.flags.includes(heard));sameTurn(await state());
      await shot('after-first-voice');
      return;
    }
    assert.equal(s.mode,'ending');assert.ok(s.flags.includes('blockhouse_terminal_river'));
    if(name==='inspect'){
      assert.match(text,/一百一十磅.*栖在头顶的鸟.*站住/s);
      assert.doesNotMatch(text,/哈欠|咔嚓/);
    }else{
      assert.match(lines[0],name==='touch'?/你刚碰到它/:/听到你的声音/);
      assert.ok(s.flags.includes(name==='touch'?'shepherd_woke_to_touch':'shepherd_woke_to_voice'));
      assert.match(text,/眼皮.*哈欠.*咔嚓.*站住/s);
      assert.doesNotMatch(text,/栖在头顶的鸟|勃然大怒/);
    }
    await finishEnding(s,before,name);
    const back=await state();sameTurn(back);
    assert.ok(!back.flags.some(f=>f.startsWith('shepherd_woke_to_')));
    assert.ok(!back.dead);assert.deepEqual(back.roadrunner,start.roadrunner);
    await shot(name+'-restored');
  }
  await action('first',voice,[163,155],[191,184]);
  await action('again',voice,[163,155]);
  await action('touch','touch dog',[158,161],[175,165]);
  await action('inspect','examine dog',[137,160],[177,201]);
  await point(28,153);
  const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='nw','西北角绕行');
  await shot('northwest-marker');
  const {s}=await perform('nw',()=>point(m.left+m.width/2,m.top+m.height/2),{to:'tower_southern_desert',delta:1});
  assert.equal(s.mode,'exploring');assert.equal(s.desertClock.seconds,start.desertClock.seconds+15);
  assert.deepEqual([s.player.x,s.player.y],[399,240]);assert.deepEqual(s.inventory,start.inventory);
  await checkpoint('northwest-after-voice');await shot('northwest-after-voice');
}
