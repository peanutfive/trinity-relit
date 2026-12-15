import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {southwestDesertOrigin} from '../tower-west-story.js';
import {SOUTHERN_DESERT as sand,DESERT_CROSSROADS as crossroads,SOUTHWEST_ROAD as highway,southernDesertOrigin} from '../south-desert-story.js';

const flank='sw_of_tower',west='west_of_tower',north='tower_southwest_desert';
async function start(){
  const session=createPrologueSession(),lines=[];
  session.ui.text=text=>lines.push(text);
  await session.transitionChapter({to:'islet',roomCandidates:['islet']});
  session.state.setFlag('river_ferry_crossed');setShadowSymbol(session.state,7);
  session.state.wear('watch');session.state.take('spade');
  async function go(input,room,turns=1){
    const before=session.state.turns;lines.length=0;
    await session.processInput(input);
    assert.equal(session.state.room,room,input);
    assert.equal(session.state.turns-before,turns,input);
    assert.ok(!session.state.dead,input);
    return lines.join('\n');
  }
  await go('enter door','shack');await go('w','tower_platform');
  await go('d','tower_landing');await go('d','base_of_tower');
  return {session,go};
}

test('南面荒地在道路上走一拍到路口，按来向绕行三十拍也能到同一路口',async()=>{
  const {session,go}=await start();
  await go('sw',flank,20);await go('w',sand,20);
  assert.equal(southernDesertOrigin(session.state),flank);
  assert.match(await go('examine dirt road',sand),/dirt road leads southeast/);
  assert.match(await go('look southeast',sand),/see the dirt road that way/);
  assert.match(await go('朝西北看',sand),/see the desert that way/);
  assert.match(await go('examine paved road',sand,0),/can't see any paved road/);
  const firstVisit=session.serialize();
  await go('e',flank,30);
  await session.deserialize(firstVisit);
  const clock=desertClockView(session.state).seconds;
  const short=await go('se',crossroads);
  assert.doesNotMatch(short,/for several minutes|across the desert/);
  assert.match(short,/straight northeast\/southwest line/);
  assert.equal(desertClockView(session.state).seconds,clock+15);
  const crossing=session.serialize();
  for(const back of ['n','w','nw']){
    await session.deserialize(crossing);
    await go(back,sand,20);
    assert.equal(southernDesertOrigin(session.state),crossroads);
    await session.deserialize(session.serialize());
    const loop=session.serialize();
    for(const dir of ['e','s']){
      await session.deserialize(loop);await go(dir,crossroads,30);
      assert.equal(desertClockView(session.state).seconds,clock+765);
      assert.ok(session.state.has('spade')&&roadrunnerView(session.state).visible);
    }
    await session.deserialize(loop);await go('se',crossroads);
    assert.equal(desertClockView(session.state).seconds,clock+330);
  }
  assert.ok(!session.state.visited.has('crossroads'));
});

test('两片荒地之间来回会清除之前的返程记忆，拒绝方向共享免费文案序列',async()=>{
  const {session,go}=await start();
  await go('sw',flank,20);await go('nw',north,20);
  assert.equal(southwestDesertOrigin(session.state),flank);
  assert.match(await go('w',north,0),/nothing but trackless/i);
  await go('s',sand,30);
  assert.equal(southernDesertOrigin(session.state),null);
  const exits=session.currentRoom().exits(session.state);
  assert.deepEqual(exits.e.possibleTargets,[highway,flank]);
  assert.deepEqual(exits.s.possibleTargets,['crossroads_southern_desert',crossroads]);
  assert.match(await go('nw',sand,0),/Nothing but trackless desert lies that way/);
  await session.deserialize(session.serialize());
  await go('n',north,30);
  assert.equal(southwestDesertOrigin(session.state),null);
  assert.deepEqual(session.currentRoom().exits(session.state).se.possibleTargets,[west,flank]);
  assert.match(await go('sw',north,0),/Little else but desert/);
});

test('十字路口可辨认不同道路，未明确哪条路的提问不耗一拍',async()=>{
  const {session,go}=await start();
  await go('w',west,20);await go('sw',sand,20);
  assert.equal(southernDesertOrigin(session.state),west);
  assert.deepEqual(session.currentRoom().exits(session.state).e.possibleTargets,[highway,flank]);
  const southernSave=session.serialize();
  await go('ne',west,30);await session.deserialize(southernSave);
  await go('se',crossroads);
  assert.match(await go('examine road',crossroads,0),/Which road do you mean/);
  assert.match(await go('dirt road',crossroads),/dirt road leads northwest/);
  assert.match(await go('examine paved road',crossroads,0),/Which paved road/);
  assert.match(await go('southeast road',crossroads),/road bends southeast/);
  assert.match(await go('观察西南公路',crossroads),/northeast towards the tower/);
  assert.match(await go('examine lines',crossroads),/instrument lines/);
  assert.match(await go('look ne',crossroads),/see the southwest road/);
  assert.match(await go('look northwest',crossroads),/see the desert that way/);
  assert.match(await go('examine northeast road',crossroads,0),/any northeast road/);
  assert.match(await go('out',crossroads,0),/already outside/);
});

test('铺面公路在塔西南和十字路口间正反各走五分钟，沿路的远塔和公路各有方向',async()=>{
  const {session,go}=await start();
  await go('sw',flank,20);
  const before=desertClockView(session.state).seconds;
  assert.match(await go('sw',highway,20),/faint outline on the northeast horizon/);
  assert.ok(roadrunnerView(session.state).visible);
  const branches=session.currentRoom().exits(session.state);
  for(const direction of ['e','se','s'])assert.equal(branches[direction].to,'highway_western_desert');
  assert.match(await go('look ne',highway),/see the tower that way/);
  assert.match(await go('look sw',highway),/see the southwest road that way/);
  assert.match(await go('examine paved road',highway),/northeast towards the tower/);
  assert.match(await go('examine lines',highway),/instrument lines/);
  assert.match(await go('examine dirt trail',highway,0),/can't see any dirt trail/);
  await go('sw',crossroads,20);await session.deserialize(session.serialize());
  await go('ne',highway,20);await go('ne',flank,20);
  assert.equal(desertClockView(session.state).seconds,before+1200+60);
  assert.ok(session.state.has('spade')&&roadrunnerView(session.state).visible);
  assert.ok(!session.state.visited.has('paved_road_1'));
});

test('离开西南公路踏入荒地，东、东南、南三个方向都按真实来路走三十拍',async()=>{
  const {session,go}=await start();
  await go('sw',flank,20);await go('sw',highway,20);
  const roadSave=session.serialize();
  for(const leave of ['n','w','nw']){
    await session.deserialize(roadSave);await go(leave,sand,20);
    assert.equal(southernDesertOrigin(session.state),highway);
    const sandSave=session.serialize();
    for(const dir of ['e','se','s']){
      await session.deserialize(sandSave);await go(dir,highway,30);
      assert.ok(!session.state.visited.has(crossroads));
    }
  }
});

test('从西南荒漠或塔西进南面荒地，向东实走才能在西南公路与塔西南之间定向',async()=>{
  const {departingRanchRoad}=await import('../ranch-road-time.js');
  for(const from of [west,north]){
    const {session,go}=await start();
    if(from===west){await go('w',west,20);await go('sw',sand,20);}
    else{await go('sw',flank,20);await go('nw',north,20);await go('s',sand,30);}
    const saved=session.serialize();
    for(const [draw,expected] of [[0,highway],[.99,flank]]){
      await session.deserialize(saved);
      const leg=departingRanchRoad(session.state,session.currentRoom(),'e',()=>draw);
      assert.equal(leg.to,expected);assert.equal(leg.turns,30);
      assert.deepEqual(session.serialize().state,saved.state);
    }
    const before=session.state.turns;
    await session.processInput('e');
    assert.ok([highway,flank].includes(session.state.room));assert.equal(session.state.turns-before,30);
    assert.ok(!session.state.dead);
  }
});
