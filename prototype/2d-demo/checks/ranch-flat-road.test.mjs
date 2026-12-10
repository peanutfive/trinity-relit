import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';

const ranch='nw_ranch',crater='shallow_crater';
async function walkToCorner(){
  const game=createPrologueSession();game.ui.text=()=>{};
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.wear('watch');game.state.take('spade');
  for(const cmd of ['enter door','w','d','d','se','se'])await game.processInput(cmd);
  assert.equal(game.state.room,ranch);assert.equal(game.state.chapter,'ranch');
  return game;
}
test('牧场西北从西或西南出发，重开荒地存档从东或东北回牧场，携物、走鹃及地方时钟均接续',async()=>{
  const game=await walkToCorner(),source=game.serialize(),start=desertClockView(game.state).seconds;
  for(const leave of ['w','sw']){
    await game.deserialize(source);await game.processInput(leave);
    assert.equal(game.state.room,flat);assert.equal(game.currentRoom().cn,'公路东侧荒地');
    assert.equal(game.state.chapter,'desert');assert.equal(game.state.turns,source.state.turns+20);
    assert.equal(desertClockView(game.state).seconds,start+300);
    const exits=game.currentRoom().exits(game.state);assert.deepEqual(exits.n.possibleTargets,[crater,'sw_ranch']);
    assert.equal(exits.e.to,ranch);assert.equal(exits.ne.to,ranch);
    const sandboxSave=game.serialize();
    for(const back of ['e','ne']){
      // Open the serialized state in a fresh game instance before each return.
      const restored=createPrologueSession();await restored.deserialize(sandboxSave);
      assert.equal(restored.state.chapter,'desert');
      await restored.processInput(back);
      assert.equal(restored.state.room,ranch);assert.equal(restored.state.chapter,'ranch');assert.equal(restored.state.turns,source.state.turns+50);
      assert.equal(desertClockView(restored.state).seconds,start+750);
      assert.equal(restored.state.dead,false);assert.ok(restored.state.has('spade'));
      assert.equal(roadrunnerView(restored.state).birdRoom,ranch);
      await restored.processInput('nw');assert.equal(restored.state.room,crater);assert.equal(restored.state.chapter,'desert');
    }
  }
});

test('两地来向仅在抵达时写入：上路前只剩十五秒时仍在原章节，恢复旧牧场档可正常补入荒地',async t=>{
  const game=await walkToCorner(),early=game.serialize();
  await game.processInput('w');const flatSave=game.serialize();
  for(const [save,command] of [[early,'sw'],[flatSave,'ne']]){
    await game.deserialize(save);
    const prev=game.state.counters.eastern_highway_desert_origin;
    while(desertClockView(game.state).seconds<5*3600+29*60+45)await game.processInput('look');
    assert.equal(game.state.dead,false);
    const activation=t.mock.method(game,'activateChapter');
    await game.processInput(command);assert.equal(game.state.dead,true);
    assert.equal(activation.mock.callCount(),0);activation.mock.restore();
    assert.equal(game.state.room,save.state.room);assert.equal(game.state.chapter,save.state.chapter);
    assert.equal(game.state.counters.eastern_highway_desert_origin,prev);
    assert.equal(roadrunnerView(game.state).birdRoom,save.state.room);
  }
  const old=structuredClone(early);delete old.state.counters.desert_clock_arrival_turn;
  const restored=createPrologueSession();await restored.deserialize(old);
  await restored.processInput('sw');assert.equal(restored.state.room,flat);assert.equal(restored.state.chapter,'desert');
  assert.equal(desertClockView(restored.state),null);
  await restored.processInput('ne');assert.equal(restored.state.room,ranch);assert.equal(restored.state.chapter,'ranch');
});

test('牧场西南的四个入口各可沿四个方向返牧场，持物、时钟和存读随行',async()=>{
  const southwest='sw_ranch',game=await walkToCorner();await game.processInput('s');
  assert.equal(game.state.room,southwest);const source=game.serialize();
  for(const out of ['s','sw','w','nw']){
    await game.deserialize(source);await game.processInput(out);
    assert.equal(game.state.room,flat);assert.equal(game.state.chapter,'desert');assert.equal(game.state.turns,source.state.turns+20);
    const saved=game.serialize();
    for(const back of ['n','ne','e','se']){
      await game.deserialize(saved);await game.processInput(back);
      assert.equal(game.state.dead,false);assert.equal(game.state.room,southwest);assert.equal(game.state.chapter,'ranch');
      assert.equal(game.state.turns,source.state.turns+50);assert.equal(roadrunnerView(game.state).birdRoom,southwest);
      assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
    }
  }
});

test('普通来路随机抵达浅坑、山麓或牧场：看图不抽签，仅抵达山麓时写山麓来路，途中超时不激活另一章',async t=>{
  const {buildChapterMap}=await import('../chapter-map.js');
  const {DESERT_ROOMS}=await import('../shack-story.js');
  const {RANCH_STORY_ROOMS}=await import('../ranch-story.js');
  const game=await walkToCorner();
  // Return to the tower-side sands without taking a long loop around the perimeter.
  await game.processInput('nw');await game.processInput('s');
  const craterArrival=game.serialize(),southwest='sw_ranch',hills='southern_foothills';
  const scenes=Object.fromEntries([[flat,'desert'],[crater,'desert'],[southwest,'ranch'],[ranch,'ranch'],[hills,'desert']].map(([id,chapter])=>[id,{chapter}]));
  function map(){return buildChapterMap({state:game.state,rooms:{...DESERT_ROOMS,...RANCH_STORY_ROOMS},scenes,chapter:'desert'});}
  for(const [draw,target,chapter] of [[0,hills,'desert'],[.99,southwest,'ranch']]){
    await game.deserialize(craterArrival);
    const random=t.mock.method(Math,'random',()=>draw);map();map();assert.equal(random.mock.callCount(),0);
    assert.deepEqual(game.serialize().state,craterArrival.state);
    try{await game.processInput('e');}finally{random.mock.restore();}
    assert.equal(game.state.room,target);assert.equal(game.state.chapter,chapter);assert.equal(game.state.turns,craterArrival.state.turns+30);
    if(target===hills){
      assert.equal(game.state.cnt('southern_foothills_origin'),2);
      assert.deepEqual(game.currentRoom().exits(game.state).w.possibleTargets,[flat,'southern_dirt_road']);
    }else assert.equal(game.state.counters.southern_foothills_origin,undefined);
  }
  await game.deserialize(craterArrival);
  while(desertClockView(game.state).seconds<5*3600+29*60+45)await game.processInput('look');
  const random=t.mock.method(Math,'random',()=>.99),activation=t.mock.method(game,'activateChapter');
  try{await game.processInput('e');}finally{random.mock.restore();}
  assert.ok(game.state.dead);assert.equal(game.state.room,flat);assert.equal(game.state.chapter,'desert');assert.equal(activation.mock.callCount(),0);
  assert.equal(game.state.counters.southern_foothills_origin,undefined);
});

test('八种已开放来路按原版显示完整候选，每个抽签结果各自对应正确的章节',async()=>{
  const {DESERT_ROOMS}=await import('../shack-story.js');
  const {RANCH_STORY_ROOMS}=await import('../ranch-story.js');
  const {departingRanchRoad}=await import('../ranch-road-time.js');
  const hills='southern_foothills',southwest='sw_ranch';
  const rooms={...DESERT_ROOMS,...RANCH_STORY_ROOMS};
  const standard=[[crater,southwest],[ranch,southwest],[hills,southwest],[hills]];
  for(const [source,dir,expected] of [
    ['south_of_tower','se',standard],['tower_south_highway','e',standard],['tower_far_south_highway','ne',standard],
    ['southern_dirt_road','n',standard],[hills,'w',standard],
    [crater,'s',[[crater],[crater],standard[2],[hills]]],
    [ranch,'w',[standard[0],[ranch],[ranch],[hills]]],
    [southwest,'nw',[[southwest],[southwest],[southwest],[southwest]]],
  ]){
    const game=createPrologueSession(),s=game.state;s.room=source;s.chapter=[ranch,southwest].includes(source)?'ranch':'desert';
    const entrance=departingRanchRoad(s,rooms[source],dir,()=>0);
    assert.equal(entrance.to,flat);entrance.act?.(s,game,flat);s.chapter='desert';s.room=flat;
    for(const [index,heading] of ['n','ne','e','se'].entries()){
      const route=rooms[flat].exits(s)[heading],targets=expected[index];
      assert.deepEqual(route.possibleTargets||[route.to],targets);
      for(const [draw,target] of [[0,targets[0]],[.99,targets.at(-1)]]){
        const leg=departingRanchRoad(s,rooms[flat],heading,()=>draw);
        assert.equal(leg.to,target);assert.equal(leg.turns,30);
        assert.equal(leg.chapter,[ranch,southwest].includes(target)?'ranch':undefined);
      }
    }
  }
});

test('旧版荒地存档缺少来路时沿普通沙地出口行走，不重写此前的时钟和物位',async t=>{
  const game=await walkToCorner();await game.processInput('w');
  const legacy=game.serialize();delete legacy.state.counters.eastern_highway_desert_origin;
  const restored=createPrologueSession();await restored.deserialize(legacy);
  const prior=desertClockView(restored.state).seconds;
  const exits=restored.currentRoom().exits(restored.state);
  assert.deepEqual(exits.n.possibleTargets,[crater,'sw_ranch']);
  assert.deepEqual(exits.ne.possibleTargets,[ranch,'sw_ranch']);
  const random=t.mock.method(Math,'random',()=>0);
  try{await restored.processInput('n');}finally{random.mock.restore();}
  assert.equal(restored.state.room,crater);assert.equal(restored.state.chapter,'desert');
  assert.equal(desertClockView(restored.state).seconds,prior+450);
  assert.ok(restored.state.has('spade'));assert.equal(roadrunnerView(restored.state).birdRoom,crater);
});

test('绕前院到牧场东南，比绕西南角少走十八拍；三个出口的五种跨章返程在截止前都能走完',async()=>{
  const southeast='se_ranch',hills='southern_foothills',game=await walkToCorner();
  const cornerTurn=game.state.turns;
  for(const cmd of ['e','s','s'])await game.processInput(cmd);
  assert.equal(game.state.room,southeast);assert.equal(game.state.turns,cornerTurn+22);
  const saved=game.serialize(),clock=desertClockView(game.state).seconds;
  for(const [out,destination,returns] of [['sw',flat,['ne']],['s',hills,['n','nw']],['se',hills,['n','nw']]]){
    await game.deserialize(saved);await game.processInput(out);
    assert.equal(game.state.turns,saved.state.turns+20);assert.equal(game.state.chapter,'desert');
    assert.equal(game.state.room,destination);
    const outside=game.serialize();
    for(const back of returns){
      await game.deserialize(outside);
      const exits=game.currentRoom().exits(game.state);
      if(destination===flat){
        assert.deepEqual(exits.e.possibleTargets,[hills,'sw_ranch']);
        assert.deepEqual(exits.n.possibleTargets,[crater,'sw_ranch']);
      }else{
        assert.deepEqual(exits.w.possibleTargets,[flat,'southern_dirt_road']);
        assert.equal(exits.ne.when(game.state),false);
      }
      await game.processInput(back);assert.equal(game.state.chapter,'ranch');
      assert.equal(game.state.room,southeast);assert.equal(game.state.turns,saved.state.turns+50);
      assert.equal(desertClockView(game.state).seconds,clock+750);assert.ok(!game.state.dead);
      assert.ok(game.state.has('spade'));assert.equal(roadrunnerView(game.state).birdRoom,southeast);
    }
  }
});

test('西南与东南牧场外墙双向各20拍，沿这条较长的路赶到荒地会在返回时途中到时',async()=>{
  const game=await walkToCorner();await game.processInput('s');
  const southwest='sw_ranch',southeast='se_ranch',start=game.serialize();
  await game.processInput('e');assert.equal(game.state.room,southeast);assert.equal(game.state.turns,start.state.turns+20);
  const saved=game.serialize();
  await game.processInput('w');assert.equal(game.state.room,southwest);assert.equal(game.state.turns,start.state.turns+40);
  await game.deserialize(saved);await game.processInput('sw');assert.equal(game.state.room,flat);
  const found=game.serialize();await game.deserialize(found);await game.processInput('ne');
  assert.equal(game.state.room,flat);assert.equal(game.state.chapter,'desert');assert.ok(game.state.dead);
});
