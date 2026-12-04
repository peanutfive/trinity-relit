import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {parseSkinkCauldron} from '../cottage-skink-cauldron.js';
import {skinkCaptureView} from '../skink-capture.js';

async function returning(){
  const game=createPrologueSession(),lines=[];
  game.ui.text=t=>lines.push(t);
  await game.transitionChapter({to:'wabe',roomCandidates:['cottage']});
  const s=game.state;
  s.setFlag('cottage_front_open');
  s.setFlag('underground_skink_flushed');s.setFlag('underground_skink_taken');s.toPocket('skink');
  s.setFlag('cottage_milk_offered');s.setFlag('cottage_honey_offered');
  s.score=54;s.turns=254;
  const command=async input=>{lines.length=0;await game.processInput(input);return lines.join('\n');};
  return {game,s,command};
}

test('口袋里直接投锅耗一拍；拿出来后投锅消失，无配方分，读档与重复命令均保留结果',async()=>{
  const {game,command}=await returning();
  assert.match(await command('put skink in cauldron'),/take it out of your pocket first/);
  assert.ok(game.state.inPocket('skink'));assert.equal(game.state.turns,255);
  assert.match(await command('take skink'),/squirms violently/);
  assert.match(await command('把石龙子放进铁锅里'),/greasy puff of steam/);
  assert.equal(game.state.turns,257);assert.equal(game.state.score,54);assert.equal(game.state.itemAt('skink'),'destroyed');
  await game.deserialize(game.serialize());
  for(const id of ['cottage_skink_offered','cottage_milk_offered','cottage_honey_offered'])assert.ok(game.state.hasFlag(id),id);
  assert.equal(skinkCaptureView(game.state).stage,'lost');
  assert.match(await command('look in cauldron'),/filled to the brim/);
  assert.match(await command('examine liquid'),/Little can be seen/);
  assert.match(await command('examine skink'),/see any skink/);
  assert.match(await command('put skink in cauldron'),/not holding that/);
  assert.equal(game.state.turns,259);assert.equal(game.state.score,54);
});

test('屋外看不到锅，免费且保留握持；放在锅上耗时，在同一回合脱手',async()=>{
  const {s,command}=await returning();
  await command('w');assert.equal(s.room,'bluff');
  assert.match(await command('put skink in cauldron'),/see any cauldron/);assert.equal(s.turns,255);
  await command('take skink');
  assert.match(await command('put skink in pot'),/see any pot/);assert.equal(s.turns,256);assert.ok(s.carrying('skink'));
  await command('put skink in pocket');await command('e');await command('take skink');
  assert.match(await command('把石龙子放在铁锅上'),/no good surface.*out of sight/s);
  assert.equal(s.turns,260);assert.equal(s.itemAt('skink'),'destroyed');assert.equal(s.score,54);
  assert.equal(s.hasFlag('cottage_skink_offered'),false);
});

test('异物保留现有解析，投掷活物可命中铁锅，放飞喜鹊也不改变投锅结果',async()=>{
  const {s,command}=await returning();
  assert.equal(parseSkinkCauldron(s,'put garlic in cauldron'),null);
  assert.equal(parseSkinkCauldron(s,'put skink in cage'),null);
  await command('open cage');await command('take skink');
  assert.match(await command('throw the lizard at the iron pot'),/disappears into the cauldron/);
  assert.equal(s.itemAt('skink'),'destroyed');assert.equal(s.turns,257);assert.equal(s.score,54);
});
