import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';
import {orbitView} from '../orbit-story.js';
import {orbitReturnView,HULL} from '../orbit-return.js';
import {riverEndingLead,riverEndingResult} from '../river-ending-story.js';
import {getOrbitHotspots} from '../orbit-actions.js';

function session(){
  const output=[];
  const game=createPrologueSession({ui:{text:t=>output.push(t),system:t=>output.push(t),inventory(){},location(){},userInput(){}}});
  return {game,async step(input,expected,moves=1){
    const {turns,score}=game.state;
    output.length=0;
    await game.processInput(input);
    assert.equal(game.state.turns,turns+moves,input);
    assert.equal(game.state.score,score,input);
    if(expected)assert.match(output.join('\n'),expected,input);
    return [...output];
  }};
}

async function restore(save){
  const t=session();
  assert.equal(await t.game.deserialize(save),true);
  return t;
}

// Play from the title, taking the same spade to the ice cavern and keeping it
// for the eventual return. No test inventory, hidden-state edits or teleport.
async function approach({leaveMetal=false,leaveSpade=false}={}){
  const {game}=session(),s=game.state;
  game.moveTo(s.room);
  async function walk(commands){
    for(const input of commands.split('|')){
      await game.processInput(input);
      assert.equal(s.dead,false,input);
    }
  }
  await walk('e|take ball|nw|unscrew gnomon|take gnomon|n|take paper bird|open paper bird|w|buy crumbs|feed birds|take ruby|n|push pram|push pram|wait|throw ball at tree|take umbrella|push pram|open pram|enter pram|open umbrella|take paper bird|take gnomon|enter water|enter door|n|ne|move log|take splinter|e|u');
  await installCarriedGnomon(game);
  for(let n=0;n<7 && s.sundialSymbol!==1;n++)await walk('turn ring');
  await walk('d|e|e|in|wait|give umbrella to girl|e|take spade|give paper to girl|w|ride bird|n|ne|se|sw|w|n|n|n|search bones|take key|s|put key in hole|turn key|d');
  assert.equal(s.room,'ice_cavern');
  assert.equal(s.carrying('spade'),true);
  await walk('throw spade at icicles|take spade|take ice|e|e|e|u|pull lever|turn ring to first symbol|turn ring to second symbol|push lever|d|ne|e|d|put icicle on lump|take lump');
  assert.equal(s.carrying('lump'),true);
  if(leaveMetal)await walk('drop lump');
  if(leaveSpade)await walk('drop spade');
  await walk('u|e|w|ne|enter dish');
  assert.equal(s.room,'promontory');
  for(let n=0;n<3 && !s.hasFlag('giant_bubble_wrapped');n++)await walk('wait');
  await walk('s|sw|in');
  assert.equal(s.room,'orbit_space');
  assert.equal(orbitView(s).frozen,true);
  return game.serialize();
}

test('正常持铲和磁块入轨；触壳后两个白门时窗独立返程，泡膜消耗，手中铲和原分保留',async()=>{
  const orbit=await approach();
  for(const lastBeat of [6,7]){
    let t=await restore(orbit);
    await t.step('drop spade',/bounces around inside the soapy film/);
    await t.step('drop lump',/lump of metal bounces around/);
    await t.step('look',/pulling you towards the satellite/);
    await t.step('wait',/anchoring the film securely/);
    t=await restore(t.game.serialize());
    const objects=getOrbitHotspots(t.game.state);
    assert.ok(objects.some(o=>o.id==='orbit:attached-hull'));
    assert.ok(!objects.some(o=>o.id==='orbit:passing-satellite'));
    assert.equal(t.game.state.itemAt('lump'),HULL);
    assert.ok(orbitReturnView(t.game.state.serialize()).attached);
    await t.step('enter white door',/too far away/,0);
    await t.step('take lump',/to no avail/);
    assert.ok(getOrbitHotspots(t.game.state).some(o=>o.id==='orbit:approaching-door'));
    await t.step('enter white door',/soapy film holds you fast/);
    if(lastBeat===7)await t.step('examine bubble',/anchored to the satellite/);
    t=await restore(t.game.serialize());
    const s=t.game.state;
    assert.ok(orbitReturnView(s).canReturn);
    await t.step('pop bubble with spade',/fades away into the texture/);
    assert.equal(s.room,'waterfall');
    assert.equal(s.chapter,'wabe');
    assert.ok(s.hasFlag('waterfall_door_spent'));
    assert.ok(s.hasFlag('orbit_film_punctured'));
    assert.ok(!s.hasFlag('orbit_film_frozen') && !s.hasFlag('giant_bubble_wrapped'));
    assert.equal(s.itemAt('spade'),'inventory');
    assert.equal(s.itemAt('lump'),HULL);
    t=await restore(t.game.serialize());
    await t.step('enter white door',/gone now/,0);
  }
});

test('门远时提前破膜只脱离或失压，无铲无法戳破，迟过窗口保留河岸原版末回合',async()=>{
  const orbit=await approach();
  for(const beforeBurst of [0,5]){
    let t=await restore(orbit);
    for(let n=0;n<beforeBurst;n++)await t.step('wait');
    await t.step('用铲子戳破泡膜',/colorful ice crystals/);
    assert.equal(t.game.state.room,'orbit_space');
    assert.ok(orbitReturnView(t.game.state).spentFilm);
    assert.ok(!orbitReturnView(t.game.state).attached);
    t=await restore(t.game.serialize());
    await t.step('pop bubble with spade',/at the moment/,0);
    await t.step('wait',/blood is beginning to boil/);
    const before=t.game.state.serialize();
    const lines=await t.step('wait',beforeBurst===0?/lose consciousness/:/savage glare/,0);
    const ending=riverEndingResult(before,t.game.state.serialize());
    assert.equal(ending.turns,before.turns);
    assert.equal(ending.pages.length,3);
    assert.equal(riverEndingLead(lines,ending).filter(line=>line===ending.intro).length,1);
  }
  const t=await restore(await approach({leaveSpade:true}));
  await t.step('pop bubble with spade',/not holding that/,0);
  assert.equal(t.game.state.itemAt('spade'),'crater');
  assert.ok(!getOrbitHotspots(t.game.state).find(o=>o.kind==='orbit_membrane').actions.some(a=>a.command.includes('spade')));
  for(let i=0;i<7;i++)await t.step('wait');
  assert.equal(orbitReturnView(t.game.state).canReturn,true);
  const before=t.game.state.serialize();
  await t.step('wait',/savage glare/,0);
  const ending=riverEndingResult(before,t.game.state.serialize());
  assert.match(ending.intro,/savage glare/);
  assert.doesNotMatch(ending.intro,/lose consciousness/);
});

test('未带磁块时卫星擦过，停留至第八拍没有近门或磁块副本',async()=>{
  const t=await restore(await approach({leaveMetal:true}));
  for(let i=0;i<3;i++)await t.step('wait');
  await t.step('wait',/begins to drift away/);
  await t.step('wait',/farther back/);
  for(let i=0;i<2;i++)await t.step('wait');
  assert.equal(orbitReturnView(t.game.state).doorAhead,false);
  assert.equal(t.game.state.itemAt('lump'),'crater');
  await t.step('wait',/savage glare/,0);
  assert.ok(t.game.state.dead);
});

test('旧自由轨道档已越过旧实现的最后一拍，读档保留数值，下个耗时行动进入尾声',async()=>{
  const old=await approach({leaveMetal:true});
  // T76 continued to accept WAIT after the satellite had gone by.
  old.state.counters.orbit_drift_age=12;
  old.state.turns+=12;
  const t=await restore(old);
  assert.equal(t.game.state.dead,false);
  assert.equal(t.game.state.turns,old.state.turns);
  await t.step('inventory',undefined,0);
  await t.step('look',/savage glare/,0);
  assert.ok(t.game.state.dead);
});
