import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {BIRD_ENDING,JAPAN_BIRD_AIR} from '../japan-bird-return.js';

// The original full-17 transcript reaches the open sixth door in 84 moves.
async function atDoor(){
  const e=createPrologueSession(), lines=[];
  e.ui.text=text=>lines.push(text);
  await e.transitionChapter({to:'wabe',roomCandidates:['moor']});
  const s=e.state;s.clearFlag('vertex_lever_up');s.setCnt('vertex_shadow_tick',136);
  s.take('umbrella');s.take('cage');s.moveItem('lemming','cage');s.toPocket('paper_bird');
  s.setFlag('bird_unfolded');s.wear('watch');s.score=22;s.turns=84;
  const cmd=async raw=>{lines.length=0;await e.processInput(raw);return lines.join('\n');};
  await cmd('enter white door');await cmd('open umbrella');
  assert.equal(s.turns,86);assert.equal(s.room,'playground');
  return {e,cmd};
}

async function meet(){
  const session=await atDoor(),{e,cmd}=session;
  await cmd('take umbrella');await cmd('take cage');await cmd('wait');
  assert.equal(e.state.turns,91);
  assert.match(await cmd('wait'),/umbrella in your hand catches her eye/);
  assert.equal(e.state.turns,93);
  return session;
}

async function grow(){
  const session=await meet(),{e,cmd}=session;
  await cmd('wait');await cmd('give umbrella to girl');await cmd('e');
  assert.equal(e.state.room,'shelter');
  assert.match(await cmd('take spade'),/Taken/);
  assert.match(await cmd('take paper from pocket'),/out of your pocket/);
  assert.match(await cmd('give paper to girl'),/hands it back/);
  assert.equal(e.state.score,26);
  assert.match(await cmd('w'),/paper bird is GROWING/);
  assert.equal(e.state.itemAt('paper_bird'),'japan_giant_bird');
  return session;
}

test('原版第 84 至 102 回合闭笼往返，巨鸟带玩家在空门前停驻，过门后收回投影',async()=>{
  const {e,cmd}=await grow();
  assert.match(await cmd('climb on bird'),/hovers only a few feet/);
  assert.equal(e.state.room,JAPAN_BIRD_AIR);assert.equal(e.state.turns,101);
  assert.match(await cmd('进入白门'),/fades away into the texture/);
  const s=e.state;
  assert.equal(s.room,'moor');assert.equal(s.chapter,'wabe');assert.equal(s.turns,102);
  assert.ok(s.hasFlag('moor_door_spent'));assert.equal(s.itemAt('paper_bird'),'destroyed');
  assert.equal(s.itemAt('lemming'),'cage');assert.ok(s.carrying('cage'));assert.ok(s.carrying('spade'));assert.equal(s.score,26);
});

test('空中免费试探、原版一拍警告、第二拍死亡与读档主动离开',async()=>{
  const {e,cmd}=await grow();await cmd('ride bird');
  for(const input of ['n','out','score','inventory'])await cmd(input);
  assert.equal(e.state.turns,101);
  assert.match(await cmd('examine door'),/urgency is overpowering/);
  const atWarning=e.serialize();
  assert.match(await cmd('wait'),/falling object shatters/);
  assert.ok(e.state.dead);assert.ok(e.state.hasFlag(BIRD_ENDING));assert.equal(e.state.turns,102);
  await e.deserialize(atWarning);
  assert.equal(e.state.dead,false);await cmd('in');assert.equal(e.state.room,'moor');
});

test('纸先于伞交付时女孩持有同一纸鸟，换伞在露天立即长大，四拍未骑即飞离',async()=>{
  const {e,cmd}=await meet();
  assert.match(await cmd('give paper to girl'),/holds it up/);
  assert.equal(e.state.score,22);assert.equal(e.state.itemAt('paper_bird'),'japan_girl');
  assert.match(await cmd('给女孩雨伞'),/exchanges the paper bird/);
  assert.equal(e.state.itemAt('paper_bird'),'japan_giant_bird');assert.equal(e.state.score,25);
  for(const phase of ['featureless','beckons','getting ready to fly','nowhere to be seen'])assert.match(await cmd('wait'),new RegExp(phase));
  await cmd('ride bird');assert.equal(e.state.room,'playground');assert.equal(e.state.itemAt('paper_bird'),'destroyed');
});

test('在避难所迎来第七拍，回到沙堆才遇见女孩，伞只落地一次且可捡回',async()=>{
  const {e,cmd}=await atDoor();await cmd('e');await cmd('wait');await cmd('wait');
  assert.equal(e.state.hasFlag('girl_found_playground'),false);
  await e.deserialize(e.serialize());
  assert.match(await cmd('w'),/lays the thing at your feet/);assert.equal(e.state.itemAt('umbrella'),'playground');
  assert.match(await cmd('give umbrella to girl'),/not holding an umbrella/);await cmd('take umbrella');
  assert.match(await cmd('give umbrella to girl'),/accepts the umbrella/);
});

test('把伞留在避难所时女孩会害怕，及时随她进屋捡伞仍能挽回',async()=>{
  const {e,cmd}=await atDoor();
  await cmd('take umbrella');await cmd('e');await cmd('drop umbrella');await cmd('w');
  assert.doesNotMatch(await cmd('wait'),/umbrella (at your feet|in your hand)/);
  assert.match(await cmd('wait'),/begins to whimper/);
  const atWarning=e.serialize();assert.match(await cmd('wait'),/searing flash/);
  assert.ok(e.state.hasFlag(BIRD_ENDING));assert.ok(e.state.hasFlag('japan_girl_alerted_teachers'));
  await e.deserialize(atWarning);
  assert.match(await cmd('e'),/appears in the doorway/);await cmd('take umbrella');
  assert.match(await cmd('give umbrella to girl'),/joins you in the shelter/);
  assert.equal(e.state.dead,false);
});
