import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {ROADSIDE_SHED as shed} from '../roadside-shed-story.js';
import {EASTERN_HIGHWAY_DESERT as east} from '../highway-desert-story.js';
import {SOUTHERN_DIRT_ROAD as dirt} from '../southern-dirt-road-story.js';
import {SOUTH_OF_TOWER as south,SOUTH_HIGHWAY as highway,FAR_SOUTH_HIGHWAY as junction} from '../south-tower-story.js';

async function atSouthTower(){
  const game=createPrologueSession(),lines=[];
  game.ui.text=line=>lines.push(line);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  async function go(command,room,cost=1){
    const before=game.state.turns;lines.length=0;await game.processInput(command);
    assert.equal(game.state.room,room,command);assert.equal(game.state.turns-before,cost,command);
    assert.equal(game.state.dead,false,command);return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');
  await go('d','tower_landing');await go('d','base_of_tower');await go('s',south,20);
  return {game,go};
}

test('岔口以东或东南走二十拍进土路，在地景中识别西北小径，向西或西北均可一拍返回',async()=>{
  const {game,go}=await atSouthTower();await go('s',highway,20);await go('s',junction,20);
  const source=game.serialize(),clock=desertClockView(game.state).seconds;
  for(const direction of ['e','se']){
    await game.deserialize(source);
    assert.match(await go(direction,dirt,20),/lone road wanders northwest/);
    assert.match(await go('look nw',dirt),/see the dirt road/);
    assert.match(await go('look e',dirt),/see the desert/);
    assert.match(await go('examine trail',dirt),/dirt road leads northwest/);
    assert.match(await go('examine mountains',dirt),/eastern horizon/);
    assert.match(await go('examine paved road',dirt,0),/can't see any paved road/);
    const arrive=game.serialize();
    for(const back of ['w','nw']){
      await game.deserialize(arrive);
      assert.doesNotMatch(await go(back,junction),/for several minutes/);
      assert.equal(desertClockView(game.state).seconds,clock+25*15);
      assert.equal(roadrunnerView(game.state).birdRoom,junction);assert.ok(game.state.has('spade'));
    }
  }
});

test('南侧荒漠三次拒绝均不扣时，存读可续；从土路向北时东侧荒地不再记住早先塔南的来路',async()=>{
  const {game,go}=await atSouthTower();await go('se',east,20);const start=desertClockView(game.state).seconds;
  assert.match(await go('s',dirt,30),/amble for several minutes/);
  assert.match(await go('se',dirt,0),/nothing but trackless desert/i);
  const restored=game.serialize();await game.deserialize(restored);
  assert.match(await go('s',dirt,0),/Nothing but trackless desert lies/);
  assert.match(await go('sw',dirt,0),/Little else but desert/);
  assert.equal(desertClockView(game.state).seconds,start+450);
  for(const dir of ['se','s','sw'])assert.equal(game.currentRoom().exits(game.state)[dir].when(),false);
  assert.equal(game.currentRoom().exits(game.state).e.to,'southern_foothills');
  assert.equal(game.currentRoom().exits(game.state).ne.to,'southern_foothills');
  await go('n',east,30);await game.deserialize(game.serialize());
  const exits=game.currentRoom().exits(game.state);
  assert.deepEqual(exits.sw.possibleTargets,[junction,highway]);assert.deepEqual(exits.nw.possibleTargets,[highway,south]);
  assert.equal(roadrunnerView(game.state).birdRoom,east);
  for(const back of ['w','nw']){await game.deserialize(restored);await go(back,junction);}
});

test('从储物棚进入土路的漫长返程保留原版截止；没有当地时钟的旧档仍能走完两个返程',async()=>{
  const {game,go}=await atSouthTower();await go('s',highway,20);await go('s',junction,20);await go('s',shed,20);
  await go('se',dirt,20);
  const saved=game.serialize();
  for(const direction of ['w','nw']){
    await game.deserialize(saved);const route=game.currentRoom().exits(game.state)[direction];
    assert.equal(route.to,shed);assert.equal(route.walkTurns,30);
    await game.processInput(direction);
    assert.equal(game.state.room,dirt);assert.equal(game.state.dead,true);
    const old=structuredClone(saved);delete old.state.counters.desert_clock_arrival_turn;
    await game.deserialize(old);await go(direction,shed,30);
    assert.ok(game.state.has('spade'));assert.equal(roadrunnerView(game.state).birdRoom,shed);
  }
});
