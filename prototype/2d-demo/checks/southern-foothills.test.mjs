import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';
import {SOUTHERN_DIRT_ROAD as dirt} from '../southern-dirt-road-story.js';
import {SOUTHERN_FOOTHILLS as hills} from '../southern-foothills-story.js';
import {SOUTH_OF_TOWER as south,SOUTH_HIGHWAY as straight,FAR_SOUTH_HIGHWAY as junction} from '../south-tower-story.js';

test('从塔南绕过东侧荒地，山麓分辨坡地、计时和西向两种真实落点，走鹃与铲随行',async t=>{
  const game=createPrologueSession(),log=[];
  game.ui.text=line=>log.push(line);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  async function go(input,room,cost=1){
    const start=game.state.turns;log.length=0;await game.processInput(input);
    assert.equal(game.state.room,room,input);assert.equal(game.state.turns-start,cost,input);
    assert.equal(game.state.dead,false,input);return log.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');await go('d','tower_landing');await go('d','base_of_tower');
  await go('s',south,20);await go('se',flat,20);
  const flatSave=game.serialize(),clock=desertClockView(game.state).seconds;
  assert.match(await go('se',hills,30),/range of foothills/);
  const slopeSave=game.serialize();
  for(const dir of ['ne','e','se'])assert.match(await go(dir,hills,0),/too steep/);
  assert.match(await go('climb foothills',hills),/too steep/);
  assert.match(await go('向东北看',hills),/see foothills/);
  assert.match(await go('look n',hills),/see the desert/);
  assert.match(await go('examine slope',hills),/as rugged and formidable/);
  assert.match(await go('examine hills',hills),/as rugged and formidable/);
  assert.match(await go('examine rocks',hills,0),/can't see any rocks/);
  assert.match(await go('听听四周',hills),/hear anything unusual/);
  const exits=game.currentRoom().exits(game.state);
  assert.deepEqual(exits.n.possibleTargets,['ranch_foothills','south_reservoir']);
  assert.deepEqual(exits.nw.possibleTargets,[flat,'se_yard']);
  assert.deepEqual(exits.w.possibleTargets,[flat,dirt]);
  assert.equal(desertClockView(game.state).seconds,clock+36*15);
  for(const [dir,target,draw] of [['s',dirt,0],['sw',dirt,0],['w',dirt,.99],['w',flat,0]]){
    await game.deserialize(slopeSave);
    const random=t.mock.method(Math,'random',()=>draw);
    try{await go(dir,target,30);}finally{random.mock.restore();}
    assert.equal(roadrunnerView(game.state).birdRoom,target);assert.equal(game.state.has('spade'),true);
    assert.equal(desertClockView(game.state).seconds,clock+60*15);
    await game.deserialize(game.serialize());
    const returns=game.currentRoom().exits(game.state);
    if(target===dirt){assert.equal(returns.w,junction);await go('nw',junction);}
    else{assert.deepEqual(returns.nw.possibleTargets,[straight,south]);assert.deepEqual(returns.sw.possibleTargets,[junction,straight]);}
  }
  await game.deserialize(flatSave);await go('s',dirt,30);
  const path=game.serialize();
  for(const dir of ['ne','e']){
    await game.deserialize(path);await go(dir,hills,30);
    assert.match(await go('ne',hills,0),/too steep/);
  }
});
