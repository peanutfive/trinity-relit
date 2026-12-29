import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {cageView} from '../cottage-cage.js';
import {lemmingView} from '../lemming-story.js';
import {cliffChoice,cageStatus,cliffClue} from '../cliff-encounter.js';
import {cliffColony,herdTarget} from '../tundra-art.js';

function session() {
  const output=[];
  const ui={text:x=>output.push(x),system:x=>output.push(x),inventory(){},location(){},userInput(){}};
  const e=createPrologueSession({ui});
  async function step(cmd,pattern,cost=1) {
    const t=e.state.turns,start=output.length;
    await e.processInput(cmd);
    assert.equal(e.state.turns-t,cost,cmd);
    const result=output.slice(start).join('\n');
    if(pattern)assert.match(result,pattern,cmd);
    return result;
  }
  return {e,step};
}
async function atCliff(ground=false){
  const g=session(),s=g.e.state;
  await g.e.transitionChapter({to:'tundra',roomCandidates:['platform']});
  s.setFlag('tundra_platform_entry');
  s.setFlag('cottage_magpie_escaped');s.setFlag('cottage_cage_open');s.placeItem('cage','inventory');
  s.setCnt('vertex_shadow_tick',8*13+5);s.clearFlag('vertex_lever_up');
  for(const input of ['d','ne','ne'])await g.step(input);
  if(ground)await g.step('drop cage');
  return g;
}
async function reload(e) {
  const packet=structuredClone(e.serialize()),g=session();
  await g.e.deserialize(packet);
  assert.deepEqual(g.e.state.serialize(),packet.state);
  return g;
}
test('裂缝需主动察看，途经的鼠群与受困个体各自回应，发现可保存',async()=>{
  let {e,step}=await atCliff();
  assert.equal(lemmingView(e.state).identified,false);
  await step('examine lemming',/lemmings leaping off the cliff/);
  await step('take lemming from fissure',/lemmings aren't in the fissure/);
  await step('take lemming',/struggles away/);
  assert.equal(lemmingView(e.state).location,'cliff_edge');
  await step('搜索岩缝',/trapped lemming/);
  ({e,step}=await reload(e));
  for(let i=0;i<16;i++)await step('look');
  await step('examine lemming',/eyes that glare at you/);
  await step('take lemming from fissure',/squirms violently/);
  assert.equal(lemmingView(e.state).held,true);
});
test('手持笼或地上笼均可收容，正常两次续玩、免费查物与移动后同一只安全回园',async()=>{
  for(const ground of [false,true]){
    let {e,step}=await atCliff(ground);
    await step('examine fissure');await step('take lemming');
    ({e,step}=await reload(e));
    await step('score',undefined,0);await step('i',undefined,0);
    const score=e.state.score;
    await step('put lemming in cage',/scampers uneasily/);
    assert.equal(e.state.score,score+1);assert.equal(lemmingView(e.state).secure,false);
    ({e,step}=await reload(e));
    await step('close cage',/close the birdcage/);
    await step('take lemming',/can't reach into the birdcage/);
    if(ground)await step('take cage');
    for(const cmd of ['sw','sw','u','enter white door'])await step(cmd);
    assert.equal(e.state.room,'herb_garden');assert.ok(lemmingView(e.state.serialize()).secure);
    await step('look in cage',/lemming in the birdcage/);
    const gained=e.state.score;
    await step('open cage',/scrambles out of the cage/);
    assert.ok(lemmingView(e.state).escaped);assert.equal(cageView(e.state).lemming,false);
    await step('examine lemming',/can't see any lemming/,0);
    assert.equal(e.state.score,gained);
  }
});
test('等候、走开和闭笼装不进去均在该回合尾失手，后续观察与折返也没有第二只',async()=>{
  for(const [action,text] of [['wait',/flings itself joyfully off the cliff/],['sw',/scurries out of sight/],['put lemming in cage',/open the birdcage to do that/]]){
    let {e,step}=await atCliff();const score=e.state.score;
    if(action.startsWith('put'))await step('close cage');
    await step('look in fissure');await step('take lemming');
    await step(action,text);
    if(action==='sw')await step('ne');
    await step('sw');await step('ne');
    ({e,step}=await reload(e));
    await step('examine fissure',/nothing unusual/);await step('take lemming',/struggles away/);
    assert.ok(lemmingView(e.state).escaped);assert.equal(e.state.score,score);
  }
});
test('敞笼出逃与立即取回，计分只在第一次放入',async()=>{
  const {e,step}=await atCliff();const score=e.state.score;
  await step('examine fissure');await step('take lemming');await step('put lemming in cage');
  await step('take lemming',/out of the birdcage/);await step('put lemming in cage');
  const output=await step('look in cage',/see a lemming in the birdcage/);
  assert.match(output,/scrambles out of the cage/);
  assert.equal(e.state.score,score+1);assert.equal(e.state.itemAt('lemming'),'destroyed');
});
test('敞笼留崖边且玩家走开，返回同一场景才目击挣脱',async()=>{
  const {e,step}=await atCliff(true);
  await step('examine fissure');await step('take lemming');await step('put lemming in cage');
  assert.doesNotMatch(await step('sw'),/scrambles out of the cage/);
  assert.equal(e.state.itemAt('lemming'),'cage');
  await step('ne',/scrambles out of the cage/);
  assert.equal(e.state.itemAt('lemming'),'destroyed');
});
test('旧握鼠档保留物位，旧已捕获的鼠在读入时安全合笼',async()=>{
  for(const loc of ['inventory','cage','destroyed']){
    const {e}=await atCliff(),save=e.serialize();
    save.state.itemLoc.lemming=loc;
    save.state.flags=save.state.flags.filter(f=>f!=='tundra_lemming_rules');
    if(loc==='cage')save.state.flags.push('cage_has_lemming','scored_lemming_tundra');
    if(loc==='destroyed')save.state.flags.push('cage_has_lemming');
    const g=session();await g.e.deserialize(save);
    assert.equal(g.e.state.turns,save.state.turns);assert.equal(g.e.state.score,save.state.score);
    assert.equal(g.e.state.itemAt('lemming'),loc);
    await g.step('look');assert.equal(g.e.state.itemAt('lemming'),loc);
    if(loc==='inventory'){await g.step('put lemming in cage');await g.step('close cage');}
    assert.equal(lemmingView(g.e.state).secure,loc!=='destroyed');
    assert.equal(cageView(g.e.state).lemming,loc!=='destroyed');
  }
});

test('从小屋携笼往荒野的六处道路，观察和伸手后仍可携笼；开笼后旅鼠立即跑远',async()=>{
  const journey=await atCliff();
  for(const input of ['examine fissure','take lemming','put lemming in cage','close cage','sw','sw','u','enter white door','open back door','enter back door','open front door','enter front door'])
    await journey.step(input);
  for(const [direction,room] of [[null,'bluff'],['se','craters_edge'],['w','under_cliff'],['sw','bottom_of_stairs'],['e','the_bend'],['e','moor']]){
    if(direction)await journey.step(direction);
    assert.equal(journey.e.state.room,room);
    await journey.step('examine lemming',/eyes that glare at you/);
    await journey.step('take lemming',/reach into the birdcage/);
    const fork=await reload(journey.e);
    if(room==='the_bend')await fork.step('drop cage');
    await fork.step('open cage',/scrambles out of the cage and scurries out of sight/);
    assert.equal(fork.e.state.itemAt('lemming'),'destroyed');
    assert.equal(fork.e.state.score,journey.e.state.score);
    const restored=await reload(fork.e);
    await restored.step('examine lemming',/can't see any lemming/,0);
    await restored.step('look in cage',/nothing unusual/);
    assert.ok(lemmingView(journey.e.state).secure);
  }
});

test('旧视觉存档的裂缝发现只还原到同一只仍在岩缝里的旅鼠',async()=>{
  const {makeVisualSave,restoreVisualSave}=await import('../save.js');
  for(const known of [false,true]){
    const {e}=await atCliff(),g=session();
    const packet=makeVisualSave(e,{room:'cliff_edge',x:315,y:145,face:'up',knowledge:{observed:known?['cliff_edge:fissure']:[],paper:{observed:[],identified:[]}}});
    packet.engine.state.flags=packet.engine.state.flags.filter(key=>key!=='tundra_lemming_rules');
    await restoreVisualSave(g.e,JSON.stringify(packet));
    assert.equal(lemmingView(g.e.state).identified,known);
    await g.step('take lemming',known?/out of the fissure/:/struggles away/);
  }
});

test('携闭笼回到小屋再开笼，旅鼠始终经前门逃走，后门保持原状',async()=>{
  for(const frontOpen of [false,true]){
    for(const backOpen of [false,true]){
      const {e,step}=await atCliff();
      for(const cmd of ['examine fissure','take lemming','put lemming in cage','close cage','sw','sw','u','enter white door','open back door','enter back door'])
        await step(cmd);
      assert.equal(e.state.room,'cottage');
      if(!backOpen)await step('close back door');
      if(frontOpen)await step('open front door');
      if(frontOpen!==backOpen)await step('drop cage');
      const score=e.state.score;
      await step('open cage',frontOpen?/out the open front door/:/nudges open the front door/);
      assert.equal(cageView(e.state).open,true);
      assert.equal(e.state.hasFlag('cottage_front_open'),true);
      assert.equal(e.state.hasFlag('cottage_back_open'),backOpen);
      const restored=await reload(e);
      await restored.step('examine lemming',/can't see any lemming/,0);
      await restored.step('enter front door');
      assert.equal(restored.e.state.room,'bluff');
      assert.equal(restored.e.state.score,score);
      assert.ok(lemmingView(restored.e.state).escaped);
    }
  }
});

test('崖边奔跑的鼠群经过岩缝，点击只命中看得见的个体，静态画面也能观察',()=>{
  for(const t of [0,.5,1.2,2.5]){
    const path=cliffColony(t).find(p=>p.alpha>=.2 && Math.hypot(p.x-316,p.y-138)<12);
    assert.ok(path);
    const target=herdTarget(t,{x:path.x,y:path.y-3});
    assert.equal(target.actions[0].command,'examine lemmings');
    assert.equal(herdTarget(t,{x:30,y:190}),null);
  }
});

test('崖口站定的 F 始终朝向经过的鼠群，不把空雪地当成可点击的动物',()=>{
  const feet={x:235,y:243};
  const expected=herdTarget(0,feet,0,true);
  assert.equal(expected.actions[0].command,'examine lemmings');
  assert.ok(Math.hypot(expected.x-feet.x,expected.y-feet.y)<expected.radius);
  for(let i=0;i<400;i++)assert.deepEqual(herdTarget(i/4,feet,0,true),expected);
  assert.equal(herdTarget(0,feet),null);
  assert.equal(herdTarget(0,{x:94,y:224},0,true),null);
});

test('发现岩缝后鼠群仍不可捕获，只有受困的那只可入笼，合闩不重复得分',async()=>{
  const {e,step}=await atCliff(),s=e.state,score=s.score;
  assert.match(cliffClue(s),/雪屑/);
  await step('examine fissure');
  const reach=cliffChoice(s,'examine fissure');
  assert.equal(reach.command,'take lemming');
  await step('examine lemmings',/lemmings leaping/);
  await step(cliffChoice(s,'examine lemmings').command,/struggles away/);
  assert.equal(s.itemAt('lemming'),'cliff_edge');
  assert.ok(lemmingView(s).identified);
  await step(reach.command);
  assert.equal(s.score,score);
  const insert=cliffChoice(s,reach.command);
  await step(insert.command);
  assert.equal(cageStatus(s),'旅鼠在笼中 · 门开着');
  assert.equal(s.score,score+1);
  await step(cliffChoice(s,insert.command).command);
  assert.equal(cageStatus(s),'旅鼠在笼中 · 已上闩');
  assert.equal(s.score,score+1);
});
