import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {desertClockView} from '../desert-clock.js';
import {departingRanchRoad} from '../ranch-road-time.js';
import {WESTERN_HIGHWAY_DESERT as flat} from '../western-highway-desert-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {buildChapterMap} from '../chapter-map.js';

const south='south_of_tower',highway='tower_south_highway',bend='tower_crossroads_highway';
const southwest='sw_of_tower',road='tower_southwest_road',crossing='tower_desert_crossroads';

test('六处来路的十三个入口和八个出口均保留原版的回合和候选地点',()=>{
  const north=[road,southwest],ne=[highway,south],west=[road,crossing];
  for(const [origin,entrances,n,diagonal,w] of [
    [south,['sw'],north,[south],west],
    [highway,['sw','w','nw'],north,[highway],west],
    [bend,['n','ne','e'],north,ne,[bend]],
    [southwest,['se','s'],[southwest],ne,west],
    [road,['e','se','s'],[road],ne,[road]],
    [crossing,['e'],north,ne,[crossing]],
  ]){
    const engine=createPrologueSession(),s=engine.state;
    s.chapter='desert';s.room=origin;
    for(const direction of entrances){
      assert.ok(canRunRanchDirection(s,DESERT_ROOMS[origin],direction));
      const entry=departingRanchRoad(s,DESERT_ROOMS[origin],direction);
      assert.equal(entry.to,flat);assert.equal(entry.turns,20);
      entry.act(s);s.room=flat;
      for(const [dir,choices] of Object.entries({n,ne:diagonal,e:[highway],se:[highway],s:[bend],sw:[bend],w,nw:n})){
        assert.ok(canRunRanchDirection(s,DESERT_ROOMS[flat],dir));
        const exits=DESERT_ROOMS[flat].exits(s);
        assert.deepEqual(exits[dir].possibleTargets||[exits[dir].to],choices);
        for(const [draw,target] of [[0,choices[0]],[0.99,choices.at(-1)]]){
          const route=departingRanchRoad(s,DESERT_ROOMS[flat],dir,()=>draw);
          assert.equal(route.to,target);assert.equal(route.turns,30);
        }
      }
      s.room=origin;
    }
  }
});

test('从塔脚进入西侧荒地，以远景定向、读图、存档并按来路折返，再从另一条公路进入',async()=>{
  const game=createPrologueSession(),lines=[];
  game.ui.text=t=>lines.push(t);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=game.state;s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  s.wear('watch');s.take('spade');
  async function go(command,room,cost=1){
    const start=game.state.turns;lines.length=0;await game.processInput(command);
    assert.equal(game.state.room,room,command);assert.equal(game.state.turns-start,cost,command);
    assert.equal(game.state.dead,false);
    return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');
  await go('d','tower_landing');await go('d','base_of_tower');await go('s',south,20);
  const startClock=desertClockView(game.state).seconds;
  assert.match(await go('sw',flat,20),/bleak desert expanse/);
  assert.equal(roadrunnerView(game.state).birdRoom,flat);
  const arrival=game.serialize();
  assert.match(await go('向东北看',flat),/see the tower/);
  assert.match(await go('look west',flat),/see the desert/);
  assert.match(await go('examine tower',flat),/gray finger/);
  assert.match(await go('examine mountains',flat),/eastern horizon/);
  assert.match(await go('examine foothills',flat,0),/can't see any foothills/);
  assert.match(await go('examine dirt road',flat,0),/can't see any dirt road/);
  const save=game.serialize(),scenes=Object.fromEntries([south,flat].map(id=>[id,{chapter:'desert'}]));
  function mapEdges(){return buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'}).edges;}
  assert.ok(mapEdges().some(edge=>edge.from===flat&&edge.to===south&&edge.direction==='ne'&&!edge.uncertain));
  assert.deepEqual(game.serialize().state,save.state);
  await go('ne',south,30);assert.equal(desertClockView(game.state).seconds,startClock+54*15);
  await game.deserialize(save);assert.equal(game.state.has('spade'),true);
  assert.equal(roadrunnerView(game.state).birdRoom,flat);
  for(let i=0;i<3;i++)mapEdges();
  assert.deepEqual(game.serialize().state,save.state);
  await game.deserialize(arrival);
  await go('e',highway,30);await go('w',flat,20);
  assert.deepEqual(game.currentRoom().exits(game.state).ne,{to:highway,walkTurns:30,canRun:true,text:'You walk for several minutes.\n\n你走了几分钟。'});
  await game.deserialize(game.serialize());
  await go('ne',highway,30);
  assert.equal(roadrunnerView(game.state).birdRoom,highway);
});
