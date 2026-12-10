import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';

async function arrive() {
  const game = createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for (const cmd of ['enter door','w','d','d','run se','run se']) await game.processInput(cmd);
  assert.equal(game.state.room,'nw_ranch');
  return game;
}
async function act(game,cmd,room,cost,text) {
  const time=desertClockView(game.state).seconds, start=game.state.turns, lines=[];
  game.ui.text=line=>lines.push(line);
  await game.processInput(cmd);
  assert.equal(game.state.turns-start,cost,cmd);
  assert.equal(desertClockView(game.state).seconds-time,cost*15,cmd);
  assert.equal(game.state.room,room,cmd);
  assert.equal(game.state.dead,false);
  if(text)assert.ok(lines.join(' ').includes(text),cmd);
}
const hills='ranch_foothills';
test('牧场西北角北行抵达独立山麓，读档后南或西南仍可原路返回',async()=>{
  const game=await arrive();await act(game,'n',hills,20,'Rugged foothills slope eastward');
  assert.equal(game.state.chapter,'desert');assert.equal(roadrunnerView(game.state).birdRoom,hills);
  const saved=game.serialize();
  for(const back of ['s','sw']){
    const restored=createPrologueSession();await restored.deserialize(saved);
    await act(restored,back,'nw_ranch',30);
    assert.equal(restored.state.chapter,'ranch');assert.ok(restored.state.has('spade') && restored.state.wearing('watch'));
    assert.equal(roadrunnerView(restored.state).birdRoom,'nw_ranch');
  }
});
test('东向三坡不可走，北麓东南放眼望见荒漠；观察高塔、远山和主动试爬各占一拍',async()=>{
  const game=await arrive();await act(game,'n',hills,20);
  for(const dir of ['ne','e','se'])await act(game,dir,hills,0,'much too steep');
  for(const [command,text] of [
    ['look northeast','see foothills'],['look east','see foothills'],['look southeast','see the desert'],
    ['examine mountains','eastern horizon'],['examine tower','gray finger'],['examine foothills','rugged and formidable'],
    ['climb foothills','much too steep'],['listen',"hear anything unusual"],
  ])await act(game,command,hills,1,text);
  await act(game,'examine ranch house',hills,0,"can't see any ranch house");
});
test('北行途中到时保留牧场、持物和山麓未到达状态',async()=>{
  const game=await arrive();
  while(desertClockView(game.state).seconds<5*3600+26*60)await game.processInput('look');
  await game.processInput('n');assert.ok(game.state.dead);assert.equal(game.state.room,'nw_ranch');
  assert.equal(game.state.chapter,'ranch');assert.equal(game.state.counters.ranch_foothills_origin,undefined);
});
