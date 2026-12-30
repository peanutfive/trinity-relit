import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {hiveOpeningView} from '../hive-opening.js';
import {GameState} from '../../js/engine.js';
import {advanceFlytrap,captureHiveBee,freeFlytrapAction,handleFlytrapAction,northBogTrapChoices,northBogTrapView,parseFlytrapAction} from '../north-bog-flytrap.js';

function fixture(save){
  const s=save?GameState.deserialize(save):new GameState();
  if(!save){s.chapter='wabe';s.room='north_bog';s.turns=215;}
  const lines=[],e={print:line=>lines.push(line)};
  function act(text){
    const cmd=parseFlytrapAction(s,text);
    assert.ok(cmd);
    const free=freeFlytrapAction(s,cmd);
    if(free)return free;
    lines.length=0;s.turns++;
    assert.ok(handleFlytrapAction(s,e,cmd));
    advanceFlytrap(s,e);return lines.join('\n');
  }
  return {s,e,lines,act};
}

test('未惹蜂时敞开的捕蝇草可观察和闻味，查无巨蜂不耗回合',()=>{
  const {s,e,act}=fixture();
  assert.deepEqual(northBogTrapView(s.serialize()),{here:true,open:true,beeCaught:false,remaining:0});
  assert.equal(captureHiveBee(s,e,{arrived:true}),false);
  assert.match(act('examine venus flytrap'),/open jaws are fully three feet/);
  assert.match(act('look inside the flytrap'),/morning dew/);
  assert.match(act('闻捕蝇草'),/corn syrup/);
  const before=s.turns;
  assert.match(act('listen to bee'),/can't hear any bee/);assert.match(act('examine bee'),/can't see any bee/);
  assert.equal(s.turns,before);
  assert.ok(northBogTrapChoices(s).every(c=>parseFlytrapAction(s,c.command)));
  s.room='south_bog';
  assert.equal(parseFlytrapAction(s,'examine flytrap'),null);assert.deepEqual(northBogTrapChoices(s),[]);
});

test('捕到追来的蜂不重复计分，两条退路可保住已取得的蜂蜜和配料',()=>{
  for(const wayHome of [['chasms_brink','bluff','cottage'],['chasms_brink','under_cliff','craters_edge','bluff','cottage']]){
    const {s,e,lines}=fixture();
    s.take('honey');s.setFlag('hive_honey_taken');s.setCnt('hive_stings',2);s.score=47;
    assert.ok(captureHiveBee(s,e,{arrived:true}));
    assert.match(lines.at(-1),/faint buzzing dies away/);
    assert.deepEqual(northBogTrapView(s.serialize()),{here:true,open:false,beeCaught:true,remaining:10});
    assert.ok(!captureHiveBee(s,e));assert.equal(lines.length,1);
    const restored=fixture(s.serialize());
    for(const room of wayHome){
      restored.s.room=room;restored.s.turns++;advanceFlytrap(restored.s,restored.e);
      assert.equal(captureHiveBee(restored.s,restored.e),false);
    }
    assert.equal(restored.s.score,47);assert.equal(restored.s.itemAt('honey'),'inventory');
    assert.equal(restored.s.cnt('hive_stings'),2);
  }
});

test('捕蜂十拍后才开颚，原地解说与离场静默均保留永久捕蜂状态',()=>{
  for(const onSite of [true,false]){
    const f=fixture();
    f.s.setCnt('hive_stings',2);f.s.setFlag('cottage_milk_offered');
    captureHiveBee(f.s,f.e);
    for(let i=1;i<=9;i++)assert.doesNotMatch(f.act('examine flytrap'),/slowly reopen/);
    assert.equal(northBogTrapView(f.s).remaining,1);
    let last;
    if(onSite)last=f.act('examine flytrap');
    else {f.s.room='bluff';f.lines.length=0;f.s.turns++;advanceFlytrap(f.s,f.e);last=f.lines.join('\n');}
    if(onSite){assert.match(last,/tightly closed jaws/);assert.match(last,/slowly reopen/);}
    else assert.equal(last,'');
    f.s.room='north_bog';
    assert.match(f.act('examine flytrap'),/open jaws/);assert.ok(f.s.hasFlag('cottage_milk_offered'));
    assert.ok(northBogTrapView(f.s.serialize()).beeCaught);assert.ok(!captureHiveBee(f.s,f.e));
    assert.match(f.act('listen to bee'),/can't hear any bee/);
  }
});

test('玩家先碰闭双颚时蜂不能进入；九拍到期后仍在场才会落入重新张开的颚',()=>{
  const {s,e,lines,act}=fixture();
  assert.match(act('touch flytrap'),/barely manage to leap away/);
  assert.equal(northBogTrapView(s).remaining,9);
  s.setCnt('hive_stings',1);
  assert.ok(!captureHiveBee(s,e,{arrived:true}));assert.match(lines.at(-1),/no means of entry/);
  assert.ok(!captureHiveBee(s,e));assert.equal(lines.length,2);
  assert.match(act('look in flytrap'),/is closed/);
  assert.match(act('open flytrap'),/refuses to open/);
  for(let i=0;i<6;i++)act('examine flytrap');
  assert.match(act('examine flytrap'),/slowly reopen/);
  assert.ok(captureHiveBee(s,e));assert.equal(northBogTrapView(s).remaining,10);
  assert.equal(s.cnt('hive_stings'),1);
});


async function playFromCottage(){
  const session=createPrologueSession(),log=[];
  session.ui.text=t=>log.push(t);
  await session.transitionChapter({to:'wabe',roomCandidates:['cottage']});
  async function act(q){
    log.length=0;await session.processInput(q);return log.join('\n');
  }
  await act('open front door');
  return {session,act};
}
test('走两条正常取蜜路线回小屋，交蜜后从屋门到北沼诱蜂；重读存档、摸巢、返屋均不复活单蜂',async()=>{
  for(const home of [['w','ne','e'],['e','nw','e']]){
    const {session,act}=await playFromCottage();
    for(const cmd of ['w','sw','e','reach into hive','reach into hive',...home])await act(cmd);
    assert.equal(session.state.room,'cottage');
    await act('put hand in cauldron');
    const score=session.state.score,start=session.state.turns;
    assert.ok(session.state.hasFlag('cottage_honey_offered'));
    await session.deserialize(session.serialize());
    for(const cmd of ['w','sw'])await act(cmd);
    assert.match(await act('w'),/faint buzzing dies away/);
    assert.equal(session.state.turns,start+3);assert.equal(session.state.score,score);
    assert.equal(hiveOpeningView(session.state).beeVisible,false);
    await session.deserialize(session.serialize());
    assert.equal(northBogTrapView(session.state).remaining,10);
    assert.match(await act('listen to bee'),/hear any bee/);assert.equal(session.state.turns,start+3);
    assert.match(await act('listen to flytrap'),/silent/);assert.equal(session.state.turns,start+4);
    for(const cmd of ['e','e','touch hive',...home])await act(cmd);
    assert.equal(session.state.room,'cottage');assert.equal(session.state.score,score);
    assert.ok(session.state.hasFlag('cottage_honey_offered'));assert.ok(!session.state.dead);
    assert.equal(hiveOpeningView(session.state).stings,2);
    assert.ok(northBogTrapView(session.state.serialize()).beeCaught);
  }
});
test('先绕道碰闭捕蝇草，再惹蜂折回，巨蜂先盘旋、继续追赶并在开颚后入内',async()=>{
  const {session,act}=await playFromCottage();
  for(const cmd of ['w','sw','w'])await act(cmd);
  assert.ok(!northBogTrapView(session.state).beeCaught);
  await act('touch flytrap');
  for(const cmd of ['e','e','reach into hive','reach into hive','w'])await act(cmd);
  assert.match(await act('w'),/no means of entry/);
  assert.equal(session.state.room,'north_bog');
  assert.deepEqual(northBogTrapView(session.state),{here:true,open:false,beeCaught:false,remaining:3});
  assert.ok(hiveOpeningView(session.state).beeVisible);
  await session.deserialize(session.serialize());
  await act('e');await act('w');
  const atReopen=await act('listen to flytrap');
  assert.match(atReopen,/circling above/);assert.match(atReopen,/slowly reopen/);
  assert.doesNotMatch(atReopen,/faint buzzing dies away/);
  assert.ok(hiveOpeningView(session.state).beeVisible);
  assert.match(await act('look'),/faint buzzing dies away/);
  assert.equal(northBogTrapView(session.state).remaining,10);assert.equal(hiveOpeningView(session.state).stings,2);
  for(let i=0;i<9;i++)await act('examine flytrap');
  const start=session.state.turns;
  assert.match(await act('wait'),/slowly reopen/);
  assert.equal(session.state.turns,start+1);
  assert.deepEqual(northBogTrapView(session.state),{here:true,open:true,beeCaught:true,remaining:0});
  for(const cmd of ['e','e','look','look','look','look'])await act(cmd);
  assert.equal(session.state.room,'under_cliff');assert.ok(!session.state.dead);
  assert.equal(hiveOpeningView(session.state).beeVisible,false);assert.ok(session.state.has('honey'));
});

test('北沼安静时等候四拍，最后一次等到叶颚张开就停',async()=>{
  // On the direct route a bubble crosses the bog three turns into the
  // wait. Looking around the cottage first gives an uninterrupted wait.
  for(const quiet of [true,false]){
    const {session,act}=await playFromCottage();
    if(quiet)await act('look');
    for(const c of ['w','sw','w','touch flytrap'])await act(c);
    const start=session.state.turns;
    for(const elapsed of quiet?[4,8,9]:[3,7,9]){
      const reply=await act('wait');
      if(elapsed===3)assert.match(reply,/肥皂泡/);
      assert.equal(session.state.turns,start+elapsed);
      assert.equal(northBogTrapView(session.state).open,elapsed===9);
    }
  }
});
