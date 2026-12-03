import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {Parser} from '../../js/parser.js';
import {createPrologueSession} from '../engine-adapter.js';
import {initializePacificWatch,pacificWatchView,freePacificWatchAction,handlePacificWatchAction} from '../pacific-watch.js';

const parser=new Parser();
function enter(turns=172){
  const s=new GameState();
  s.chapter='pacific';s.room='scaffold';s.turns=turns;
  s.setFlag('mesa_scaffold_crossed');s.wear('watch');
  initializePacificWatch(s);
  return s;
}

test('岛上抵达时间与进入前游玩的长短独立，查看显示动作开始时的读数，等待四步为一分钟',()=>{
  for(const entry of [14,172,175,402]){
    const s=enter(entry);
    const time=()=>freePacificWatchAction(s,parser.parse('time'));
    assert.match(time(),/4:52:15 am/);
    assert.equal(pacificWatchView(s).estimated,false);
    assert.equal(pacificWatchView(s.serialize()).seconds,17535);
    assert.equal(freePacificWatchAction(s,parser.parse('examine watch')),null);
    s.turns++;
    const lines=[];
    assert.ok(handlePacificWatchAction(s,{print:t=>lines.push(t)},parser.parse('查看手表')));
    assert.match(lines[0],/4:52:15 am/);
    assert.match(time(),/4:52:30 am/);
    s.turns+=4;
    assert.match(time(),/4:53:30 am/);
    s.room='bottom_scaffold';s.turns++;
    assert.match(time(),/4:53:45 am/);
    const resumed=GameState.deserialize(s.serialize());
    initializePacificWatch(resumed,{restored:true});
    assert.deepEqual(pacificWatchView(resumed),pacificWatchView(s));
  }
});

test('取下后仍可从手中或地上看表；口袋、异地与返回异境各用相应反馈',()=>{
  const s=enter(),time=parser.parse('查看时间'),exam=parser.parse('examine wristwatch');
  s.take('watch');assert.equal(pacificWatchView(s).kind,'time');
  s.drop('watch');assert.equal(pacificWatchView(s).kind,'time');
  s.room='bottom_scaffold';
  assert.match(freePacificWatchAction(s,time),/clocks visible/);
  assert.match(freePacificWatchAction(s,exam),/can't see any wristwatch here/);
  assert.match(freePacificWatchAction(s,parser.parse('看表')),/can't see any watch here/);
  s.toPocket('watch');assert.match(freePacificWatchAction(s,time),/take it out of your pocket/);
  assert.equal(freePacificWatchAction(s,exam),null);
  s.turns++;
  let line;
  assert.ok(handlePacificWatchAction(s,{print:t=>{line=t;}},exam));
  assert.match(line,/take it out of your pocket/);
  s.chapter='wabe';s.room='wabe_mesa';s.drop('watch');
  assert.match(freePacificWatchAction(s,time),/digits are flashing randomly/);
  assert.equal(pacificWatchView(s.serialize()).kind,'flashing');
  s.room='chasms_brink';
  assert.match(freePacificWatchAction(s,time),/clocks visible/);
});

test('较早岛内存档仅在恢复时建立一次时间起点，历史路线和其他章节保持各自的时制',()=>{
  const modern=enter();delete modern.counters.pacific_watch_arrival_turn;
  modern.turns=314;
  const restored=GameState.deserialize(modern.serialize());
  initializePacificWatch(restored,{restored:true});
  assert.ok(pacificWatchView(restored).estimated);
  assert.equal(pacificWatchView(restored).display,'4:52:15 am');
  restored.turns+=4;
  initializePacificWatch(restored,{restored:true});
  assert.equal(pacificWatchView(restored).display,'4:53:15 am');
  restored.clearFlag('mesa_scaffold_crossed');restored.setFlag('wabe_to_pacific_used');
  assert.equal(pacificWatchView(restored),null);
  for(const chapter of ['prologue','underground','orbit']){
    restored.chapter=chapter;
    assert.equal(freePacificWatchAction(restored,parser.parse('time')),null);
  }
});

test('实际读入缺抵岛回合的旧档，摘戴、落地、异地及收入口袋都使用同一块腕表',async()=>{
  const lines=[];
  const state=enter(302);
  delete state.counters.pacific_watch_arrival_turn;
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),inventory(){},userInput(){},location(){}}});
  await game.deserialize({version:1,state:state.serialize()});
  const step=async(input,moves,reply)=>{
    lines.length=0;
    const before=game.state.turns;
    await game.processInput(input);
    assert.equal(game.state.turns,before+moves,input);
    assert.match(lines.join('\n'),reply,input);
  };
  assert.ok(pacificWatchView(game.state).estimated);
  await step('time',0,/4:52:15 am/);
  await step('remove watch',1,/take off the wristwatch/);
  await step('examine watch',1,/4:52:30 am/);
  await step('drop watch',1,/drop the wristwatch/);
  assert.equal(game.state.itemAt('watch'),'scaffold');
  await step('time',0,/4:53:00 am/);
  await step('d',1,/descend the stairway/);
  await step('time',0,/clocks visible/);
  await step('examine watch',0,/can't see any watch here/);
  await step('take watch',0,/can't see any watch here/);
  assert.equal(game.state.itemAt('watch'),'scaffold');
  await step('n',1,/ascend the stairway/);
  await step('take watch',1,/take the wristwatch/);
  await step('put watch in pocket',1,/in your pocket/);
  await step('time',0,/take it out of your pocket/);
  await step('read watch',1,/take it out of your pocket/);
  await game.deserialize(game.serialize());
  assert.equal(game.state.itemAt('watch'),'pocket');
  await step('wear watch',1,/put on the wristwatch/);
  await step('time',0,/4:54:30 am/);
  assert.equal(game.state.itemAt('watch'),'worn');
});
