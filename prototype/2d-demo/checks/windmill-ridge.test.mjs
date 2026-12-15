import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {setShadowSymbol} from '../islet-shadow.js';

const bank='south_reservoir',mill='under_windmill';
const south='southern_foothills',north='ranch_foothills';
const roads=[
  {origin:bank,to:south,inward:['e','se','s','sw'],back:['n','ne','nw'],blocked:['e','se']},
  {origin:mill,to:south,inward:['se','s'],back:['n','nw'],blocked:['ne','e','se']},
  {origin:mill,to:north,inward:['n','ne','e'],back:['s','sw','w'],blocked:['ne','e','se']},
];
async function approach(origin,run=origin===mill){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');
  setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  for(const cmd of ['se','se','e'])await game.processInput(run?'run '+cmd:cmd);
  await move(game,'s','front_yard',1);
  await move(game,'se',bank,1);
  if(origin===mill)await move(game,'ne',mill,20);
  return game;
}
async function restore(saved){
  const game=createPrologueSession();await game.deserialize(saved);return game;
}
async function move(game,cmd,room,turns){
  const count=game.state.turns,seconds=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,room,cmd);
  assert.equal(game.state.turns-count,turns,cmd);
  assert.equal(desertClockView(game.state).seconds-seconds,turns*15,cmd);
  assert.equal(game.state.dead,false);
}
for(const {origin,to,inward,back,blocked} of roads){
  test(origin+' ⇄ '+to+' 全部去向、陡坡、存读与返程',async()=>{
    const start=await approach(origin),atOrigin=start.serialize();
    for(const dir of inward){
      const arrived=await restore(atOrigin);
      await move(arrived,dir,to,20);
      assert.equal(arrived.state.chapter,'desert');
      for(const cliff of blocked)await move(arrived,cliff,to,0);
      const saved=arrived.serialize();
      for(const returning of back){
        const active=await restore(saved);
        await move(active,returning,origin,30);
        assert.equal(active.state.chapter,'ranch');
        assert.equal(roadrunnerView(active.state).birdRoom,origin);
        assert.ok(active.state.has('spade') && active.state.wearing('watch'));
      }
    }
  });
}
test('风车完整木台和西侧挡墙仍独立，普通步行的山麓返程按时截断',async()=>{
  const game=await approach(mill,false);
  await move(game,'w',mill,0);
  const saved=game.serialize(),ascending=await restore(saved);
  await move(ascending,'u','windmill',1);
  await move(game,'n',north,20);
  const origin=game.state.counters.ranch_foothills_origin;
  await game.processInput('w');
  assert.ok(game.state.dead);
  assert.equal(game.state.room,north);
  assert.equal(game.state.chapter,'desert');
  assert.equal(game.state.counters.ranch_foothills_origin,origin);
});
