import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {gardenClue,gardenPassage,facesRoad} from '../garden-clues.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {createDiscovery,PAPER_CRAFT_ID} from '../discovery.js';
import {isInteractive} from '../interaction-targets.js';
import {sceneExits} from '../scene-manifest.js';

function garden(){
  const lines=[],engine=createPrologueSession();
  engine.ui.text=t=>lines.push(t);
  engine.moveTo('palace_gate');
  const s=engine.state,observed=new Set();
  const play=async(...steps)=>{for(const c of steps)await engine.processInput(c);};
  const clue=()=>{
    const before=s.serialize(),answer=gardenClue(s,{observed});
    assert.deepEqual(s.serialize(),before);
    return answer;
  };
  return {s,observed,play,clue,lines,engine};
}
test('路牌只允许顺着视线离开，不会从来路误返或跳过上锁的草坪',()=>{
  const player={x:243,y:58,face:'up'};
  assert.ok(facesRoad(player,{x:248,y:16}));
  assert.ok(facesRoad({x:251,y:61,face:'up'},{dir:'ne',x:246,y:68,radius:17}));
  for(const exit of [null,{x:245,y:80},{x:240,y:16,locked:true},{x:240,y:16,interactionOnly:true},{x:290,y:57}])
    assert.equal(facesRoad(player,exit),false);
});
test('提示随眼前线索推进，先看见帆，展开和阅读不依赖鼠标',async()=>{
  for(const changed of [false,true]){
    const {s,play,clue,observed}=garden();
    await play('n');
    assert.match(clue(),/硬币/);
    if(changed){
      await play('buy crumbs');assert.doesNotMatch(clue(),/硬币|红光/);
      await play('feed birds');assert.match(clue(),/红光/);
      await play('take ruby');assert.match(clue(),/往东/);
    }
    await play('e');assert.doesNotMatch(clue(),/纸鸟|四点|翅膀/);
    const d=createDiscovery();
    await play('examine boats');
    const view=d.inspect(s,{command:'examine boats',success:true});
    assert.match(view.text,changed?/west wind.*[\s\S]*西风/:/east wind.*[\s\S]*东风/);
    assert.equal(d.inspect(s,{command:'examine boats',success:true}).text,'');
    observed.add(PAPER_CRAFT_ID);assert.match(clue(),/翅膀/);
    await play('take paper bird');
    const held={heldItem:'paper_bird',observed};
    for(const [hint,expected] of [[/折痕/,'open paper bird'],[/有字/,'read paper bird']]){
      assert.match(clue(),hint);
      const verb=keyboardInteraction(s,null,held);
      assert.equal(verb.command,expected);
      assert.equal(verb.type,'self');
      await play(verb.command);
    }
    observed.add('round_pond:paper-read');assert.match(clue(),/手表/);
    await play('w');assert.equal(keyboardInteraction(s,null,held),null);
  }
});
test('告示读前与读后向东不同，只有徒步触草，退回路面只结算一回合',async()=>{
  const {s,play,observed,clue,lines,engine}=garden();
  await play('e','n');
  const exit=sceneExits(s.room,s,engine.rooms).find(e=>e.dir==='e');
  assert.match(clue(),/小牌/);assert.equal(gardenPassage(s,exit,observed),null);
  await play('read notice');observed.add('lancaster_walk:notice');
  const before=s.turns;
  const action=gardenPassage(s,exit,observed);
  assert.equal(action,'walk on the grass');await play(action);
  assert.equal(s.turns,before+1);
  assert.equal(s.room,'lancaster_walk');
  assert.match(lines.at(-1),/绿色茎秆/);
  assert.doesNotMatch(clue(),/小牌/);
  s.setFlag('in_pram');assert.equal(gardenPassage(s,exit,observed),null);
});
test('撞车后残骸还在，但不抢拾取。指针和纸鸟直接拾回，提示不提前揭示白门',async()=>{
  const {s,play,clue}=garden();
  await play('e','take ball','nw','unscrew gnomon','take gnomon','n','take paper bird',
    'w','buy crumbs','feed birds','take ruby','n','open pram','push pram','push pram');
  await play('wait');assert.match(clue(),/树枝/);
  await play('throw ball at tree','take umbrella','push pram','enter pram','open umbrella');
  assert.equal(s.room,'long_water');
  const wreck=getHotspots(s).find(o=>o.kind==='pram');
  assert.ok(wreck);assert.equal(isInteractive(wreck),false);
  for(const [item,cmd] of [['gnomon','take gnomon'],['paper_bird','take paper bird']]){
    assert.doesNotMatch(clue(),/白门|导弹/);
    const target=getHotspots(s).find(o=>o.itemId===item);
    assert.equal(keyboardInteraction(s,target).command,cmd);
    await play(cmd);assert.ok(s.has(item));
  }
  assert.equal(s.cnt('long_water_phase'),2);
  await play('enter water');assert.match(clue(),/门/);
});
