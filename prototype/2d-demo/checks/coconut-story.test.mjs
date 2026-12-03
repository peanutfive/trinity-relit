import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {coconutView} from '../coconut-story.js';

async function session(room='wabe_mesa',save){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),inventory(){},userInput(){},location(){}}});
  if(save)await game.deserialize(save);
  else{
    const chapter=room==='west_beach'?'pacific':'wabe';
    await game.activateChapter(chapter);game.state.chapter=chapter;
    game.state.setFlag('mesa_scaffold_crossed');game.state.setFlag('chasm_oak_bridge');
    game.state.setFlag('pacific_coconut_retrieved');
    game.state.placeItem('coconut',room);game.state.take('spade');
    game.moveTo(room,true);
  }
  async function step(cmd,cost,pattern){
    lines.length=0;const before=game.state.turns;
    await game.processInput(cmd);
    assert.equal(game.state.turns-before,cost,cmd);
    if(pattern)assert.match(lines.join(' '),pattern,cmd);
  }
  return {game,step};
}
test('完整椰子要放稳，首击一分，刚开壳及半干均可续玩',async()=>{
  let {game,step}=await session();
  game.state.take('coconut');
  await step('用铲子敲开椰子',1,/Unwise/);
  await step('drop coconut',1);
  await step('open coconut',1,/karate/);
  await step('open coconut with spade',1,/mortal blow with the spade/);
  assert.equal(game.state.score,1);
  ({game,step}=await session(null,game.serialize()));
  assert.equal(coconutView(game.state.serialize()).remaining,2);
  await step('inventory',0);await step('score',0);await step('time',0);
  await step('喝椰奶',1,/rich and slightly sweet[\s\S]*Liquid dribbles/);
  ({game,step}=await session(null,game.serialize()));
  await step('drink coconut milk',1,/rich and slightly sweet[\s\S]*last drops/);
  await step('drink milk',0,/any milk here/);
  await step('examine coconut',1,/deep crack/);
  await step('open coconut with spade',1,/useless fragments\./);
  assert.equal(game.state.itemAt('coconut'),'destroyed');
  assert.equal(game.state.score,1);
});
test('沙滩等待被滴落打断，离开椰子后仍排干；未拾取即开壳只得一分',async()=>{
  const {game,step}=await session('west_beach');
  await step('open coconut with spade',1);
  await step('wait',1,/Liquid dribbles/);
  await step('se',1);
  assert.equal(coconutView(game.state).remaining,0);
  await step('nw',1);await step('take coconut',1,/Taken/);
  assert.equal(game.state.score,1);
});
test('斧与金属块可开壳；地上的工具不在手中，湿壳拿起再击仍会溅奶',async()=>{
  for(const tool of ['axe','lump']){
    const {game,step}=await session();
    game.state.placeItem(tool,'wabe_mesa');
    await step('open coconut with '+tool,0,/not holding/);
    game.state.take(tool);
    await step('open coconut with '+tool,1,/mortal blow/);
    await step('take coconut',1);
    await step('open coconut with '+tool,1,/splattering/);
    assert.equal(coconutView(game.state).shattered,true);
    await step('drink milk',0);
  }
});

test('旧室内存档的椰子与从海豚处取得的椰子来源可区分',async()=>{
  const {game}=await session();assert.equal(coconutView(game.state.serialize()).retrieved,true);
  game.state.clearFlag('pacific_coconut_retrieved');assert.equal(coconutView(game.state).retrieved,false);
});
