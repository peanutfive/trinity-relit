import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {roadrunnerView,TOWER_RUBY_BOX} from '../roadrunner-story.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';
import {ferryView} from '../ferry-state.js';
import {attentionTargets,attentionBeat,attentionFrame,attentionChoice} from '../islet-attention.js';
import {perchFrame,perchHit,perchMotion,perchChoices} from '../islet-perch.js';
import {resolveInteraction} from '../interaction-intent.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {recordCompanionArrival} from '../roadrunner-layout.js';

const ask='ask roadrunner for ruby',point='point at ruby';
async function island(save){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){}}});
  if(save)await game.deserialize(structuredClone(save));
  const s=game.state;
  const doIt=async(cmd,cost)=>{
    const turn=s.turns;
    lines.length=0;
    await game.processInput(cmd);
    if(cost!==undefined)assert.equal(s.turns-turn,cost,cmd);
    return lines.join(' ');
  };
  if(!save){
    await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
    await doIt('u');s.take('gnomon');await installCarriedGnomon(game);
    for(const id of ['silver_coin','spade','bandage','splinter'])s.take(id);
    s.wear('shroud');
    for(const cmd of ['turn ring to sixth symbol','d','sw'])await doIt(cmd);
    for(let i=0;i<12&&!ferryView(s).docked;i++)await doIt('look');
    for(const cmd of ['enter dory','give silver coin to oarsman','s'])await doIt(cmd);
    assert.equal(s.itemAt('ruby'),'roadrunner_beak');
  }
  return {s,doIt,save:()=>game.serialize()};
}
function beforeOpening(s){
  s.setCnt('vertex_shadow_tick',160);s.setFlag('vertex_lever_up');
}
test('索要、指向和取物各自的时间与来源，脚边真的有物也不能拿下菌盖上的红宝石',async()=>{
  const {s,doIt,save}=await island();
  const score=s.score;
  assert.match(await doIt('look on toadstool',1),/没什么特别/);
  assert.match(await doIt('take ruby from roadrunner',1),/够不着走鹃/);
  assert.match(await doIt('take ruby from toadstool',1),/不在菌盖/);
  assert.match(await doIt(ask,0),/落在菌盖上/);
  assert.equal(s.itemAt('ruby'),'islet_crown');
  assert.match(await doIt('向走鹃索要红宝石',0),/歪了歪/);
  assert.match(await doIt(point,1),/歪了歪/);
  assert.match(await doIt('look on toadstool',1),/有一颗红宝石/);
  assert.doesNotMatch(await doIt('examine roadrunner',1),/喙里衔着/);
  assert.match(await doIt('take ruby from roadrunner',1),/不在走鹃嘴里/);
  assert.match(await doIt('take ruby from box',0),/看不到箱子/);
  assert.match(await doIt('take ruby from pocket',1),/不在你的口袋/);
  for(const cmd of ['take ruby from toadstool','take ruby','touch ruby','take all'])
    assert.match(await doIt(cmd,1),/够不着/);
  for(const item of ['bandage','spade','splinter'])await doIt('throw '+item+' through door',1);
  const g=await island(save());
  assert.match(await g.doIt('take all',1),/The splinter:.*The spade:.*The bandage:.*The ruby:.*too high/s);
  assert.ok(['spade','splinter','bandage'].every(id=>g.s.has(id)));
  assert.equal(g.s.itemAt('ruby'),'islet_crown');assert.equal(g.s.score,score);
});
test('恰在开门那一步松喙，过门的是空喙走鹃；离岛前看得见，下塔后只放一次',async()=>{
  const {s,doIt,save}=await island();
  beforeOpening(s);
  const before=s.serialize();
  assert.match(await doIt(point,1),/落在菌盖上.*打开了.*穿过/s);
  assert.equal(recordCompanionArrival(before,s).carrying,false);
  assert.equal(s.itemAt('ruby'),'islet_crown');
  const motion=perchMotion(before,s,point,0);
  assert.ok(perchFrame(motion,.17).bird.carrying);
  for(const t of [.28,.39,.52,.72,.92]){
    const f=perchFrame(motion,t);
    assert.ok(!f.bird.carrying&&f.gem);
  }
  assert.equal(perchFrame(motion,1),undefined);
  const g=await island(save());
  assert.match(await g.doIt(ask,0),/看不到走鹃/);
  assert.match(await g.doIt('take ruby from roadrunner',0),/看不到走鹃/);
  assert.match(await g.doIt(point,1),/没发生/);
  await g.doIt('enter door',1);
  assert.equal(g.s.room,'shack');
  for(const cmd of ['w','d','d']){
    assert.match(await g.doIt('examine ruby',0),/can't see any ruby/);
    await g.doIt(cmd,1);
  }
  assert.equal(g.s.itemAt('ruby'),TOWER_RUBY_BOX);
  assert.equal(g.s.room,'base_of_tower');
  const score=g.s.score;
  await g.doIt('take ruby',1);assert.equal(g.s.score,score+1);
  await g.doIt('put ruby on box',1);await g.doIt('take ruby',1);assert.equal(g.s.score,score+1);
});
test('鸟、宝石、菌盖和门从画面上分别点，离开的鸟没有隔空动作',async()=>{
  const {s,doIt}=await island();
  function target(x,y,padding=0){
    return pointerTarget(getHotspots(s),{x,y},{padding});
  }
  assert.equal(resolveInteraction(s,target(373,43).alternate),ask);
  assert.equal(perchHit({x:380,y:67},s),'ask');
  assert.equal(perchHit({x:416,y:47},s),'point');
  await doIt('指向红宝石',1);
  for(const margin of [0,10]){
    assert.equal(target(390,52,margin).itemId,'ruby');
    assert.equal(target(373,43,margin).kind,'companion_bird');
    assert.equal(target(409,85,margin).id,'islet:crown');
    assert.equal(target(363,135,margin).id,'islet:gate');
  }
  beforeOpening(s);await doIt('look',1);
  assert.ok(!roadrunnerView(s).visible);
  assert.equal(perchHit({x:397,y:79},s),'reach');
  assert.deepEqual(perchChoices(s,'examine ruby').map(a=>a.command),['take ruby']);
  await doIt('n',1);await doIt('s',1);
  assert.equal(s.itemAt('ruby'),'islet_crown');assert.ok(!roadrunnerView(s).visible);
});

test('沿视线选中已经出现的景物，询问不等于指向，也不会索取红宝石',async()=>{
  const {s,doIt,save}=await island();
  s.setCnt('vertex_shadow_tick',155);s.setFlag('vertex_lever_up');
  const focus=()=>attentionTargets(getHotspots(s));
  assert.deepEqual(focus().map(o=>o.word),['sun','door','toadstool']);
  assert.match(await doIt('point at shadow',0),/眼下看不到/);
  for(const noun of ['sun','shadow','door','mushroom','crown']){
    const response=await doIt('ask roadrunner about '+noun,0);
    assert.match(response,['sun','shadow'].includes(noun)?/困惑/:/歪了歪/);
  }
  assert.equal(s.counters.vertex_shadow_tick,155);
  await doIt('point to crown',1);
  assert.equal(s.counters.vertex_shadow_tick,156);
  for(const target of focus()){
    const [x,y]=target.focusPoint;
    assert.equal(pointerTarget(focus(),{x,y},{padding:4})?.word,target.word);
  }
  assert.match(await doIt('ask bird about shadow',0),/影尖/);
  beforeOpening(s);
  const base=save();
  for(const noun of ['door','toadstool','sun','shadow']){
    const g=await island(base);
    const result=await g.doIt('point at '+noun,1);
    assert.match(result,/(困惑|歪了歪).*打开了.*穿过/s);
    assert.equal(g.s.itemAt('ruby'),'roadrunner_beak');
    assert.deepEqual(attentionChoice(g.s,'examine roadrunner'),[]);
    assert.match(await g.doIt('ask roadrunner about '+noun,0),/看不到走鹃/);
    assert.match(await g.doIt('point at '+noun,1),/没发生/);
  }
  await doIt('n',1);
  assert.match(await doIt('point at sun',1),/没发生/);
});

test('鸟依照目标转头再看人，含石时嘴始终闭合，日光不引发瞥视',async()=>{
  const {s}=await island();beforeOpening(s);
  const pose=word=>attentionBeat(s.serialize(),'ask roadrunner about '+word,3,288);
  const turn=pose('toadstool');
  const early=attentionFrame(turn,3.3).bird,late=attentionFrame(turn,3.8).bird;
  assert.equal(early.facing,'right');assert.equal(late.facing,'left');
  assert.ok(early.headTilt>0&&late.headTilt<0);
  assert.equal(early.gape+late.gape,0);assert.ok(early.carrying&&late.carrying);
  assert.equal(attentionFrame(turn,4.3),undefined);
  assert.equal(attentionFrame(pose('sun'),3.3).bird.lean,0);
});
