import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {canRunRanchDirection} from '../ranch-running.js';
import {tracklessDesertRefusal} from '../south-desert-story.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {roomArrival} from '../arrivals.js';
import {exitDistance} from '../world.js';

const flat='tower_eastern_desert';
const approaches=[
  ['north_of_tower',['n'],['n','nw'],['s','se'],4],
  ['ne_of_tower',['ne'],['nw'],['se'],5],
  ['nw_of_tower',['nw'],['n','ne'],['s','sw'],3],
  ['tower_nw_road',['nw','nw'],['n','ne','e'],['s','sw','w'],2],
  ['tower_outer_road',['nw','nw','nw'],['ne','e'],['sw','w'],1],
];

for(const [origin,path,entries,returns,number] of approaches){
  test(origin+' 至东侧荒地的每条固定来路均可步行或赶路，重读后仍回到原处',async()=>{
    const game=await atTower();
    for(const step of path)await game.processInput('run '+step);
    assert.equal(game.state.room,origin);
    const start=game.serialize();
    for(const entry of entries)for(const [pace,cost] of [['walk ',20],['run ',10]]){
      const copy=await restore(start);
      await go(copy,pace+entry,flat,cost);
      assert.equal(copy.state.cnt('eastern_desert_origin'),number);
      const saved=copy.serialize();
      for(const back of returns){
        const branch=await restore(saved);
        await go(branch,pace+back,origin,cost+10);
        const exits=sceneExits(origin,branch.state,branch.rooms).filter(e=>!e.interactionOnly);
        const landing=roomArrival(SCENES[origin],{fromRoom:flat,direction:back,exits});
        const nearest=exits.sort((a,b)=>exitDistance(a,landing)-exitDistance(b,landing))[0];
        assert.ok(landing.matched);
        assert.equal(nearest.dir,landing.entrance,origin+' '+back);
        assert.ok(exitDistance(nearest,landing)<55);
        if(number<=2)await go(branch,'run se',number===1?'tower_nw_road':'nw_of_tower',10);
      }
    }
  });
}

test('荒地试探北面不耗时，提示按次轮换，来向在读档后仍保留',async()=>{
  const game=await atTower();
  await go(game,'run n','north_of_tower',10);
  await go(game,'run n',flat,10);
  for(const pace of ['run ','walk ',''])for(const dir of ['n','ne','nw']){
    const lines=[],message=tracklessDesertRefusal(game.state);
    game.ui.text=text=>lines.push(text);
    await go(game,pace+dir,flat,0);
    assert.ok(lines.includes(message));
    await game.deserialize(game.serialize());
    assert.equal(game.state.cnt('eastern_desert_origin'),4);
  }
  await go(game,'run s','north_of_tower',20);
});

test('来向缺失或损坏时不能把分岔误作固定的公路返程',async()=>{
  const game=await atTower();
  for(const cmd of ['run nw','run nw','run e'])await game.processInput(cmd);
  assert.equal(game.state.room,flat);
  for(const value of [undefined,-1,'2',6]){
    game.state.counters.eastern_desert_origin=value;
    for(const dir of ['se','s','sw','w']){
      const exit=game.currentRoom().exits(game.state)[dir];
      assert.equal(exit.possibleTargets.length,2);
      assert.equal(canRunRanchDirection(game.state,game.currentRoom(),dir),false);
    }
  }
});
