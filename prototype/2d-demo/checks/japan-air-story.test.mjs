import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {JAPAN_AIR,JAPAN_SANDPILE,AIR_ENDING,sandpileItems} from '../japan-air-story.js';

async function atMoor(){
  const e=createPrologueSession(),lines=[];e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:'wabe',roomCandidates:['moor']});
  const s=e.state;s.clearFlag('vertex_lever_up');
  s.setCnt('vertex_shadow_tick',136);s.take('umbrella');s.take('cage');s.moveItem('lemming','cage');
  s.toPocket('paper_bird');s.wear('watch');s.score=22;s.turns=84;
  const cmd=async input=>{lines.length=0;await e.processInput(input);return lines.join('\n');};
  return {e,cmd};
}

test('真实第六符号与两种镜像：闭伞不限制携笼入门，撑着的伞会挡住门洞并消耗一拍',async()=>{
  for(const flipped of [false,true]){
    const {e,cmd}=await atMoor();const s=e.state;s.flipped=flipped;s.setCnt('vertex_shadow_tick',6);
    assert.match(await cmd('enter white door'),/closed/);assert.equal(s.room,'moor');
    s.setCnt('vertex_shadow_tick',136);
    await cmd('open umbrella');assert.match(await cmd('enter white door'),/never fit/);assert.equal(s.room,'moor');
    assert.equal(s.turns,87);await cmd('close umbrella');
    assert.match(await cmd('enter white door'),/fourteen hundred feet/);assert.equal(s.turns,89);assert.equal(s.room,JAPAN_AIR);
    assert.equal(s.score,22);assert.ok(s.hasFlag('japan_air_entered'));
  }
});

test('入空后免费操作不会坠亡；错误的付费观察触发渡河终局，读档可恢复原坠落点',async()=>{
  const {e,cmd}=await atMoor();await cmd('enter white door');const saved=e.serialize();
  for(const input of ['inventory','score','d','out','in','n','examine girl'])await cmd(input);
  assert.equal(e.state.turns,85);assert.equal(e.state.dead,false);
  const text=await cmd('look');assert.match(text,/several hundred feet/);assert.match(text,/last few hundred feet/);
  assert.equal(e.state.dead,true);assert.equal(e.state.turns,85);assert.ok(e.state.hasFlag(AIR_ENDING));
  await e.deserialize(saved);assert.equal(e.state.room,JAPAN_AIR);assert.equal(e.state.dead,false);
  assert.match(await cmd('wait'),/last few hundred feet/);assert.equal(e.state.turns,85);
});

test('着陆时真实手持物散落沙堆，握持恢复与内容独立，收起伞后不能由普通纸直接返程',async()=>{
  const {e,cmd}=await atMoor();const s=e.state;s.take('gnomon');s.take('honey');
  await cmd('enter white door');const text=await cmd('open umbrella');
  assert.match(text,/death-plunge slows/);assert.match(text,/rise to your feet/);
  assert.equal(s.room,'playground');assert.equal(s.score,22);assert.equal(s.turns,86);
  assert.deepEqual(new Set(sandpileItems(s)),new Set(['umbrella','gnomon','cage']));
  assert.equal(s.itemAt('paper_bird'),'pocket');assert.equal(s.itemAt('watch'),'worn');assert.ok(s.carrying('honey'));
  assert.equal(s.itemAt('lemming'),'cage');assert.ok(s.hasFlag('umbrella_open'));assert.ok(s.hasFlag('japan_air_landed'));
  const slot=s.cnt('japan_sand_slot_gnomon');
  await e.deserialize(e.serialize());
  assert.match(await cmd('look in sandpile'),/Aside from yourself/);assert.match(await cmd('take cage'),/out of the sandpile/);
  assert.match(await cmd('take umbrella from sandpile'),/out of the sandpile/);
  assert.ok(e.state.carrying('cage'));assert.equal(e.state.itemAt('gnomon'),JAPAN_SANDPILE);assert.equal(e.state.cnt('japan_sand_slot_gnomon'),slot);
  assert.match(await cmd('close umbrella'),/close the umbrella/);
  assert.match(await cmd('ride bird'),/can't ride that/);const turns=e.state.turns;
  assert.match(await cmd('out'),/Which way/);assert.match(await cmd('enter white door'),/see the door from here/);
  assert.equal(e.state.turns,turns);assert.equal(e.state.room,'playground');
});

test('原版允许不带伞入门，缺席的伞免费拒绝，下一次有耗时的动作才会坠亡',async()=>{
  const {e,cmd}=await atMoor();await cmd('drop umbrella');await cmd('enter white door');
  const before=e.state.turns;assert.equal(e.state.room,JAPAN_AIR);
  assert.match(await cmd('open umbrella'),/see any umbrella/);assert.equal(e.state.turns,before);
  assert.equal(e.state.dead,false);await cmd('wait');assert.ok(e.state.hasFlag(AIR_ENDING));
});

test('沙堆中的笼只能隔栏看，取到手上才能细看旅鼠；在地面两室开笼都会跑走',async()=>{
  const {e,cmd}=await atMoor();
  await cmd('enter white door');await cmd('open umbrella');
  const landed=e.serialize();
  for(const action of ['examine lemming','take lemming'])
    assert.match(await cmd(action),/see any lemming/);
  assert.match(await cmd('look in cage'),/lemming/);
  assert.match(await cmd('open cage'),/scurries out of sight/);
  for(const room of ['playground','shelter']){
    await e.deserialize(landed);await cmd('take cage');
    if(room==='shelter')await cmd('e');
    assert.match(await cmd('examine lemming'),/beady eyes/);
    assert.match(await cmd('take lemming'),/closed/);
    assert.match(await cmd('open cage'),/scurries out of sight/);
    assert.equal(e.state.itemAt('lemming'),'destroyed');
  }
});
