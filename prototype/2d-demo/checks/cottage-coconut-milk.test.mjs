import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {coconutView,advanceCoconut,handleCoconutAction} from '../coconut-story.js';
import {cottageMilkView,parseCottageMilk,freeCottageMilk,handleCottageMilk} from '../cottage-coconut-milk.js';
import {garlicView,handleGarlic} from '../cottage-cauldron.js';

function kitchen(saved){
  const s=saved?GameState.deserialize(saved):new GameState();
  if(!saved){
    s.chapter='wabe';s.room='cottage';s.score=42;s.turns=199;
    s.setFlag('pacific_coconut_retrieved');s.take('coconut');s.take('spade');
  }
  const lines=[],e={print:line=>lines.push(line)};
  function turn(action){lines.length=0;s.turns++;action();advanceCoconut(s,e);return lines.join('\n');}
  const crack=()=>turn(()=>handleCoconutAction(s,e,{verb:'crack',noun:'coconut',noun2:'spade'}));
  function pour(text){
    const cmd=parseCottageMilk(s,text);assert.ok(cmd,text);
    const free=freeCottageMilk(s,cmd);
    return free??turn(()=>assert.ok(handleCottageMilk(s,e,cmd)));
  }
  return {s,e,turn,crack,pour};
}
test('两拍窗口的最后一拍倾奶，壳仍在手中，两份食材分别计分',()=>{
  let {s,e,turn,crack,pour}=kitchen();
  turn(()=>s.drop('coconut'));crack();
  assert.equal(s.turns,201);assert.equal(s.score,43);
  assert.match(pour('pour milk into cauldron'),/not holding any milk/);
  assert.equal(s.turns,201);assert.equal(coconutView(s).remaining,2);
  turn(()=>s.take('coconut'));assert.ok(cottageMilkView(s).canPour);
  ({s,e,turn,pour}=kitchen(s.serialize()));
  const lines=pour('把椰奶倒进锅里');assert.match(lines,/last few drops/);
  assert.doesNotMatch(lines,/dribble out of/);assert.equal(s.turns,203);assert.equal(s.score,44);
  assert.equal(coconutView(s).remaining,0);assert.equal(s.itemAt('coconut'),'inventory');
  assert.deepEqual(cottageMilkView(s.serialize()),{offered:true,canPour:false});
  ({s,e,turn,pour}=kitchen(s.serialize()));
  assert.match(pour('pour milk into cauldron'),/not holding that/);
  assert.equal(s.turns,203);assert.equal(s.score,44);
  s.take('garlic');turn(()=>handleGarlic(s,e,'offer'));assert.ok(garlicView(s).offered);
  assert.ok(cottageMilkView(s).offered);assert.equal(s.score,45);
});
test('拿起后多用一拍则滴尽；倒空壳、倒奶和投入整个壳有不同结果',()=>{
  const {s,turn,crack,pour}=kitchen();
  assert.match(pour('pour coconut into pot'),/possibly empty/);
  turn(()=>s.drop('coconut'));crack();turn(()=>s.take('coconut'));turn(()=>{});
  const before=s.turns;
  assert.match(pour('put milk in cauldron'),/not holding that/);assert.equal(s.turns,before);
  assert.match(pour('pour coconut into cauldron'),/nothing in the cracked coconut/);
  assert.match(pour('put coconut into cauldron'),/disappears/);
  assert.equal(s.itemAt('coconut'),'destroyed');assert.equal(s.score,43);assert.equal(cottageMilkView(s).offered,false);
});
test('倾倒与放入椰奶支持原版同义输入，湿壳整个投入锅后消失',()=>{
  for(const command of ['pour coconut into cauldron','hold coconut over pot','put milk in cauldron','put coconut into cauldron']){
    const {s,turn,crack,pour}=kitchen();turn(()=>s.drop('coconut'));crack();turn(()=>s.take('coconut'));
    pour(command);assert.equal(s.score,44);assert.ok(cottageMilkView(s).offered);
    assert.equal(s.itemAt('coconut'),command==='put coconut into cauldron'?'destroyed':'inventory');
  }
});
test('旧太平洋演示的椰子、异地、其他投入锅的东西各走既有规则',()=>{
  const {s}=kitchen();assert.equal(parseCottageMilk(s,'put garlic in cauldron'),null);
  s.room='bluff';assert.equal(parseCottageMilk(s,'put milk in cauldron'),null);
  s.room='cottage';s.clearFlag('pacific_coconut_retrieved');assert.equal(parseCottageMilk(s,'pour coconut into pot'),null);
});
