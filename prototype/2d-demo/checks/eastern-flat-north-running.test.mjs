import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {desertClockView} from '../desert-clock.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {canRunRanchDirection} from '../ranch-running.js';
import {roadrunnerView} from '../roadrunner-story.js';
const flat='highway_eastern_desert',crater='shallow_crater',nw='nw_ranch',sw='sw_ranch',se='se_ranch';
const generalNorth=[crater,sw],generalNortheast=[nw,sw];
const approaches=[
  ['south_of_tower',['s'],'se',generalNorth,generalNortheast],
  ['tower_south_highway',['s','s'],'e',generalNorth,generalNortheast],
  ['tower_far_south_highway',['s','s','s'],'ne',generalNorth,generalNortheast],
  ['southern_dirt_road',['run se','run s','run s'],'run n',generalNorth,generalNortheast],
  ['southern_foothills',['run se','run s','run se'],'run w',generalNorth,generalNortheast],
  [crater,['run se'],'run s',[crater],[crater]],
  [nw,['run se','run se'],'run w',generalNorth,[nw]],
  [sw,['run se','run se','run s'],'run sw',[sw],[sw]],
  [se,['run se','run se','run s','run e'],'run sw',generalNorth,[se]],
];
const returnDir={shallow_crater:'s',sw_ranch:'nw',nw_ranch:'sw',se_ranch:'sw'};
async function atTower(){
  const game=createPrologueSession();
  await game.transitionChapter({to:'islet',roomCandidates:['islet']});
  game.state.setFlag('river_ferry_crossed');setShadowSymbol(game.state,7);
  game.state.take('spade');game.state.wear('watch');
  for(const cmd of ['enter door','w','d','d'])await game.processInput(cmd);
  return game;
}
async function restore(save){
  const game=createPrologueSession();await game.deserialize(save);return game;
}
async function go(game,cmd,target,cost){
  const before=game.state.turns,clock=desertClockView(game.state).seconds;
  await game.processInput(cmd);
  assert.equal(game.state.room,target,cmd);assert.equal(game.state.dead,false);
  assert.equal(game.state.turns-before,cost);
  assert.equal(desertClockView(game.state).seconds-clock,cost*15);
  assert.ok(game.state.has('spade') && game.state.wearing('watch'));
  assert.equal(roadrunnerView(game.state).birdRoom,target);
}
for(const [origin,commands,entry,north,northeast] of approaches){
  test(origin+' 来向北及东北的完整去处、走跑耗时和返程',async t=>{
    const game=await atTower(),draw=t.mock.method(Math,'random',()=>0);
    for(const cmd of commands)await game.processInput(cmd);
    assert.equal(game.state.room,origin);await game.processInput(entry);
    assert.equal(game.state.room,flat);
    const start=game.serialize();
    for(const [dir,targets] of [['n',north],['ne',northeast]]){
      const count=draw.mock.callCount(),route=game.currentRoom().exits(game.state)[dir];
      assert.deepEqual(route.possibleTargets || [route.to],targets);
      assert.ok(canRunRanchDirection(game.state,game.currentRoom(),dir));
      assert.equal(draw.mock.callCount(),count);
      assert.deepEqual(game.serialize().state,start.state);
      for(const [index,target] of targets.entries()){
        for(const running of [false,true]){
          const active=await restore(start);
          draw.mock.mockImplementation(()=>index*0.99);
          await go(active,(running?'run ':'')+dir,target,running?20:30);
          assert.equal(active.state.chapter,target===crater?'desert':'ranch');
          if(running)await go(active,'run '+returnDir[target],flat,10);
        }
      }
    }
  });
}
test('来路缺失或损坏的旧荒地档保留步行，按住跑步不会触发两向随机',async t=>{
  const game=await atTower();await game.processInput('s');await game.processInput('se');
  const start=game.serialize();
  const draw=t.mock.method(Math,'random',()=>0);
  for(const value of [undefined,0,-1,999]){
    const older=structuredClone(start);
    if(value===undefined)delete older.state.counters.eastern_highway_desert_origin;
    else older.state.counters.eastern_highway_desert_origin=value;
    const active=await restore(older);const original=active.serialize().state,count=draw.mock.callCount();
    for(const dir of ['n','ne']){
      assert.equal(canRunRanchDirection(active.state,active.currentRoom(),dir),false);
      await active.processInput('run '+dir);
    }
    assert.equal(draw.mock.callCount(),count);
    assert.deepEqual(active.serialize().state,original);
    await go(active,'n',crater,30);
  }
});
test('北与东北跑步在截止等号抵达，迟一拍仍在荒地',async t=>{
  const game=await atTower();await game.processInput('s');await game.processInput('se');
  const draw=t.mock.method(Math,'random',()=>0);
  while(desertClockView(game.state).seconds<5*3600+25*60)await game.processInput('look');
  const exact=game.serialize();
  for(const [dir,roll,target] of [['n',0,crater],['n',0.99,sw],['ne',0,nw],['ne',0.99,sw]]){
    draw.mock.mockImplementation(()=>roll);
    const onTime=await restore(exact);await onTime.processInput('run '+dir);
    assert.equal(onTime.state.room,target);assert.ok(onTime.state.dead);
    const late=await restore(exact);await late.processInput('look');await late.processInput('run '+dir);
    assert.ok(late.state.dead);assert.equal(late.state.room,flat);assert.equal(late.state.chapter,'desert');
  }
});
