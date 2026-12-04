import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {basinContents} from '../ranch-basin.js';

async function enterWashroom(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=text=>lines.push(text);
  await e.transitionChapter({to:'ranch',roomCandidates:['spare_room']});
  const s=e.state;
  s.take('binoculars');s.take('cage');s.placeItem('dead_lemming','cage');
  s.setFlag('cottage_magpie_escaped');s.wear('shroud');s.toPocket('credit_card');
  async function play(input,turns=1){
    const before=e.state.turns;lines.length=0;
    await e.processInput(input);assert.equal(e.state.turns-before,turns,input);return lines.join('\n');
  }
  await play('n');assert.equal(s.room,'bathroom');
  return {e,play};
}

test('从备用房间走进浴室，瓷池可放镜、拒绝满笼、离开后读档取镜',async()=>{
  const {e,play}=await enterWashroom();
  function intention(heldItem){
    const sink=getHotspots(e.state,{heldItem}).find(o=>o.kind==='ranch_sink');
    return resolveInteraction(e.state,sink,{heldItem,observed:new Set([sink.id])});
  }
  assert.equal(intention(null),'examine sink');
  assert.equal(intention('binoculars'),'put binoculars in sink');
  assert.match(await play(intention('binoculars')),/pair of binoculars in the sink/);
  const score=e.state.score;
  assert.match(await play(intention('cage')),/isn't enough room/);
  assert.equal(e.state.itemAt('cage'),'inventory');
  assert.match(await play(intention(null)),/pair of binoculars lying in the bowl/);
  await play('s');await e.deserialize(e.serialize());
  assert.ok(!getHotspots(e.state).some(o=>o.itemId==='binoculars'));
  assert.match(await play('take binoculars from sink',0),/aren't here/);
  await play('n');assert.match(await play('take binoculars from sink'),/out of the sink/);
  assert.equal(e.state.itemAt('binoculars'),'inventory');assert.equal(e.state.score,score);
});

test('池容量计入笼中动物；取出笼中旅鼠后能同时放下空笼和望远镜',async()=>{
  const {e,play}=await enterWashroom();
  await play('put cage in sink');assert.match(await play('look in cage'),/dead lemming/);
  assert.match(await play('put binoculars in sink'),/enough room/);
  assert.match(await play('put shroud in sink'),/taking off the burial shroud first/);
  assert.equal(e.state.itemAt('shroud'),'inventory');
  await play('take cage');await play('open cage');await play('take dead lemming');
  await play('put binoculars in sink');await play('put cage in sink');
  assert.deepEqual(basinContents(e.state),['cage','binoculars']);
  assert.match(await play('examine drain'),/a birdcage and a pair of binoculars lying in the bowl/);
});

test('放在口袋里的信用卡需先取出，滑入排水口后无法找回',async()=>{
  const {e,play}=await enterWashroom();await play('put credit card in sink');
  assert.equal(e.state.itemAt('credit_card'),'pocket');
  assert.match(await play('take credit card from pocket'),/credit card out of your pocket/);
  assert.match(await play('把信用卡放入洗手池'),/slips down the drain/);
  assert.equal(e.state.itemAt('credit_card'),'destroyed');
  assert.match(await play('take credit card from sink',0),/see any credit card/);
  assert.match(await play('look under sink'),/anything unusual under/);
});

test('池中旅鼠可观察并以简称取回，腕表摘下后滑入排水口',async()=>{
  const {e,play}=await enterWashroom();
  await play('open cage');await play('take dead lemming');await play('put lemming in sink');
  assert.match(await play('examine lemming'),/Drowned/);
  await play('take lemming');assert.equal(e.state.itemAt('dead_lemming'),'inventory');
  e.state.wear('watch');
  const result=await play('put watch in sink');
  assert.match(result,/taking off the wristwatch first/);assert.match(result,/slips down the drain/);
  await e.deserialize(e.serialize());assert.equal(e.state.itemAt('watch'),'destroyed');
  assert.deepEqual(basinContents(e.state),[]);
});
