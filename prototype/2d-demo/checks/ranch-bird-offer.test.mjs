import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {roadrunnerView} from '../roadrunner-story.js';

async function porch({bird=true}={}){
  const e=createPrologueSession(),messages=[];e.ui.text=t=>messages.push(t);
  await e.transitionChapter({to:'ranch',roomCandidates:['front_yard']});
  const s=e.state;
  s.take('cage');s.moveItem('dead_lemming','cage');s.destroy('lemming');
  s.setFlag('cottage_magpie_escaped');s.clearFlag('cottage_cage_open');
  s.take('binoculars');s.toPocket('credit_card');s.toPocket('ruby');
  if(bird){s.setFlag('roadrunner_entered_white_door');s.setFlag('roadrunner_at_your_side');}
  const play=async(cmd,turns=1)=>{
    const before=e.state.turns;messages.length=0;await e.processInput(cmd);
    assert.equal(e.state.turns-before,turns,cmd);return messages.join('\n');
  };
  await play('w');await play('open right door');
  assert.equal(roadrunnerView(e.state).visible,bird);
  return {e,play};
}

test('平台递出须先拿出笼内的旅鼠，走鹃叼着走过前院，读档仍能取回',async()=>{
  const {e,play}=await porch();let s=e.state;const initial=s.score;
  assert.match(await play('give dead lemming to roadrunner'),/take the dead lemming out of the birdcage first/);
  assert.equal(s.itemAt('dead_lemming'),'cage');
  await play('open cage');await play('take lemming');
  assert.match(await play('把溺死的旅鼠递给走鹃'),/snatches the dead lemming/);
  assert.equal(s.itemAt('dead_lemming'),'roadrunner_beak');
  assert.match(await play('give dead lemming to roadrunner',0),/not holding a dead lemming/);
  await e.deserialize(e.serialize());s=e.state;
  await play('e');await play('se');assert.equal(s.room,'south_reservoir');
  assert.match(await play('take dead lemming'),/take the dead lemming from the roadrunner/);
  assert.ok(s.has('dead_lemming'));assert.ok(s.has('cage'));assert.equal(s.score,initial);
});

test('红宝石与旅鼠在喙中真实交换，掉在平台的旧物可以再次拾回',async()=>{
  const {e,play}=await porch();const s=e.state;await play('open cage');await play('take lemming');
  assert.match(await play('give ruby to roadrunner'),/out of your pocket first/);
  assert.equal(s.itemAt('ruby'),'roadrunner_beak');
  assert.match(await play('give lemming to roadrunner'),/drops the ruby and snatches the dead lemming/);
  assert.equal(s.itemAt('ruby'),'front_deck');await play('take ruby');
  assert.match(await play('give ruby to roadrunner'),/drops the dead lemming and snatches the ruby/);
  assert.equal(s.itemAt('dead_lemming'),'front_deck');await play('take lemming');
  assert.match(await play('take ruby from roadrunner'),/take the ruby from the roadrunner/);
  assert.ok(s.has('dead_lemming'));assert.ok(s.has('ruby'));
});

test('走鹃或蛇不在场时不会消耗回合；第一次警告后马上向东可退回平台，蛇未被带走',async()=>{
  const absent=await porch({bird:false});
  assert.match(await absent.play('give dead lemming to roadrunner',0),/see any roadrunner/);
  assert.match(await absent.play('give dead lemming to snake',0),/see any snake/);
  const {e,play}=await porch();await play('open cage');await play('take lemming');await play('give lemming to roadrunner');
  assert.match(await play('nw'),/about to strike/);
  assert.match(await play('take dead lemming',0),/see any dead lemming/);
  assert.match(await play('e'),/hasty retreat/);assert.equal(e.state.room,'front_deck');
  assert.match(await play('take dead lemming'),/from the roadrunner/);
  assert.match(await play('nw'),/about to strike/);assert.match(await play('e'),/hasty retreat/);
  assert.equal(e.state.hasFlag('ranch_snake_bitten'),false);
});

test('向蛇递笼内旅鼠和手持旅鼠都耗去逃走的一拍，蛇的拒绝不会夺走旅鼠',async()=>{
  for(const held of [false,true]){
    const {e,play}=await porch();
    if(held){await play('open cage');await play('take lemming');}
    await play('nw');
    const result=await play('give dead lemming to snake');
    assert.match(result,held?/brief, angry rattle/:/out of the birdcage first/);
    assert.match(result,/strikes your ankle/);
    assert.equal(e.state.itemAt('dead_lemming'),held?'inventory':'cage');
  }
});

test('活鼠在闭笼内，省略形容词的递赠指向活鼠；明确说死旅鼠不凭空产生物品',async()=>{
  const {e,play}=await porch();const s=e.state;
  delete s.itemLoc.dead_lemming;s.moveItem('lemming','cage');s.setFlag('cage_has_lemming');
  assert.match(await play('give lemming to roadrunner'),/take the lemming out of the birdcage first/);
  assert.match(await play('give dead lemming to roadrunner',0),/not holding that/);
  assert.match(await play('观察旅鼠'),/hamster/);
  assert.match(await play('look in cage'),/a lemming in the birdcage/);
  assert.equal(s.itemAt('lemming'),'cage');assert.equal(s.itemAt('dead_lemming'),undefined);
});

test('喙中旅鼠在走鹃可见时可以观察，退走时对省略和完整的称呼分别免费反馈',async()=>{
  const {e,play}=await porch();await play('open cage');await play('take lemming');await play('give lemming to roadrunner');
  for(const cmd of ['examine dead lemming','look at drowned lemming','观察旅鼠'])
    assert.match(await play(cmd),/dead\. Drowned, as a matter of fact/);
  await play('nw');
  assert.match(await play('examine lemming',0),/see any lemming here/);
  assert.match(await play('examine dead lemming',0),/see any dead lemming here/);
  assert.match(await play('examine drowned lemming',0),/see any drowned lemming here/);
  await play('e');assert.match(await play('x lemming'),/Drowned/);
  assert.equal(e.state.itemAt('dead_lemming'),'roadrunner_beak');
});
