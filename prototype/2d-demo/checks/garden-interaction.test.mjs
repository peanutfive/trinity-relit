import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {cycleGardenTarget,gardenFeedback} from '../garden-interaction.js';
import {resolveInteraction} from '../interaction-intent.js';
import {ROOMS} from '../../js/data/prologue.js';

async function game(...commands){
  const engine=createPrologueSession();
  engine.moveTo(engine.state.room);
  const play=async(...steps)=>{for(const c of steps)await engine.processInput(c);};
  await play(...commands);
  const s=engine.state;
  return {s,play,targets:()=>getHotspots(s),rooms:engine.rooms};
}
test('大道两次切换只改变目标，键盘与点击同一对象使用同一动作',async()=>{
  const {s,play,targets}=await game('n');
  const feet={x:171,y:186,face:'right'};
  const before=s.turns, birds=nearbyTarget(targets(),feet);
  const seller=cycleGardenTarget(targets(),feet,birds.id);
  assert.equal(seller.id,'broad_walk:woman');
  assert.equal(cycleGardenTarget(targets(),feet,seller.id,-1).id,birds.id);
  for(const [o,heldItem,command] of [[birds,'coin',null],[seller,'coin','buy crumbs']]){
    const decision=keyboardInteraction(s,o,{heldItem});
    assert.ok(decision.hint.includes(o.label));
    assert.equal(decision.command,command);
    assert.equal(resolveInteraction(s,pointerTarget(targets(),{x:o.x,y:o.y-8}),{heldItem}),command);
  }
  assert.equal(before,s.turns);
  await play('buy crumbs');
  const flock=targets().find(o=>o.kind==='birds');
  assert.equal(keyboardInteraction(s,flock,{heldItem:'bag'}).command,'feed birds');
  await play('feed birds');
  assert.equal(resolveInteraction(s,targets().find(o=>o.kind==='ruby')),'take ruby');
});
test('西风时站立开伞回到原路，持伞点空车不消耗物品或误触滑行，入座后才可出发',async()=>{
  const {s,play,targets,rooms}=await game('e','take ball','w','n','buy crumbs','feed birds','take ruby','n',
    'open pram','push pram','push pram');
  assert.match(rooms.lancaster_gate.desc(s),/强劲的西风/);
  assert.match(ROOMS.lancaster_gate.desc(s),/强劲的东风/);
  await play('wait','throw ball at umbrella','take umbrella','push pram');
  const cart=targets().find(o=>o.kind==='pram'), hand={heldItem:'umbrella'};
  const before=s.turns;
  assert.equal(resolveInteraction(s,cart,hand),null);
  assert.match(gardenFeedback('umbrella',cart),/车外/);
  assert.equal(s.turns,before);
  await play('open umbrella');
  assert.equal(s.room,'lancaster_walk');
  assert.ok(s.has('umbrella')&&!s.hasFlag('pram_broken'));
  await play('enter pram');
  assert.equal(keyboardInteraction(s,null,hand).command,'open umbrella');
  assert.equal(resolveInteraction(s,cart,hand),'open umbrella');
  await play('open umbrella');
  assert.equal(s.room,'long_water');
  assert.ok(s.hasFlag('pram_broken'));
});
test('东风时在门口与小路站立开伞分别向西抵达黑狮门与大道',async()=>{
  for(const [steps,room] of [[[],'black_lion_gate'],[['s'],'broad_walk']]){
    const {s}=await game('e','take ball','n','n','wait','throw ball at umbrella','take umbrella',...steps,'open umbrella');
    assert.equal(s.room,room);
    assert.ok(!s.hasFlag('wind_changed'));
  }
});
test('拧松后的指针绘于盘面前，拿走后螺孔保留且文字不再描述投影',async()=>{
  const {s,play,targets,rooms}=await game('ne');
  const inspect=()=>rooms.the_wabe.events.find(e=>e.id==='examine_sundial').text(s);
  assert.match(inspect(),/影子/);
  await play('unscrew gnomon');
  const needle=targets().find(o=>o.itemId==='gnomon');
  assert.ok(needle.depthY>targets().find(o=>o.kind==='sundial').y);
  assert.equal(pointerTarget(targets(),{x:246,y:123}).id,needle.id);
  assert.match(inspect(),/平躺/);
  await play('take gnomon');
  assert.equal(targets().some(o=>o.itemId==='gnomon'),false);
  assert.match(inspect(),/螺纹/);
  assert.doesNotMatch(inspect(),/平躺|影子|shadow/);
});
