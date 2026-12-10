import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {desertClockView} from '../desert-clock.js';
import {departingRanchRoad} from '../ranch-road-time.js';
import {EASTERN_HIGHWAY_DESERT as flat} from '../highway-desert-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {buildChapterMap} from '../chapter-map.js';

const south='south_of_tower',straight='tower_south_highway',junction='tower_far_south_highway';

test('从塔脚沿公路用五个原版方位进入东侧荒地，三个返回方向保留已知来路和随机候选',async()=>{
  const game=createPrologueSession(),lines=[];
  game.ui.text=line=>lines.push(line);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  async function go(input,room,cost=1){
    const before=game.state.turns;lines.length=0;await game.processInput(input);
    assert.equal(game.state.room,room,input);assert.equal(game.state.turns-before,cost,input);
    assert.equal(game.state.dead,false);return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');
  await go('d','tower_landing');await go('d','base_of_tower');
  for(const [origin,entrances,sw,nw] of [
    [south,['se'],[junction,straight],[south]],
    [straight,['ne','e','se'],[straight],[straight]],
    [junction,['ne'],[junction],[straight,south]],
  ]){
    await go('s',origin,20);
    const roadSave=game.serialize();
    for(const direction of entrances){
      await game.deserialize(roadSave);
      const before=desertClockView(game.state).seconds;
      assert.match(await go(direction,flat,20),/Only the distant tower relieves the monotony/);
      assert.equal(desertClockView(game.state).seconds,before+300);
      assert.equal(roadrunnerView(game.state).birdRoom,flat);
      const arrival=game.serialize();
      const room=game.currentRoom(),exits=room.exits(game.state);
      assert.deepEqual(Object.keys(exits).sort(),['e','n','ne','nw','s','se','sw','w']);
      for(const [dir,choices] of Object.entries({w:[straight],sw,nw})){
        assert.deepEqual(exits[dir].possibleTargets||[exits[dir].to],choices);
        for(const [draw,to] of [[0,choices[0]],[.99,choices.at(-1)]]){
          const route=departingRanchRoad(game.state,room,dir,()=>draw);
          assert.equal(route.to,to);assert.equal(route.turns,30);
        }
      }
      const scenes=Object.fromEntries([flat,south,straight,junction].map(key=>[key,{chapter:'desert'}]));
      const map=buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'});
      assert.ok(map.edges.some(edge=>edge.from===flat&&edge.to===origin&&!edge.uncertain));
      assert.deepEqual(game.serialize().state,arrival.state);
      assert.match(await go('向西北看',flat),/see the tower/);
      assert.match(await go('look northeast',flat),/see the desert/);
      assert.match(await go('examine tower',flat),/gray finger/);
      assert.match(await go('examine mountains',flat),/eastern horizon/);
      assert.match(await go('听听四周',flat),/don't hear anything unusual/);
      assert.match(await go('examine dirt road',flat,0),/can't see any dirt road/);
      assert.match(await go('examine road',flat),/distant tower relieves the monotony/);
      await game.deserialize(arrival);
      await go(origin===south?'nw':origin===junction?'sw':'w',origin,30);
      assert.equal(desertClockView(game.state).seconds,before+750);
      assert.ok(game.state.has('spade'));assert.equal(roadrunnerView(game.state).birdRoom,origin);
    }
    await game.deserialize(roadSave);
  }
});
