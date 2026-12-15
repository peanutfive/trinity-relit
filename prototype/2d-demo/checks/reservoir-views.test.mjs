import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {positionWaterTarget} from '../ranch-actions.js';
import {desertClockView} from '../desert-clock.js';

const pool='reservoir',edge='edge_reservoir',bank='south_reservoir',bottom='underwater';
const lens={heldItem:'binoculars'};
async function fall(lit=true){
  const game=await atTower();
  if(lit)game.state.take('splinter');
  for(const cmd of ['run se','run se','run e','run e','run se','u','take binoculars'])await game.processInput(cmd);
  assert.equal(game.state.room,pool);
  return game;
}
async function act(g,cmd,room=g.state.room,cost=1){
  const t=g.state.turns,clock=desertClockView(g.state).seconds;
  const lines=[];g.ui.text=text=>lines.push(text);
  await g.processInput(cmd);
  assert.equal(g.state.room,room,cmd);
  assert.equal(g.state.turns-t,cost,cmd);
  assert.equal(desertClockView(g.state).seconds-clock,15*cost,cmd);
  return lines.join(' ');
}
function click(g,x,y,options={},player={x:330,y:151}){
  const scene=getHotspots(g.state,options).map(o=>positionWaterTarget(o,player));
  return pointerTarget(scene,{x,y})?.actions[0].command;
}

test('水面只在反光处观察，身体、中央开阔水域和岸线保留原来的用法',async()=>{
  const g=await fall();
  assert.equal(click(g,26,85),'examine water');
  assert.equal(click(g,26,85,{}, {x:26,y:90}),'d');
  assert.equal(click(g,190,151),undefined);
  assert.equal(click(g,192,222),'s');
  assert.match(await act(g,'examine reservoir'),/treading water/);
  assert.match(await act(g,'look in reservoir'),/reservoir you're in/);
  for(const cmd of ['examine water','look in water','look down','查看池水','低头看','look through water']){
    const text=await act(g,cmd);
    assert.match(text,/Little can be seen beneath/);
    assert.doesNotMatch(text,/binoculars|splinter|spade/);
  }
  assert.equal(g.state.cnt('reservoir_breath'),0);
  await act(g,'out',edge);
  assert.match(await act(g,'examine reservoir'),/sixty feet long/);
  assert.match(await act(g,'look in reservoir'),/reservoir is filled/);
  assert.match(await act(g,'examine stairs'),/leads down to the ground/);
  assert.equal(click(g,232,129),'n');
  assert.equal(click(g,232,216),'d');
  await act(g,'n',pool);await act(g,'d',bottom);
  assert.equal(g.state.cnt('reservoir_breath'),3);
});

test('池沿、池面无法看见远梯或池底，歧义和无效名词均不扣时间',async()=>{
  const g=await fall();
  for(const room of [pool,edge]){
    if(room===edge)await act(g,'u',edge);
    for(const [cmd,pattern] of [['观察梯子',/any ladder/],['examine rim',/vocabulary/],['examine edge',/any edge/],
      ['examine sides',/Which sides/],['look at bottom',/Which bottom/],['examine bottom of reservoir',/see the bottom/],
      ['look in',/What do you want/],['examine steps',/any steps/]]){
      assert.match(await act(g,cmd,room,0),pattern,cmd);
    }
  }
});

test('水面、池沿和南岸保留同一水面焦点，台阶和梯子分别对焦',async()=>{
  let g=await retrieveGlasses();
  assert.match(await act(g,'climb stairs',edge),/climb the stairway/);
  await act(g,'in',pool);
  assert.match(await act(g,click(g,26,85,lens)),/focus the binoculars on the reservoir/);
  await act(g,'s',edge);
  assert.doesNotMatch(await act(g,click(g,146,63,lens)),/You focus/);
  assert.match(await act(g,'d',bank),/descend the stairway/);
  g=await restore(g.serialize());
  assert.equal(click(g,309,98),'examine reservoir');
  assert.equal(click(g,309,98,{observed:new Set([bank+':rim'])}),'look in reservoir');
  assert.doesNotMatch(await act(g,click(g,240,48)),/You focus/);
  assert.match(await act(g,click(g,409,81)),/focus the binoculars on the windmill/);
  assert.match(await act(g,'用望远镜看台阶'),/on the stairway/);
  assert.match(await act(g,'用望远镜看木梯'),/on the ladder/);
  assert.match(await act(g,'examine stairs'),/leads up to the edge/);
  assert.match(await act(g,'examine ladder'),/up the side/);
  assert.match(await act(g,'look down'),/roadrunner on the ground/);
  for(const cmd of ['climb windmill','爬木梯'])assert.match(await act(g,cmd),/couldn't do that/);
  await act(g,'climb wall',bank,0);
  for(const cmd of ['climb reservoir','climb stairway','走上台阶']){
    await act(g,cmd,edge);await act(g,'s',bank);
  }
});

test('水下有光可看水面和泥沙，气尽先回显再浮起，取镜后再潜只有一副镜',async()=>{
  let g=await fall();
  await act(g,'d',bottom);
  assert.equal(click(g,300,86),'look up');
  assert.equal(click(g,265,222),'examine bottom');
  assert.match(await act(g,'look up'),/Little can be seen/);
  assert.match(await act(g,'examine bottom'),/Suspended particles.*hold your breath much longer/s);
  g=await restore(g.serialize());
  assert.match(await act(g,'查看池水',pool),/Suspended particles.*claw your way/s);
  await act(g,'d',bottom);await act(g,'take binoculars');await act(g,'u',pool);await act(g,'d',bottom);
  assert.ok(g.state.carrying('binoculars'));
  assert.ok(getHotspots(g.state).some(o=>o.itemId==='splinter'));
  assert.ok(!getHotspots(g.state).some(o=>o.itemId==='binoculars'));
  assert.match(await act(g,'examine surface'),/Little can be seen/);
  assert.match(await act(g,'listen to water'),/reservoir is silent.*hold your breath/s);
  await act(g,'u',pool);
});

test('黑暗里看不见水底、手表和望远镜，倾听会用掉呼吸，视线尝试不会',async()=>{
  const g=await fall(false);
  await act(g,'d',bottom);
  assert.deepEqual(getHotspots(g.state).map(o=>o.kind),['passage']);
  for(const command of ['time','look','look around','examine bottom','look down','look up','查看水面','look in reservoir','take binoculars']){
    assert.match(await act(g,command,bottom,0),/too dark and murky/,command);
  }
  assert.equal(g.state.cnt('reservoir_breath'),3);
  assert.match(await act(g,'listen'),/don't hear anything/);
  assert.match(await act(g,'听水声'),/reservoir is silent.*hold your breath/s);
  await act(g,'take binoculars',bottom,0);
  assert.match(await act(g,'listen',pool),/claw your way/);
  assert.equal(g.state.itemAt('binoculars'),bottom);
});
