import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {orbitView} from '../orbit-story.js';
import {riverEndingLead,riverEndingResult} from '../river-ending-story.js';
import {getOrbitHotspots} from '../orbit-actions.js';

function session(){
  const output=[];
  const engine=createPrologueSession({ui:{location(){},text:t=>output.push(t),system:t=>output.push(t),inventory(){},userInput(){}}});
  return {engine,async step(command,moves,pattern){
    const before=engine.state.turns;
    output.length=0;
    await engine.processInput(command);
    assert.equal(engine.state.turns-before,moves,command);
    if(pattern)assert.match(output.join('\n'),pattern,command);
    return [...output];
  }};
}
async function threshold(){
  const g=session();
  await g.engine.transitionChapter({to:'wabe',roomCandidates:['waterfall']});
  // The separate dial route tests reach this same locked second symbol by play.
  g.engine.state.setCnt('vertex_shadow_tick',31);
  return g;
}
async function restored(game){
  const copy=session();
  await copy.engine.deserialize(game.engine.serialize());
  assert.deepEqual(copy.engine.state.serialize(),game.engine.state.serialize());
  return copy;
}
const targets = g => getOrbitHotspots(g.engine.state).map(o=>o.id);

test('裸 IN 带一个环境节拍，白门远去、消失和最后活回合在读档后接续',async()=>{
  let g=await threshold();
  const gate=g.engine.state.serialize();
  const text=await g.step('in',0,/drops away behind you/);
  assert.match(text.join('\n'),/lack of air pressure/);
  assert.equal(g.engine.state.room,'orbit_space');
  assert.equal(g.engine.state.score,gate.score);
  assert.ok(orbitView(g.engine.state).doorVisible);
  assert.equal(orbitView(g.engine.state).protected,false);
  assert.ok(!targets(g).includes('orbit_space:membrane'));
  assert.ok(targets(g).includes('orbit:retreating-door'));
  g=await restored(g);
  for(const cmd of ['n','e','d','u','sw'])await g.step(cmd,0,/no means of propulsion/);
  await g.step('out',0,/Which way/);
  await g.step('examine bubble',0,/can't see any/);
  await g.step('inventory',0);
  assert.equal(orbitView(g.engine.state).age,0);
  await g.step('examine white door',1,/dwindles to a distant speck/);
  assert.ok(!targets(g).includes('orbit:retreating-door'));
  g=await restored(g);
  await g.step('enter door',0,/too far away/);
  const before=g.engine.state.serialize();
  const final=await g.step('look',0,/lose consciousness/);
  assert.ok(g.engine.state.dead);
  const ending=riverEndingResult(before,g.engine.state.serialize());
  assert.equal(ending.cause,'orbit');
  assert.equal(ending.turns,before.turns);
  assert.equal(ending.pages.length,3);
  assert.equal(riverEndingLead(final,ending).filter(t=>t.includes('lose consciousness')).length,1);
});

test('点名穿门另耗一回合，再过一拍即入河岸终局，随身旧式小泡不能替代身外皂膜',async()=>{
  const g=await threshold();
  g.engine.state.take('soap_bubble');
  await g.step('enter white door',1,/vanishing at last/);
  assert.equal(orbitView(g.engine.state).age,1);
  assert.equal(orbitView(g.engine.state).frozen,false);
  assert.equal(g.engine.state.has('soap_bubble'),true);
  await g.step('wait',0,/lose consciousness/);
});

test('从岬角碟子获得的皂膜经南和西南抵瀑布，入轨冻结；普通方向不能令角色凭空着陆',async()=>{
  let g=await threshold();
  await g.engine.transitionChapter({to:'wabe',roomCandidates:['promontory']});
  await g.step('enter dish',1,/up to your knees/);
  for(let n=0;n<3 && !g.engine.state.hasFlag('giant_bubble_wrapped');n++)await g.step('wait',1);
  assert.ok(g.engine.state.hasFlag('giant_bubble_wrapped'));
  await g.step('s',1,/shimmers/);
  await g.step('sw',1,/sagging/);
  assert.equal(g.engine.state.room,'waterfall');
  const entry=await g.step('in',0,/freezes instantly, but remains intact/);
  assert.doesNotMatch(entry.join('\n'),/lack of air pressure/);
  assert.ok(orbitView(g.engine.state).frozen);
  assert.equal(g.engine.state.has('soap_bubble'),false);
  assert.ok(targets(g).includes('orbit_space:membrane'));
  g=await restored(g);
  await g.step('examine bubble',1,/strains against the surrounding vacuum/);
  await g.step('examine earth',1,/ground below is dark/);
  assert.ok(targets(g).includes('orbit:passing-satellite'));
  await g.step('examine satellite',1,/drifting closer to you/);
  await g.step('examine stars',1,/remarkably bright/);
  await g.step('examine moon',1,/delicate crescent/);
  await g.step('out',0,/Which way/);
  assert.ok(!g.engine.state.dead);
  assert.equal(g.engine.state.room,'orbit_space');
  assert.deepEqual(g.engine.currentRoom().exits(g.engine.state),{});
});

test('已经在远空的旧档继续原有卫星往返，现代存档恢复不会改入旧路线',async()=>{
  const g=await threshold();
  await g.engine.transitionChapter({to:'orbit',roomCandidates:['orbit_space']});
  const old=g.engine.serialize();
  old.state.flags=old.state.flags.filter(f=>f!=='orbit_arrival_rules');
  const resumed=session();
  await resumed.engine.deserialize(old);
  assert.equal(orbitView(resumed.engine.state).modern,false);
  assert.ok(targets(resumed).includes('orbit:distant-satellite'));
  await resumed.step('d',1);
  assert.equal(resumed.engine.state.room,'orbit_satellite');
  await resumed.step('u',1);
  assert.equal(resumed.engine.state.room,'orbit_space');
});

test('现代小屋不能拾泡；旧存档默认泡消失，有观察或移动凭据的旧泡保留原位',async()=>{
  const game=session();
  await game.engine.transitionChapter({to:'wabe',roomCandidates:['cottage']});
  assert.equal(game.engine.state.itemAt('soap_bubble'),undefined);
  await game.step('examine bubble',0,/see any at the moment/);
  await game.step('take soap bubble',1,/impossible/);
  const old=game.engine.serialize();
  old.state.flags=old.state.flags.filter(id=>id!=='orbit_arrival_rules');
  for(const [location,knowledge,commands,expected] of [
    ['cottage',[],['look'],undefined],['cottage',['ug:item:soap_bubble'],['look'],'cottage'],
    ['cottage',[],['drop soap bubble'],'cottage'],['north_bog',[],[],'north_bog'],
    ['pocket',[],[],'pocket'],['destroyed',[],[],'destroyed'],
  ]){
    const resume=session();
    old.state.itemLoc.soap_bubble=location;
    old.tomeInputs=commands;
    await resume.engine.deserialize(old,{observed:knowledge});
    assert.equal(resume.engine.state.itemAt('soap_bubble'),expected);
    assert.equal(resume.engine.state.turns,old.state.turns);
    assert.equal(resume.engine.state.score,old.state.score);
    await restored(resume);
  }
});
