import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {ranchRoadTurns} from '../ranch-road-time.js';

test('塔脚、浅坑和牧场外围四段长路双向计时，室内、相邻院落和原地不加时',()=>{
  for(const [a,b] of [
    ['base_of_tower','shallow_crater'],['shallow_crater','nw_ranch'],
    ['nw_ranch','ne_ranch'],['nw_ranch','sw_ranch'],
  ]){
    assert.equal(ranchRoadTurns(a,b),20);assert.equal(ranchRoadTurns(b,a),20);
  }
  for(const [a,b] of [
    ['nw_ranch','nw_ranch'],['ne_ranch','front_yard'],['back_yard','nw_ranch'],
    ['tower_landing','base_of_tower'],['shallow_crater','tower_landing'],
  ])assert.equal(ranchRoadTurns(a,b),1);
});

test('携笼持铲徒步、存读和跨章返回只结算一次，短路、碰关门与问信息不套用长路耗时',async()=>{
  let autosave;
  const session=createPrologueSession({onAutosave:save=>{autosave=save;}});
  await session.transitionChapter({to:'desert',roomCandidates:['base_of_tower']});
  const original=session.state;
  original.take('spade');original.take('cage');original.moveItem('dead_lemming','cage');
  async function walk(command,destination,elapsed){
    const before=session.state.turns;
    await session.processInput(command);
    assert.equal(session.state.turns-before,elapsed,command);
    assert.equal(session.state.room,destination,command);
    assert.ok(session.state.has('spade'));assert.ok(session.state.has('cage'));
    assert.equal(session.state.itemAt('dead_lemming'),'cage');
  }
  await walk('se','shallow_crater',20);await walk('nw','base_of_tower',20);
  await walk('u','tower_landing',1);await walk('d','base_of_tower',1);
  await walk('se','shallow_crater',20);await walk('se','nw_ranch',20);
  assert.equal(session.state.chapter,'ranch');
  assert.equal(autosave.state.turns,session.state.turns);
  assert.equal(autosave.state.room,'nw_ranch');
  await walk('e','ne_ranch',20);await walk('s','front_yard',1);await walk('n','ne_ranch',1);
  await walk('w','nw_ranch',20);await walk('s','sw_ranch',20);await walk('n','nw_ranch',20);
  const save=session.serialize();await session.deserialize(save);
  assert.equal(session.state.turns,save.state.turns);assert.equal(session.state.room,'nw_ranch');
  await walk('in','nw_ranch',0);
  await walk('inventory','nw_ranch',0);
  await walk('nw','shallow_crater',20);assert.equal(session.state.chapter,'desert');
});
