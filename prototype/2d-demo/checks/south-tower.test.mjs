import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {buildChapterMap} from '../chapter-map.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {SOUTH_OF_TOWER as south,SOUTH_HIGHWAY as road,FAR_SOUTH_HIGHWAY as junction,CROSSROADS_HIGHWAY as connector} from '../south-tower-story.js';
import {ROADSIDE_SHED as shed} from '../roadside-shed-story.js';

const base='base_of_tower',crater='shallow_crater',legacy='desert_5';
async function atBase(){
  const game=createPrologueSession(),lines=[];
  game.ui.text=line=>lines.push(line);
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=game.state;s.take('spade');s.wear('watch');
  s.setFlag('river_ferry_crossed');setShadowSymbol(s,7);
  async function go(command,room,cost=1){
    lines.length=0;const before=game.state.turns;
    await game.processInput(command);
    assert.equal(game.state.room,room,command);
    assert.equal(game.state.turns-before,cost,command);
    assert.ok(!game.state.dead,command);
    return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');await go('d','tower_landing');await go('d',base);
  return {game,go};
}

async function reopenBeforeCraterRouteTracking(game){
  const save=game.serialize();
  delete save.state.counters.crater_west_route;
  await game.deserialize(save);
}

function westOnMap(game){
  const scenes=Object.fromEntries([legacy,crater,south].map(id=>[id,{chapter:'desert'}]));
  const model=buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'});
  return model.edges.filter(edge=>edge.from===crater&&edge.direction==='w').map(edge=>edge.to);
}

test('从塔脚走南方公路，五条已绘路线双向各走五分钟；观塔、看路及分辨远山各用一拍',async()=>{
  const {game,go}=await atBase();
  await go('s',south,20);
  assert.match(await go('look north',south),/see the tower/);
  assert.match(await go('向南看',south),/see the south road/);
  assert.match(await go('look east',south),/see the desert/);
  assert.match(await go('examine road',south),/north towards the tower/);
  assert.match(await go('examine mountains',south),/eastern horizon/);
  assert.match(await go('examine crater',south,0),/can't see any crater/);
  const road=game.serialize();
  for(const [direction,destination,back] of [
    ['n',base,'s'],['ne','east_of_tower','sw'],['e',crater,'w'],['w','sw_of_tower','e'],['nw','west_of_tower','se'],
  ]){
    await game.deserialize(road);const before=desertClockView(game.state).seconds;
    await go(direction,destination,20);
    await game.deserialize(game.serialize());
    await go(back,south,20);
    assert.equal(desertClockView(game.state).seconds,before+600);
    assert.ok(game.state.has('spade')&&roadrunnerView(game.state).visible);
  }
});

test('老浅坑存档沿旧西路往返，经正式地点再进入浅坑后走原版塔南；手持物与地图均可恢复',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  assert.equal(game.state.cnt('crater_west_route'),2);
  await go('w',legacy);await go('e',crater);
  assert.equal(game.state.cnt('crater_west_route'),2);
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[legacy]);
  await go('nw',base,20);
  assert.equal(game.state.cnt('crater_west_route'),1);
  assert.deepEqual(westOnMap(game),[]); // The newly valid tower-side destination is still undiscovered.
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[]);
  await go('se',crater,20);
  assert.equal(game.state.cnt('crater_west_route'),1);
  await go('w',south,20);await go('e',crater,20);
  await game.deserialize(game.serialize());
  assert.deepEqual(westOnMap(game),[south]);
  assert.ok(game.state.has('spade')&&game.state.wearing('watch'));
});

test('旧塔脚存档查看浅坑地图不套用旧西路，之后正常抵达与图中方向一致',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);await reopenBeforeCraterRouteTracking(game);await go('e','desert_6');await go('w',crater);await go('w',legacy);
  await go('e',crater);await go('nw',base,20);
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  assert.equal(game.state.counters.crater_west_route,undefined);
  assert.deepEqual(westOnMap(game),[]); // Only the old west-side room was visited.
  await go('se',crater,20);await go('w',south,20);
  assert.deepEqual(westOnMap(game),[south]);
});

test('在旧东侧沙地保存后西行能接续旧西路，旧版浅坑档未探索的目的地继续隐藏',async()=>{
  const {game,go}=await atBase();
  await go('se',crater,20);await reopenBeforeCraterRouteTracking(game);await go('e','desert_6');
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);
  await go('w',crater);
  assert.deepEqual(westOnMap(game),[]);
  await go('w',legacy);
  assert.equal(game.state.cnt('crater_west_route'),2);
  assert.deepEqual(westOnMap(game),[legacy]);
  await game.deserialize(game.serialize());
  await go('e',crater);assert.deepEqual(westOnMap(game),[legacy]);
});

test('从塔南沿公路走两段，直路和岔口用不同路标辨向，保存后携铲与走鹃原路折返',async()=>{
  const {game,go}=await atBase();
  await go('s',south,20);
  const start=desertClockView(game.state).seconds;
  assert.match(await go('s',road,20),/straight and level/);
  assert.equal(roadrunnerView(game.state).birdRoom,road);
  assert.match(await go('向北看',road),/see the tower/);
  assert.match(await go('look south',road),/see the south road/);
  assert.match(await go('examine road',road),/north towards the tower/);
  assert.match(await go('examine dirt trail',road,0),/can't see any dirt trail/);
  assert.match(await go('examine northwest road',road,0),/can't see any northwest road/);
  await game.deserialize(game.serialize());
  assert.match(await go('s',junction,20),/dirt trail wanders off to the southeast/);
  assert.equal(roadrunnerView(game.state).birdRoom,junction);
  const fork=game.serialize();
  for(const [command,pattern] of [
    ['look north',/see the south road/],['朝南看',/see the south road/],
    ['look northwest',/see the dirt road/],['向东南看',/see the dirt road/],['look east',/see the desert/],
    ['examine road',/curves northwest/],['examine northwest road',/curves northwest/],
    ['examine south road',/north towards the tower/],['examine trail',/leads southeast/],
    ['examine tower',/gray finger/],['examine mountains',/eastern horizon/],['examine poles',/instrument lines/],
  ])assert.match(await go(command,junction),pattern);
  assert.match(await go('examine southeast road',junction,0),/can't see any southeast road/);
  assert.match(await go('examine foothills',junction,0),/can't see any foothills/);
  await game.deserialize(fork);
  await go('n',road,20);await go('n',south,20);
  assert.equal(desertClockView(game.state).seconds,start+83*15);
  assert.ok(game.state.has('spade')&&game.state.wearing('watch')&&roadrunnerView(game.state).visible);
});

test('弯向西北的公路连接南部岔口和原有十字路口，可从两条正常塔区路线实走并读档折返',async()=>{
  const crossroads='tower_desert_crossroads';
  for(const fromSouth of [true,false]){
    const {game,go}=await atBase();
    if(fromSouth){
      await go('s',south,20);await go('s',road,20);await go('s',junction,20);
    }else{
      await go('sw','sw_of_tower',20);await go('sw','tower_southwest_road',20);await go('sw',crossroads,20);
    }
    const origin=fromSouth?junction:crossroads,direction=fromSouth?'nw':'se';
    const before=desertClockView(game.state).seconds;
    assert.match(await go(direction,connector,20),/southeast and northwest/);
    const saved=game.serialize();
    assert.match(await go('向西北看',connector),/see the paved road/);
    assert.match(await go('look southeast',connector),/see the paved road/);
    assert.match(await go('look north',connector),/see the desert/);
    assert.match(await go('examine road',connector),/southeast and northwest/);
    assert.match(await go('examine tower',connector),/gray finger/);
    assert.match(await go('examine mountains',connector),/eastern horizon/);
    assert.match(await go('examine lines',connector,0),/can't see any lines/);
    assert.match(await go('examine dirt road',connector,0),/can't see any dirt road/);
    await game.deserialize(saved);
    assert.equal(roadrunnerView(game.state).birdRoom,connector);
    assert.ok(game.state.has('spade'));
    await go(fromSouth?'se':'nw',origin,20);
    assert.equal(desertClockView(game.state).seconds,before+600);
    await game.deserialize(saved);
    await go(direction,fromSouth?crossroads:junction,20);
    assert.equal(desertClockView(game.state).seconds,before+600);
  }
});

test('沿公路步行到储物棚后区分棚屋与环境声，存档后从北边返回岔口',async()=>{
  const {game,go}=await atBase();
  await go('s',south,20);await go('s',road,20);await go('s',junction,20);
  const before=desertClockView(game.state).seconds;
  assert.match(await go('s',shed,20),/Muted voices and crackling radios/);
  assert.equal(game.currentRoom().cn,'储物棚后方');
  assert.equal(roadrunnerView(game.state).birdRoom,shed);
  assert.match(await go('examine shed',shed),/nondescript metal structure/);
  assert.match(await go('听听四周',shed),/mutter of idling engines/);
  assert.match(await go('listen to shed',shed),/shed is silent/);
  assert.match(await go('listen to voices',shed,0),/can't hear that here/);
  await game.deserialize(game.serialize());
  assert.match(await go('listen',shed),/idling engines/);
  assert.match(await go('向北看',shed),/south road/);
  assert.match(await go('examine mountains',shed),/eastern horizon/);
  assert.match(await go('examine road',shed),/north towards the tower/);
  assert.match(await go('examine horizon',shed),/Little can be seen/);
  assert.match(await go('examine lines',shed),/instrument lines/);
  assert.deepEqual(Object.keys(game.currentRoom().exits(game.state)),['n','ne','e','se','s','sw','w','nw']);
  assert.ok(!game.state.visited.has('behind_shed'));
  await go('n',junction,20);
  assert.equal(desertClockView(game.state).seconds,before+49*15);
  assert.ok(game.state.has('spade')&&roadrunnerView(game.state).visible);
});

test('五点二十五分从棚后北返刚好到达，晚一拍则赶不到岔口',async()=>{
  const {game,go}=await atBase();
  await go('s',south,20);await go('s',road,20);await go('s',junction,20);await go('s',shed,20);
  const boundary=(5*60+25)*60;
  while(desertClockView(game.state).seconds<boundary)await go('listen',shed);
  assert.equal(desertClockView(game.state).seconds,boundary);
  const saved=game.serialize();
  for(const alreadyLate of [false,true]){
    await game.deserialize(saved);
    if(alreadyLate)await go('listen',shed);
    await game.processInput('n');
    assert.ok(game.state.dead);
    assert.equal(game.state.room,alreadyLate?shed:junction);
  }
});

test('浅坑两条南路均进同一片东侧荒地，来自浅坑才可沿北或东北返回，旧西路在实际换区后恢复塔南',async()=>{
  const {game,go}=await atBase(),flat='highway_eastern_desert';
  await go('se',crater,20);
  const fresh=game.serialize(),clock=desertClockView(game.state).seconds;
  for(const leave of ['s','sw']){
    await game.deserialize(fresh);
    assert.match(await go(leave,flat,20),/You walk for several minutes/);
    const sand=game.serialize();
    const scenes=Object.fromEntries([crater,flat].map(id=>[id,{chapter:'desert'}]));
    const map=buildChapterMap({state:game.state,rooms:DESERT_ROOMS,scenes,chapter:'desert'});
    assert.deepEqual(map.edges.filter(edge=>edge.from===flat&&edge.to===crater).map(edge=>edge.direction),['n','ne']);
    assert.deepEqual(game.serialize().state,sand.state);
    for(const back of ['n','ne']){
      await game.deserialize(sand);
      assert.match(await go(back,crater,30),/You trudge for several minutes/);
      assert.equal(desertClockView(game.state).seconds,clock+750);
      assert.equal(game.currentRoom().exits(game.state).w.to,south);
      assert.ok(game.state.has('spade'));assert.equal(roadrunnerView(game.state).birdRoom,crater);
    }
  }
  await game.deserialize(fresh);await reopenBeforeCraterRouteTracking(game);await go('e','desert_6');await go('w',crater);
  const old=game.serialize();delete old.state.counters.crater_west_route;
  await game.deserialize(old);assert.equal(game.currentRoom().exits(game.state).w,legacy);
  await go('s',flat,20);await game.deserialize(game.serialize());await go('ne',crater,30);
  assert.equal(game.currentRoom().exits(game.state).w.to,south);
  await go('w',south,20);await go('se',flat,20);
  const next=game.currentRoom().exits(game.state);
  assert.deepEqual(next.n.possibleTargets,[crater,'sw_ranch']);assert.deepEqual(next.ne.possibleTargets,['nw_ranch','sw_ranch']);
  assert.deepEqual(next.sw.possibleTargets,['tower_far_south_highway','tower_south_highway']);
});
