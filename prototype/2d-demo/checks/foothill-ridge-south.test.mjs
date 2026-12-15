import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';

async function walkedToRidge(t) {
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  game.state.take('spade');game.state.wear('watch');setShadowSymbol(game.state,7);
  for(const cmd of ['enter door','w','d','d','n','ne'])await game.processInput(cmd);
  assert.equal(game.state.room,'tower_eastern_foothills');
  const choice=t.mock.method(Math,'random',()=>0);
  try{await game.processInput('s');}finally{choice.mock.restore();}
  assert.equal(game.state.room,'ranch_foothills');
  return game;
}

test('经东面山麓来，北麓的南路和西南路均能脱离，存读不改变候选且只在抵达后切章',async t=>{
  const game=await walkedToRidge(t),save=game.serialize();
  for(const [cmd,draw,target] of [
    ['s',0,'southern_foothills'],['s',.99,'north_reservoir'],
    ['sw',0,'north_reservoir'],['sw',.99,'ne_ranch'],
  ]){
    const restored=createPrologueSession();await restored.deserialize(save);
    const now=desertClockView(restored.state).seconds,rng=t.mock.method(Math,'random',()=>draw);
    const exits=restored.currentRoom().exits(restored.state);
    assert.deepEqual(exits.s.possibleTargets,['southern_foothills','north_reservoir']);
    assert.deepEqual(exits.sw.possibleTargets,['north_reservoir','ne_ranch']);
    assert.equal(rng.mock.callCount(),0);assert.deepEqual(restored.serialize().state,save.state);
    try{await restored.processInput(cmd);}finally{rng.mock.restore();}
    assert.equal(restored.state.room,target);assert.equal(restored.state.turns-save.state.turns,30);
    assert.equal(desertClockView(restored.state).seconds-now,450);assert.equal(restored.state.dead,false);
    assert.equal(roadrunnerView(restored.state).birdRoom,target);
    assert.ok(restored.state.has('spade') && restored.state.wearing('watch'));
    if(target==='southern_foothills'){
      assert.equal(restored.state.chapter,'desert');assert.equal(restored.state.cnt('southern_foothills_origin'),4);
      const routes=restored.currentRoom().exits(restored.state);
      assert.equal(routes.s.to,'southern_dirt_road');assert.equal(routes.sw.to,'southern_dirt_road');
      const before=restored.state.turns;await restored.processInput('ne');assert.equal(restored.state.turns,before);
    }else{
      assert.equal(restored.state.chapter,'ranch');assert.equal(restored.state.counters.southern_foothills_origin,undefined);
      await restored.processInput(target==='ne_ranch'?'s':'sw');
      assert.equal(restored.state.room,'front_yard');assert.equal(restored.state.dead,false);
    }
  }
});

test('北麓南行中途到时不激活牧场，也不会留下尚未抵达的南部山麓来向',async t=>{
  const game=await walkedToRidge(t);
  while(desertClockView(game.state).seconds<5*3600+23*60)await game.processInput('look');
  const saved=game.serialize();
  for(const draw of [0,.99]){
    await game.deserialize(saved);
    const rng=t.mock.method(Math,'random',()=>draw),activate=t.mock.method(game,'activateChapter');
    try{await game.processInput('s');assert.equal(activate.mock.callCount(),0);}
    finally{rng.mock.restore();activate.mock.restore();}
    assert.ok(game.state.dead);assert.equal(game.state.room,'ranch_foothills');assert.equal(game.state.chapter,'desert');
    assert.equal(game.state.counters.southern_foothills_origin,undefined);
  }
});
