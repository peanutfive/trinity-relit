import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {replayDesert} from '../tools/replay-desert.mjs';
import {DESERT_ENDING,desertClockView} from '../desert-clock.js';

test('浅坑明确步行与单次图形方向都不沿用上一次快跑',async()=>{
  const g=await atTower();
  await g.processInput('run se');
  const save=g.serialize();
  for(const cmd of ['walk se','WALK southeast','go se','步行向东南','往东南走','se']){
    const r=await restore(save);
    await r.processInput(cmd);
    assert.equal(r.state.room,'nw_ranch',cmd);
    assert.equal(r.state.turns-save.state.turns,20,cmd);
  }
  assert.notEqual(g.parser.parse('walk inventory')?.type,'direction');
  assert.notEqual(g.parser.parse('walk up')?.type,'direction');
});

test('原机连续指令只在省略动词时延续快跑，读档后重新起步',async()=>{
  const g=await atTower(),start=g.serialize();
  for(const [ops,cost] of [
    [['run se','se'],10],[['run se','southeast'],10],
    [['run se','go se'],20],[['run se','walk se'],20],
    [['run se','up','se'],10],[['run se','go up','se'],20],[['se','run up','se'],10],
    [['run se','se','e','s','se','ne'],10],
    ...['time','inventory','look','examine roadrunner'].map(c=>[['run se',c,'se'],20]),
  ]){
    const r=await restore(start);
    const steps=await replayDesert(r,ops);
    assert.equal(steps.at(-1).moves,cost,ops.join(','));
    assert.equal(steps.at(-1).room,ops.length===6?'under_windmill':'nw_ranch');
  }
  await replayDesert(g,['run se']);
  const r=await restore(g.serialize());
  assert.equal((await replayDesert(r,['se']))[0].moves,20);
});

test('风车取镜后经棚后北返，来不及走完的路不能记作抵达',async()=>{
  const g=await retrieveGlasses();
  const start=g.state.turns,score=g.state.score;
  const steps=await replayDesert(g,['run sw','run s','nw','run s',
    'look at shelter through binoculars','ask roadrunner for key','take steel key','run n','run n']);
  assert.deepEqual(steps.map(s=>s.moves),[10,20,1,10,1,0,1,10,10]);
  assert.equal(g.state.score,score+7);
  assert.equal(g.state.turns,start+63);
  assert.equal(g.state.room,'tower_south_highway');
  // The fixture starts five moves earlier than the verified tower save.
  const early=await restore(g.serialize());
  await early.processInput('run n');
  assert.equal(early.state.room,'south_of_tower');
  assert.equal(desertClockView(early.state).display,'5:29:45 am');
  assert.equal(early.state.dead,false);
  for(let i=0;i<5;i++)await g.processInput('look');
  assert.equal(desertClockView(g.state).display,'5:28:30 am');
  for(const game of [g,await restore(g.serialize())]){
    await game.processInput('run n');
    assert.equal(game.state.turns,start+73);
    assert.equal(desertClockView(game.state).display,'5:29:45 am');
    assert.ok(game.state.dead&&game.state.hasFlag(DESERT_ENDING));
    assert.equal(game.state.room,'tower_south_highway');
    for(const id of ['binoculars','key_padlock'])assert.equal(game.state.itemAt(id),'inventory');
  }
});
