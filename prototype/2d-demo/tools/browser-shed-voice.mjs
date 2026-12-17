import assert from 'node:assert/strict';

const shed='tower_roadside_shed',man='examine thin man',hear='listen to thin man';
const call='talk to thin man',jeeps='examine jeeps',soldiers='examine soldiers',shout='talk to soldiers';
const targets={
  [man]:[[405,122],[395,154]],
  [jeeps]:[[319,121],[282,151]],
  'examine shelter':[[405,122],[370,157]],
};
const button=command=>'#shed-'+command.replaceAll(' ','-');
export async function playShedVoice({page,touch,entry,early,late,load,checkpoint,point,until,state,tick,shot,records,
  click,finishEnding,clockShortcut,perform,road}){
  const next=()=>touch?click('#next'):page.keyboard.press('f');
  async function start(file,turn){
    const saved=await load(file);
    assert.equal(saved.room,shed);assert.equal(saved.turns,turn);
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
    await tick(600);
  }
  function check(s,before,delta){
    assert.equal(s.room,shed);assert.equal(s.turns,before.turns+delta);
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,before.desertClock.seconds+delta*15);
  }
  async function select(command,before){
    if(before.mode==='exploring'){
      const [hit,feet]=targets[command];
      if(touch)return point(...hit);
      const object=before.objects.find(o=>o.actions?.some(a=>a.command===command));
      if(object?.label!==before.nearby){
        await point(...feet);
        await until(s=>!s.navigation.path.length,'接近 '+command);
      }
      return next();
    }
    const id=button(command);
    assert.ok(await page.locator(id).isVisible(),id);
    if(touch)return click(id);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(id+':focus').isVisible())return next();
    }
    assert.fail(id);
  }
  async function act(command,delta,name,{keep=false,ending=false}={}){
    const before=await state();await select(command,before);
    let s=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    const lines=[];
    for(let i=0;i<30;i++){
      if(s.narrative.busy){await tick(200);s=await state();continue;}
      if(s.mode!=='dialogue')break;
      lines.push(s.dialogue.text);
      if(lines.length===1||s.dialogue.page===s.dialogue.total)await shot(name+'-'+s.dialogue.page);
      if(keep&&s.dialogue.page===s.dialogue.total)break;
      await next();s=await until(()=>true,name);
    }
    records.push({command,name,turns:[before.turns,s.turns],score:s.score,lines,mode:s.mode});
    if(ending){
      assert.equal(s.mode,'ending');assert.ok(s.dead);assert.equal(s.score,before.score);
      assert.equal(s.turns,before.turns);assert.match(lines.join(''),/棚子那里.*宪兵/s);
      await finishEnding(s,before,name);
      check(await state(),before,0);await shot(name+'-restored');
    }else{
      assert.equal(s.mode,keep?'dialogue':'exploring');assert.ok(!s.dead);
      check(s,before,delta);
      if(command===call||command===shout)assert.match(lines.join(''),/谁在说话/);
    }
    return lines.join('');
  }
  async function inspect(name){
    assert.match(await act(man,0,name,{keep:true}),/我自己就是时钟.*惠特曼.*憔悴/s);
    for(const command of [man,hear,call]){
      const option=page.locator(button(command));
      assert.ok(await option.isVisible(),command);
      assert.ok(await option.evaluate(b=>{
        const r=b.getBoundingClientRect();
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
      }),command);
    }
  }
  async function guards(name,late=false){
    await act(jeeps,1,name+'-jeeps',{keep:true});
    assert.match(await act(soldiers,1,name+'-guards',{keep:true}),late?/壕沟/:/方向盘/);
  }
  // Start before the entrance fills. Revisit the same point after the man leaves.
  await start(early,240);
  while((await state()).turns<247){
    const before=await state();
    const {s}=await perform('wait',()=>clockShortcut(true));
    assert.ok(s.turns>before.turns&&s.turns<=247);
  }
  await inspect('first-sighting');
  const again=await act(man,1,'look-again',{keep:true});
  assert.doesNotMatch(again,/惠特曼/);assert.match(again,/憔悴/);
  assert.match(await act(hear,1,'listen'),/没有出声/);
  await checkpoint('man-at-entrance');
  assert.ok((await state()).objects.some(o=>o.id===shed+':thin-man'));
  assert.doesNotMatch(await act(man,1,'after-first-save'),/惠特曼/);
  await start(entry,250);
  await inspect('before-disappearance');
  assert.match(await act(hear,1,'disappears'),/消失/);
  await checkpoint('empty-entrance');await shot('empty-entrance');
  assert.ok(!(await state()).objects.some(o=>o.id===shed+':thin-man'));
  assert.match(await act('examine shelter',1,'shelter-again'),/覆|泥土|厚土/);

  await start(entry,250);await inspect('before-voice');
  await act(call,0,'voice',{keep:true});
  await act(call,0,'second-voice',{ending:true});
  const saved=await checkpoint('voice-restored');
  assert.ok(saved.flags.includes('shed_voice_heard')&&!saved.flags.includes('shed_called_twice'));
  await road('e','southern_dirt_road',{delta:1});
  await road('w',shed,{delta:30});
  // The flare at 282 interrupts the first inspection. Inspect again once it clears.
  assert.match(await act(jeeps,1,'second-flare'),/壕沟.*亮光/s);
  await guards('after-return',true);
  await act(shout,0,'alert-after-return',{ending:true});
  for(const [file,turn] of [[early,240],[late,286]]){
    await start(file,turn);
    await guards('at-'+turn,file===late);
    await act(shout,0,'alert-'+turn,{keep:true});
    await act(shout,0,'repeat-'+turn,{ending:true});
  }
}
