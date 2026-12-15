import test from 'node:test';
import assert from 'node:assert/strict';
import {desertClockView} from '../desert-clock.js';
import {atTower,restore,go} from './desert-road-fixture.mjs';

const flat='tower_southwest_desert',sand='tower_southern_desert';
const west='west_of_tower',flank='sw_of_tower',northwest='nw_of_tower',road='tower_nw_road',outer='tower_outer_road';
const inputs=[
  [west,['run w'],['w','nw'],[road,northwest],[west],[west]],
  [flank,['run sw'],['nw'],[road,northwest],[northwest,road],[flank]],
  [northwest,['nw'],['w','sw'],[northwest],[northwest],[west,flank]],
  [road,['nw','nw'],['s','sw','w'],[road],[road],[west,flank]],
  [outer,['nw','nw','nw'],['s','sw'],[outer],[northwest,road],[west,flank]],
  [sand,['run w','run sw'],['n'],[road,northwest],[northwest,road],[west,flank]],
];
for(const [origin,approach,entries,ne,e,se] of inputs){
  test(origin+'进入西南荒漠后，三个方向的步行、赶路与读档均保留原版目的地',async t=>{
    const game=await atTower(),draw=t.mock.method(Math,'random',()=>0);
    for(const cmd of approach)await game.processInput(cmd);
    assert.equal(game.state.room,origin);const start=game.serialize();
    const cost=origin===sand?30:20;
    for(const enter of entries){
      const active=await restore(start);
      await go(active,enter,flat,cost);await active.deserialize(start);
      await go(active,'run '+enter,flat,cost-10);
      const saved=active.serialize();
      for(const [dir,targets] of [['ne',ne],['e',e],['se',se]]){
        const count=draw.mock.callCount(),exit=active.currentRoom().exits(active.state)[dir];
        assert.deepEqual(exit.possibleTargets??[exit.to],targets);assert.equal(draw.mock.callCount(),count);
        for(const [index,target] of targets.entries()){
          for(const [mode,turns] of [['',30],['run ',20]]){
            const branch=await restore(saved);draw.mock.mockImplementation(()=>index*0.99);
            await go(branch,mode+dir,target,turns);
          }
        }
      }
    }
  });
}
test('旧荒漠存档缺来向仍可步行；赶路过时限不会写入目的地',async t=>{
  const game=await atTower();t.mock.method(Math,'random',()=>0);
  await go(game,'run w',west,10);await go(game,'run w',flat,10);
  const old=game.serialize();delete old.state.counters.southwest_desert_origin;
  const legacy=await restore(old);
  await go(legacy,'run se',flat,0);await go(legacy,'se',west,30);
  while(desertClockView(game.state).seconds<5*3600+25*60+15)await game.processInput('look');
  const remembered=game.state.counters.southwest_desert_origin;
  await game.processInput('run ne');assert.equal(game.state.room,flat);assert.ok(game.state.dead);
  assert.equal(game.state.counters.southwest_desert_origin,remembered);
  assert.equal(game.state.visited.has(road),false);
});
