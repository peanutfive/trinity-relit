import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {ROOMS as original} from '../../js/data/pacific.js';

async function session(modern){
  const lines=[];
  const game=createPrologueSession({ui:{text:s=>lines.push(s),system:s=>lines.push(s),inventory(){},userInput(){},location(){}}});
  await game.activateChapter('pacific');
  game.state.chapter='pacific';
  if(modern)game.state.setFlag('mesa_scaffold_crossed');
  game.moveTo('scaffold',true);
  const step=async(command,moves,expected)=>{
    const {turns,score}=game.state;
    lines.length=0;
    await game.processInput(command);
    assert.equal(game.state.turns-turns,moves,command);
    assert.equal(game.state.score,score,command);
    if(expected)assert.match(lines.join('\n'),expected);
  };
  return {game,step};
}

test('由台地来，下层南门关闭，四周不可走，北和上都原路回到脚手架',async()=>{
  const {game,step}=await session(true);
  await step('d',1,/You descend the stairway/);
  assert.deepEqual(Object.keys(game.currentRoom().exits(game.state)),['n','u']);
  await step('look',1,/closed set of sliding doors/);
  for(const command of ['s','out'])await step(command,0,/The sliding doors are closed/);
  await step('in',0,/already inside/);
  for(const command of ['w','nw','e','ne','sw','se','d'])await step(command,0,/no exit that way/);
  await step('score',0);
  await step('inventory',0);
  await step('wait',4);
  await step('s',0,/sliding doors are closed/);
  for(const up of ['n','u','climb stairs']){
    await step(up,1,/You ascend the stairway/);
    assert.equal(game.state.room,'scaffold');
    await step('s',1,/You descend the stairway/);
  }
});

test('楼梯、南门在正式输入下各自回应，推拉门的观察与徒手尝试均一回合、零分',async()=>{
  const {game,step}=await session(true);
  await step('d',1);
  await step('examine stairs',1,/stairway leads up/);
  await step('观察楼梯',1,/stairway leads up/);
  await step('examine sliding doors',1,/tall and massive/);
  await step('open doors',1,/much too big/);
  await step('关上推拉门',1,/already closed/);
  await step('enter sliding doors',1,/impossible/);
  await step('s',0,/sliding doors are closed/);
  assert.equal(game.state.room,'bottom_scaffold');
});

test('原有太平洋存档保留自身房间与出口，现代档保存恢复后仍有相同楼梯与门',async()=>{
  const legacy=await session(false);
  await legacy.step('d',1);
  const s=legacy.game.state;
  assert.deepEqual(legacy.game.currentRoom().exits(s),original.bottom_scaffold.exits(s));
  assert.equal(legacy.game.currentRoom().desc(s),original.bottom_scaffold.desc(s));
  await legacy.step('s',1);
  assert.equal(s.room,'south_beach');
  const modern=await session(true);
  await modern.step('d',1);
  const stored=JSON.parse(JSON.stringify(modern.game.serialize()));
  const resumed=await session(false);
  await resumed.game.deserialize(stored);
  await resumed.step('out',0,/sliding doors are closed/);
  await resumed.step('n',1,/ascend the stairway/);
  assert.equal(resumed.game.state.room,'scaffold');
});
