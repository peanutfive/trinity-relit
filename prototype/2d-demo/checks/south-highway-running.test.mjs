import test from 'node:test';
import assert from 'node:assert/strict';
import {desertClockView} from '../desert-clock.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {atTower,restore,go} from './desert-road-fixture.mjs';

const tower='base_of_tower',south='south_of_tower',straight='tower_south_highway';
const fork='tower_far_south_highway',bend='tower_crossroads_highway',crossing='tower_desert_crossroads';
const flat='highway_western_desert',flank='sw_of_tower',road='tower_southwest_road';

test('塔脚沿公路赶到十字路口再折返，十段与原版手表逐段一致',async()=>{
  const game=await atTower();
  // Align the shorter test fixture with the original tower save using ordinary turns.
  for(let i=0;i<8;i++)await game.processInput('look');
  assert.equal(desertClockView(game.state).display,'5:01:30 am');
  for(const [dir,target,time] of [
    ['s',south,'5:04:00'],['s',straight,'5:06:30'],['s',fork,'5:09:00'],
    ['nw',bend,'5:11:30'],['nw',crossing,'5:14:00'],
    ['se',bend,'5:16:30'],['se',fork,'5:19:00'],['n',straight,'5:21:30'],
    ['n',south,'5:24:00'],['n',tower,'5:26:30'],
  ]){
    const walk=await restore(game.serialize());
    await go(walk,dir,target,20);
    await go(game,'run '+dir,target,10);
    assert.equal(desertClockView(game.state).display,time+' am');
  }
});

const approaches=[
  [south,['s'],['sw']], [straight,['s','s'],['sw','w','nw']],
  [bend,['s','s','s','nw'],['n','ne','e']],
  [flank,['sw'],['se','s']], [road,['sw','sw'],['e','se','s']],
  [crossing,['sw','sw','sw'],['e']],
];
for(const [origin,commands,entries] of approaches){
  test(origin+' 赶路进西侧荒地，八方折返沿用步行落点',async t=>{
    const game=await atTower();
    for(const cmd of commands)await game.processInput(cmd);
    assert.equal(game.state.room,origin);
    const start=game.serialize(),draw=t.mock.method(Math,'random',()=>0);
    for(const dir of entries){
      const active=await restore(start);
      await go(active,'run '+dir,flat,10);
      const saved=active.serialize(),count=draw.mock.callCount();
      const exits=active.currentRoom().exits(active.state);
      assert.equal(Object.keys(exits).length,8);
      assert.equal(draw.mock.callCount(),count);
      for(const [back,route] of Object.entries(exits)){
        for(const [index,target] of (route.possibleTargets??[route.to]).entries()){
          const forked=await restore(saved);
          draw.mock.mockImplementation(()=>index*0.99);
          await go(forked,'run '+back,target,20);
        }
      }
    }
  });
}
test('西侧荒地缺少来向的旧档可步行，赶路失败不消耗时间或选择方向',async t=>{
  const game=await atTower();
  await go(game,'s',south,20);
  await go(game,'跑向西南',flat,10);
  const saved=game.serialize();
  delete saved.state.counters.western_highway_desert_origin;
  const older=await restore(saved);
  const draw=t.mock.method(Math,'random',()=>assert.fail('不应抽取目的地'));
  for(const dir of Object.keys(older.currentRoom().exits(older.state))){
    assert.equal(canRunRanchDirection(older.state,older.currentRoom(),dir),false);
    await go(older,'run '+dir,flat,0);
  }
  draw.mock.restore();
  await go(older,'e',straight,30);
});

const sand='tower_southern_desert',west='west_of_tower',northFlat='tower_southwest_desert';
const loops=[
  ['顺时针', ['s','s','s','nw','nw','ne','ne','ne'], [south,straight,fork,bend,crossing,road,flank,tower], '5:21:30'],
  ['逆时针', ['sw','sw','sw','se','se','n','n','n'], [flank,road,crossing,bend,fork,straight,south,tower], '5:21:30'],
  ['东南近路',['sw','w','se','ne','ne','ne'],[flank,sand,crossing,road,flank,tower],'5:14:15'],
  ['塔西土路',['w','s','n','e'],[west,flank,west,tower],'5:11:30'],
  ['两片荒地',['w','sw','n','s','ne','e'],[west,sand,northFlat,sand,west,tower],'5:24:00'],
];
for(const [route,commands,rooms,finish] of loops){
  test(route+'从塔脚全程赶路，读档后逐段复查步行耗时',async()=>{
    const game=await atTower();
    for(let turn=0;turn<8;turn++)await game.processInput('look');
    for(const [i,dir] of commands.entries()){
      const origin=game.state.room,to=rooms[i];
      const shortcut=origin===sand&&dir==='se';
      const cost=shortcut?1:origin===sand||origin===northFlat?30:20;
      const walk=await restore(game.serialize());
      await go(walk,dir,to,cost);
      const lines=[];game.ui.text=text=>lines.push(text);
      await go(game,'run '+dir,to,shortcut?1:cost-10);
      assert.equal(lines.join(' ').includes('You run for a few minutes.'),!shortcut);
    }
    assert.equal(desertClockView(game.state).display,finish+' am');
  });
}

test('从西南公路或十字路口再入南面荒地，东南返程分别走长路或近路',async()=>{
  const game=await atTower();
  await go(game,'run sw',flank,10);await go(game,'run sw',road,10);
  for(const source of [road,crossing]){
    if(source===crossing)await go(game,'run sw',crossing,10);
    for(const dir of ['n','nw','w']){
      const leg=await restore(game.serialize());
      await go(leg,'run '+dir,sand,10);
      const saved=leg.serialize();
      await go(leg,'跑向东南',source,source===road?20:1);
      await go(await restore(saved),'se',source,source===road?30:1);
    }
  }
});

test('南面荒地六种来向北与东北均可赶路，跨沙地后清除旧来向',async t=>{
  t.mock.method(Math,'random',()=>0);
  for(const path of [['sw','w'],['w','sw'],['w','sw','n','s'],['sw','sw','n'],['sw','sw','sw','w'],['sw','w','s','n']]){
    const game=await atTower();
    for(const dir of path)await game.processInput('run '+dir);
    assert.equal(game.state.room,sand);
    const save=game.serialize();
    for(const [dir,target] of [['n',northFlat],['ne',west]]){
      const active=await restore(save);
      await go(active,'run '+dir,target,20);
      if(dir==='n'){
        assert.equal(active.state.counters.southwest_desert_origin,0);
        await go(active,'run s',sand,20);
        assert.equal(active.state.counters.southern_desert_origin,0);
      }
    }
  }
});
