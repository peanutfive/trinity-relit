import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

const wall='desert_blockhouse',west='junction_western_desert',south='tower_southern_desert';
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
const feet=s=>[s.player.x,s.player.y];
const clock=t=>19740+15*(t-286);

export async function playWallRecall(context){
  const {page,touch,entry,returnPath,load,checkpoint,point,until,state,shot,records,perform,tick,watch,click,finishEnding}=context;
  const {label}=journeyActions(context);
  async function inspect(noun){
    const s=await state(),o=s.objects.find(o=>o.id===s.room+':'+noun.replace(' ','-'));
    const hit=s.room===west?(noun==='tower'?[283.5,101]:[411,101]):noun==='dirt road'?[338,184]:[423,65];
    await perform('examine '+noun,async()=>{
      if(touch)return point(...hit);
      if(s.nearby!==o.label)await point(...(noun==='dirt road'?[337,201]:[o.x,o.y]));
      const near=await until(v=>!v.navigation.path.length&&v.nearby===o.label,'走近'+noun);
      assert.equal(s.turns,near.turns);await page.keyboard.press('f');
    },{to:s.room,delta:1});
  }
  async function save(name,turn,delay=0){
    const before=await state(),saved=await checkpoint(name),s=await state();
    const follows=saved.counters.runner_leaves_dog??0;
    records.push({name,turn:s.turns,feet:feet(s),bird:bird(s)?.drawAt,follows});
    await shot(name);
    assert.equal(saved.turns,turn);assert.equal(saved.score,30);
    assert.equal(s.desertClock.seconds,clock(turn));assert.deepEqual(feet(s),feet(before));
    assert.deepEqual(bird(s)?.drawAt,bird(before)?.drawAt);assert.equal(follows,delay);
    if(delay)assert.ok(!bird(s));else assert.ok(s.roadrunner.visible&&bird(s));
    await watch(clock(turn));
  }
  async function arrive(revisit,arrival){
    const before=await state(),name=(revisit?'return-':'first-')+arrival;
    const command=revisit?'se':'nw';
    assert.equal(before.turns,arrival-30);
    await label(command,revisit?[415,243]:[125,137],false);
    let s=await until(v=>v.mode==='dialogue'&&v.lastCommand===command,name);
    const lines=[];
    for(let i=0;i<80&&s.mode==='dialogue';i++){
      if(s.narrative.busy)await tick(165);
      else{
        const text=s.dialogue.text;
        lines.push(text);
        if(/德国牧羊犬|走鹃|扩音器|沃尔夫|眼皮|站住/.test(text)){
          const recall=text.includes('沃尔夫');
          await tick(recall?1500:820);await shot(name+'-page-'+s.dialogue.page);
          if(/眼皮/.test(text)||recall){await tick(recall?490:1170);await shot(name+'-sweep');}
        }
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      s=await until(()=>true,name);
    }
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,feet:feet(s),lines});
    const text=lines.join('');
    assert.equal(s.room,wall);assert.equal(s.score,30);
    assert.deepEqual(feet(s),revisit?[19,158]:[363,235]);
    if(arrival===282){
      assert.equal(s.mode,'ending');assert.equal(s.turns,281);
      assert.ok(s.flags.includes('blockhouse_terminal_river'));
      if(revisit){
        assert.match(text,/沙蚤.*掀起一只眼皮.*站住/s);assert.doesNotMatch(text,/扩音器|沃尔夫/);
      }else{
        assert.match(text,/走鹃发现.*扩音器.*还有两分钟.*沃尔夫.*站住/s);
        assert.doesNotMatch(text,/掀起一只眼皮/);
      }
      await finishEnding(s,before,name);
      const back=await state();
      assert.equal(back.turns,252);assert.deepEqual(back.roadrunner,before.roadrunner);
      assert.deepEqual(back.inventory,before.inventory);
      await save(name+'-restored',252,revisit?254:0);
      return;
    }
    assert.equal(s.mode,'exploring');assert.equal(s.turns,arrival);
    assert.ok(s.roadrunner.visible&&bird(s));
    if(arrival===281){
      assert.match(text,/德国牧羊犬.*走鹃发现/s);
      assert.deepEqual(bird(s).drawAt,[153,154]);
    }else{
      assert.doesNotMatch(text,/牧羊犬|沃尔夫|站住/);
      assert.ok(!s.objects.some(o=>o.id===wall+':dog'));
      assert.notDeepEqual(bird(s).drawAt,[153,154]);
      const [x,y]=bird(s).drawAt;
      assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<50,'空墙重逢后走鹃应落在来路附近');
    }
    await save(name,arrival);
  }
  for(const arrival of [281,282,283]){
    assert.equal((await load(entry)).turns,250);
    await inspect('tower');
    if(arrival>=282)await inspect('mountains');
    if(arrival===283)await inspect('tower');
    if(arrival===282)await save('west-before-broadcast',252);
    await arrive(false,arrival);
  }
  assert.equal((await load(returnPath)).turns,251);
  await inspect('dirt road');await save('south-before-return',252,254);
  await arrive(true,282);
  await inspect('tower');assert.ok(!bird(await state()));
  await arrive(true,283);
  const {s}=await perform('nw',()=>label('nw',[28,153],false),{to:south,delta:1});
  assert.deepEqual(feet(s),[399,240]);assert.equal(s.roadrunner.birdRoom,south);
  await save('following-again',284);
}
