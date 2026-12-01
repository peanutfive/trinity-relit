import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {tundraDoorView, TUNDRA_ROOMS} from '../tundra-story.js';

const fresh=()=>{
  const printed=[];
  const ui={text:x=>printed.push(x),location(){},system:x=>printed.push(x),inventory(){},userInput(){}};
  return {engine:createPrologueSession({ui}),printed};
};
async function garden(phase=5,moving=false) {
  const g=fresh();
  await g.engine.transitionChapter({to:'wabe',roomCandidates:['herb_garden']});
  const s=g.engine.state;
  s.setCnt('vertex_shadow_tick',8*13+phase);
  if(moving)s.setFlag('vertex_lever_up');else s.clearFlag('vertex_lever_up');
  return g;
}
async function step({engine,printed},command,room,cost,match) {
  const start=engine.state.turns, first=printed.length;
  await engine.processInput(command);
  assert.equal(engine.state.room,room,command);
  assert.equal(engine.state.turns-start,cost,command);
  if(match)assert.match(printed.slice(first).join('\n'),match,command);
}

test('冻原入口认实际影尖，两个开放拍、入室与门口的原文各有回合',async()=>{
  const g=await garden(3,true),s=g.engine.state;
  s.sundialSymbol=5;
  await step(g,'examine white door','herb_garden',1,/closed white door/);
  await step(g,'enter white door','herb_garden',1,/Which way do you want to go in/);
  assert.ok(tundraDoorView(s).open);
  await step(g,'enter white door','platform',1,/opens wider/);
  await step(g,'n','platform',0,/tumble over the edge/);
  await step(g,'out','platform',0,/already outside/);
  await step(g,'s','herb_garden',0,/fades away into the texture/);
  assert.ok(tundraDoorView(s).gone);
  await step(g,'enter white door','herb_garden',0,/door you saw here before is gone/);
  await step(g,'examine toadstool','herb_garden',1,/twelve feet/);
});
test('园里的等待在门开启或合拢时打断，查分与看背包保持影尖位置',async()=>{
  const g=await garden(3,true),s=g.engine.state;
  await step(g,'score','herb_garden',0);
  await step(g,'i','herb_garden',0);
  await step(g,'wait','herb_garden',2,/white door in the toadstool swings open/);
  assert.equal(tundraDoorView(s).open,true);
  await step(g,'examine shadow','herb_garden',1,/across the open door/);
  await step(g,'wait','herb_garden',1,/door in the stem swings shut/);
  assert.equal(tundraDoorView(s).open,false);
});

test('在台上目击关门与下梯途中关门保留各自的房描与拒绝',async()=>{
  for(const away of [false,true]){
    const g=await garden(5,true);
    await step(g,'enter white door','platform',1);
    if(away) {
      await step(g,'d','under_platform',1,/descend the ladder/);
      await step(g,'u','platform',1,/ascend the ladder/);
    } else await step(g,'wait','platform',1,/door swings shut/);
    const packet=g.engine.serialize(),loaded=fresh();
    await loaded.engine.deserialize(packet);
    assert.equal(tundraDoorView(loaded.engine.state).insideClosed,away);
    await step(loaded,'look','platform',1,away?/closed white door/:/A ladder leads downward/);
    await step(loaded,'s','platform',0,away?/door is closed/:/door you saw here before is gone/);
    await step(loaded,'examine white door','platform',0,/door you saw here before is gone/);
  }
  const g=await garden(6,true);
  await step(g,'enter white door','platform',1,/door swings shut/);
  await step(g,'in','platform',0,/door you saw here before is gone/);
});
test('锁住的第五影尖可正常回程，方向和明确跨门的原版计步不同',async()=>{
  for(const [cmd,cost] of [['in',0],['s',0],['enter white door',1],['go through the white door',1],['穿过白门',1]]) {
    const g=await garden();
    await step(g,'enter white door','platform',1);
    await step(g,'climb ladder','platform',1,/already at the top/);
    await step(g,'下梯子','under_platform',1);
    await step(g,'climb down ladder','under_platform',1,/already at the bottom/);
    await step(g,'ne','tundra_4',1);
    await step(g,'ne','cliff_edge',1);
    await step(g,'sw','tundra_4',1);
    await step(g,'sw','under_platform',1);
    await step(g,'climb ladder','platform',1);
    await step(g,cmd,'herb_garden',cost,/leap across the jamb/);
    assert.equal(tundraDoorView(g.engine.state.serialize()).gone,true);
  }
});
test('旧版落到南面冻土的真实存档保留原出入口和物位',async()=>{
  const g=await garden(),s=g.engine.state;
  await g.engine.transitionChapter({to:'tundra',roomCandidates:['tundra_1']});
  s.setFlag('wabe_to_tundra_used');s.sundialSymbol=5;
  s.placeItem('lemming','cage');s.clearFlag('tundra_lemming_placed');
  const packet=g.engine.serialize(),loaded=fresh();
  await loaded.engine.deserialize(packet);
  const restored=loaded.engine.state;
  assert.equal(tundraDoorView(restored).legacyGround,true);
  assert.equal(TUNDRA_ROOMS.platform.exits(restored).n,'cliff_edge');
  assert.equal(TUNDRA_ROOMS.cliff_edge.exits(restored).s,'platform');
  await step(loaded,'out','herb_garden',1);
  await step(loaded,'enter white door','tundra_1',1);
  assert.equal(restored.itemAt('lemming'),'cage');
  assert.equal(tundraDoorView(restored).gone,false);
});
