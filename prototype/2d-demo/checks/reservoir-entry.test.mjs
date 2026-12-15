import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,retrieveGlasses,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {bankChoices} from '../reservoir-entry.js';
import {getHotspots} from '../interaction-catalog.js';
import {isBlocked,findPath} from '../world.js';
import {SCENES} from '../scene-manifest.js';

const bank='south_reservoir',edge='edge_reservoir',pool='reservoir',front='front_yard';
async function act(g,cmd,target=g.state.room,cost=1){
  const start=g.state.turns,clock=desertClockView(g.state).seconds,score=g.state.score;
  const lines=[];g.ui.text=t=>lines.push(t);
  await g.processInput(cmd);
  assert.equal(g.state.room,target,cmd);
  assert.equal(g.state.turns-start,cost,cmd);
  assert.equal(desertClockView(g.state).seconds-clock,cost*15,cmd);
  assert.equal(g.state.score,score);
  assert.equal(g.state.dead,false);
  return lines.join(' ');
}
async function arrive(){
  const g=await atTower();
  for(const cmd of ['run se','run se','run e','s','se'])await g.processInput(cmd);
  assert.equal(g.state.room,bank);
  assert.ok(!g.state.visited.has(edge)&&!g.state.visited.has(pool));
  return g;
}
test('初访南岸可一拍登阶入水，包含池沿的首次观察，存读后可上岸',async()=>{
  let g=await arrive();
  const inventory=g.state.inventoryList().map(item=>item.id);
  const reply=await act(g,'jump in water',pool);
  assert.match(reply,/climb the stairway[^]*edge of a big concrete[^]*SPLASH![^]*treading water/);
  g=await restore(g.serialize());
  assert.ok(g.state.visited.has(edge)&&g.state.visited.has(pool));
  assert.equal(roadrunnerView(g.state).birdRoom,bank);
  assert.deepEqual(g.state.inventoryList().map(item=>item.id),inventory);
  await act(g,'out',edge);await act(g,'d',bank);
  assert.doesNotMatch(await act(g,'跳入水中',pool),/edge of a big concrete/);
});
test('从南岸走上台阶并停步与直接跳入是不同的操作，池沿能伸手碰水',async()=>{
  const save=(await arrive()).serialize();
  for(const first of ['enter water','enter reservoir','climb up reservoir','走上台阶']){
    const g=await restore(save);
    assert.match(await act(g,'swim'),/no place/);
    assert.match(await act(g,'touch water'),/standing/);
    assert.doesNotMatch(await act(g,first,edge),/SPLASH/);
    assert.match(await act(g,'摸池水'),/nothing but water/);
    assert.match(await act(g,'drink water'),/clean/);
    const top=g.serialize();
    for(const cmd of ['swim','跳进池水','enter water','climb reservoir','n','in'])
      assert.match(await act(await restore(top),cmd,pool),/SPLASH/);
  }
});
test('持镜游泳、下潜再上岸，闭笼与随身物品沿用原落水规则',async()=>{
  const g=await retrieveGlasses(),s=g.state;
  s.take('cage');s.placeItem('lemming','cage');s.setFlag('cage_has_lemming');s.clearFlag('cottage_cage_open');
  await act(g,'swim in water',pool);
  assert.equal(s.itemAt('dead_lemming'),'cage');assert.ok(s.carrying('cage'));
  for(const [cmd,room] of [['d','underwater'],['u',pool],['out',edge],['d',bank]]){
    await act(g,cmd,room);assert.equal(s.itemAt('binoculars'),'inventory');
    assert.equal(roadrunnerView(s).birdRoom,bank);
  }
});
test('南岸放镜后跳水，存档读回再回到原处取镜',async()=>{
  let g=await retrieveGlasses();
  assert.match(await act(g,'drop binoculars'),/^You drop the pair/);
  await act(g,'jump into the reservoir',pool);
  g=await restore(g.serialize());assert.equal(g.state.itemAt('binoculars'),bank);
  await act(g,'out',edge);await act(g,'d',bank);
  assert.match(await act(g,'look down'),/a roadrunner and a pair of binoculars/);
  assert.match(await act(g,'take binoculars'),/^You take the pair/);
});
test('高池壁四面不能下水，主动攀爬计时，撞墙免费；东南角没有可见水源',async()=>{
  const save=(await retrieveGlasses()).serialize();
  for(const [room,path,dir] of [[front,['nw'],'e'],['ne_ranch',['nw','n'],'se'],['north_reservoir',['nw','ne'],'s'],['under_windmill',['ne'],'w']]){
    const g=await restore(save);
    for(const cmd of path)await g.processInput(cmd);
    assert.equal(g.state.room,room);
    assert.match(await act(g,dir,room,0),/blocks your path/);
    for(const c of ['enter water','climb reservoir','jump in water','swim in water','攀爬池壁'])
      assert.match(await act(g,c),/too high/);
    assert.match(await act(g,'touch water'),/standing/);
    assert.match(await act(g,'listen to water'),/silent/);
    assert.match(await act(g,'drink water'),/clean/);
    assert.equal(bankChoices(g.state,'look at reservoir through binoculars').length,0);
    assert.deepEqual(bankChoices(g.state,'examine reservoir').map(o=>o.command),['touch water','climb reservoir']);
  }
  const g=await restore(save);
  await act(g,'run w','se_ranch',10);
  for(const cmd of ['enter water','listen to water','jump in water','touch water','drink water'])
    assert.match(await act(g,cmd,'se_ranch',0),/referring/);
  assert.match(await act(g,'climb reservoir','se_ranch',0),/see any reservoir/);
  assert.match(await act(g,'swim'),/no place/);
});
test('南岸老存档的走鹃不再叠在远处的风车叶片上',async()=>{
  const g=await retrieveGlasses(),s=g.state;
  s.setCnt('runner_foot_x_'+bank,419);s.setCnt('runner_foot_y_'+bank,84);
  const bird=getHotspots(s).find(o=>o.kind==='companion_bird'),scene=SCENES[bank];
  assert.ok(bird.x>433||bird.x<384||bird.y<66||bird.y>138);
  assert.ok(!isBlocked(scene,bird.x,bird.y)&&findPath(scene,scene.sourceArrivals.under_windmill,bird).length);
});
