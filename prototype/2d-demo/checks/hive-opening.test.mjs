import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {hiveOpeningChoices,hiveOpeningView,parseHiveOpening} from '../hive-opening.js';
import {riverEndingResult} from '../river-ending-story.js';
import {getCliffHotspots} from '../cliff-actions.js';

async function cliffSession() {
  const lines=[];
  const e=createPrologueSession();
  e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:'wabe',roomCandidates:['under_cliff']});
  async function step(input,moves,pattern,points=0) {
    const before=e.serialize().state;
    lines.length=0;
    await e.processInput(input);
    const output=lines.join('\n');
    if(pattern)assert.match(output,pattern,input);
    assert.equal(e.state.turns-before.turns,moves,input);
    assert.equal(e.state.score-before.score,points,input);
    return output;
  }
  return {e,step,view:()=>hiveOpeningView(e.state)};
}
const reach='reach into hive';
test('从旧存档能看进巢口、触摸纸壁或退开，尚未有蜂和蜂蜜',async()=>{
  const {e,step,view}=await cliffSession();
  await e.deserialize(e.serialize());
  assert.deepEqual(view(),{disturbed:false,beeVisible:false,stings:0,honeyHeld:false,honeyTaken:false,ending:null});
  assert.ok(getCliffHotspots(e.state)[0].actions.some(a=>a.command===reach));
  assert.deepEqual(hiveOpeningChoices(e.state).map(a=>a.id),['hive-peer','hive-reach']);
  await step('look in opening',1,/Little can be seen/);
  await step('touch hive',1,/dry and papery/);
  await step('take hive',1,/crescendo/);
  await step('take honey',0,/see any honey/);
  assert.equal(view().disturbed,false);
});
test('两次伸手才带回蜂蜜，立即撤退可从两条路回小屋；室内不会被蜇',async()=>{
  for(const route of [
    [['w','chasms_brink'],['ne','bluff'],['e','cottage']],
    [['e','craters_edge'],['nw','bluff'],['e','cottage']],
  ]){
    const {e,step,view}=await cliffSession();
    // These are the normal return routes through the already opened cottage door.
    await e.transitionChapter({to:'wabe',roomCandidates:['cottage']});
    await e.processInput('open front door');await e.processInput('w');
    await e.processInput('sw');await e.processInput('e');
    assert.equal(e.state.room,'under_cliff');
    await step('put hand in hive',1,/shake a gigantic bee off/);
    assert.equal(view().honeyHeld,false);assert.equal(view().stings,1);
    const firstSting=e.serialize();
    await e.deserialize(firstSting);assert.equal(view().beeVisible,true);
    await step('examine bees',0,/only one bee/);await step('listen to bees',0,/only one bee/);
    assert.ok(hiveOpeningChoices(e.state).some(a=>a.id==='hive-bee'));
    const capture=await step('reach into opening',1,/golden handful of honey/,3);
    assert.match(capture,/second sting/);assert.equal(view().stings,2);
    await step('inventory',0);await step('score',0);
    assert.equal(e.state.itemAt('honey'),'inventory');
    await e.deserialize(e.serialize());
    for(const [direction,room] of route){
      await step(direction,1);
      assert.equal(e.state.room,room);
      assert.equal(view().beeVisible,room!=='cottage');
    }
    await step('examine honey',1,/all over your hand/);
    await step('drop honey',1,/sticks stubbornly/);await step('put honey in cauldron',1,/sticks stubbornly/);
    await step('take honey',1,/already holding/);
    assert.equal(e.state.itemAt('honey'),'inventory');
    await step('eat honey',1,/lick all the honey/);
    assert.equal(view().honeyHeld,false);assert.ok(view().honeyTaken);
    assert.equal(view().stings,2);assert.ok(!e.state.dead);
  }
});
test('折返可再取，贪取与拖延有不同的河岸结局，最后一拍不入账',async()=>{
  const {e,step,view}=await cliffSession();
  await step(reach,1,/burning pain/);
  const first=e.serialize();
  await step('w',1);await step('e',1);assert.ok(view().beeVisible);
  await step(reach,1,/golden handful/,3);
  const before=e.serialize().state;
  await step(reach,0,/Giant bees pour out/);
  assert.equal(view().ending,'swarm');assert.equal(e.state.itemAt('honey'),'inventory');
  assert.equal(riverEndingResult(before,e.serialize().state).turns,before.turns);
  await e.deserialize(first);
  await step('examine bee',1,/three-inch stinger/);assert.equal(view().stings,2);
  await step('wait',1,/circling above/);
  const waiting=e.serialize().state;
  await step('wait',0,/accumulated venom/);
  assert.equal(view().ending,'sting');assert.equal(view().honeyHeld,false);
  assert.equal(riverEndingResult(waiting,e.serialize().state).score,waiting.score);
});
test('只受一次蜇可以空手离开；洞穴和其他章节不会凭空出现巨蜂',async()=>{
  const {e,step,view}=await cliffSession();
  await step('伸手探进洞里',1,/shake a gigantic bee off/);
  await step('w',1);assert.equal(e.state.room,'chasms_brink');
  await step('ne',1);assert.equal(e.state.room,'bluff');
  assert.equal(view().honeyHeld,false);assert.equal(view().stings,1);
  assert.equal(parseHiveOpening(e.state,'reach into hive'),null);
  await e.transitionChapter({to:'wabe',roomCandidates:['ice_cavern']});
  assert.equal(view().beeVisible,false);
  await step('examine icicles',1);assert.equal(view().stings,1);
});
