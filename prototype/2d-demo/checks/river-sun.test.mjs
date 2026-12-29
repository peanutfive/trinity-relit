import assert from 'node:assert/strict';
import test from 'node:test';
import {SCENES} from '../scene-manifest.js';
import {isBlocked,findPath} from '../world.js';
import {getIsletHotspots} from '../islet-actions.js';
import {pointerTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {createPrologueSession} from '../engine-adapter.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';
import {ferryView} from '../ferry-state.js';
import {solarPosition,reflectedSun,sunPage,untilDusk} from '../river-sun.js';
import {solarFrame} from '../river-sun-art.js';

async function shores(save){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),location(){},inventory(){},userInput(){}}});
  if(save)await game.deserialize(structuredClone(save));
  const s=game.state;
  async function input(cmd){
    lines.length=0;
    await game.processInput(cmd);
    return lines.join('\n\n');
  }
  if(!save){
    await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
    await input('u');s.take('gnomon');await installCarriedGnomon(game);
    s.take('silver_coin');s.wear('shroud');
    for(const cmd of ['turn ring to sixth symbol','d','se'])await input(cmd);
    for(let n=0;n<12&&!ferryView(s).docked;n++)await input('look');
    await input('enter dory');await input('give silver coin to oarsman');
    assert.equal(s.room,'sand_bar');
  }
  return {s,input,save:()=>game.serialize()};
}
test('每个水上倒影都在沙地外，从登岸地点沿画出来的路能走到观察点',async()=>{
  const {s,input}=await shores();
  for(const room of ['sand_bar','islet']){
    if(room==='islet')await input('s');
    assert.equal(s.room,room);
    const scene=SCENES[room];
    for(const flip of [false,true]){
      s.flipped=flip;
      for(const [first,last,direction] of [[0,38,0],[39,64,1],[65,103,2],[104,129,3],[130,168,4]]){
        for(const n of [first,last]){
          s.setCnt('vertex_shadow_tick',n);
          assert.equal(solarPosition(s),flip?4-direction:direction);
          const spot=reflectedSun(s);
          assert.ok(!isBlocked(scene,spot.x,spot.y));
          assert.ok(isBlocked(scene,...spot.faceAt));
          assert.ok(findPath(scene,scene.spawn,spot).length);
          const o=pointerTarget(getIsletHotspots(s),spot.pointerShape,{padding:10});
          assert.equal(resolveInteraction(s,o),'examine sun');
        }
      }
    }
  }
});
test('看太阳先读旧方位，岛上影尖南隐后才换天。两岸共用一次初见，反向只颠倒东西',async()=>{
  for(const flip of [true,false]){
    const {s,input,save}=await shores();
    await input('s');s.flipped=flip;
    s.setCnt('vertex_shadow_tick',168);
    assert.equal(untilDusk(s),1);
    const turn=s.turns;
    const first=await input('examine sun');
    assert.match(first,flip?/东边.*消失在南方.*东边的地平线.*西边的太阳升起/s:
      /西边.*消失在南方.*西边的地平线.*东边的太阳升起/s);
    const stages=first.split(/\n\n/).map(t=>sunPage(s,t)).filter(k=>k!==-1);
    assert.ok(s.hasFlag('twin_suns_seen'));
    assert.equal(s.turns,turn+1);assert.equal(untilDusk(s),169);
    const g=await shores(save());
    assert.match(await g.input('观察太阳'),flip?/西边/:/东边/);
    g.s.setCnt('vertex_shadow_tick',168);
    const again=await g.input('n');
    assert.doesNotMatch(again,/消失在南方|暮色渐浓/);
    assert.match(again,flip?/东边.*镜像.*西方/:/西边.*镜像.*东方/);
    assert.equal(untilDusk(g.s),169);
    assert.deepEqual(stages,[0,0,1,1,2,2,3,3,4,4]);
  }
});
test('先遇到渡船就提前停止等待，下一次停在东升的第一拍，固定指针不赶时间',async()=>{
  const {s,input}=await shores();
  s.setCnt('vertex_shadow_tick',166);s.setCnt('river_ferry_phase',6);
  const t=s.turns;
  await input('wait');assert.equal(s.turns,t+1);
  assert.equal(untilDusk(s),2);
  assert.match(await input('wait'),/船.*$/s);
  assert.equal(s.turns,t+2);
  assert.match(await input('wait'),/又一轮太阳/);
  assert.equal(s.turns,t+3);
  s.setCnt('vertex_shadow_tick',167);s.setCnt('river_ferry_phase',0);
  assert.match(await input('wait'),/镜像/);
  assert.equal(s.turns,t+5);
  s.clearFlag('vertex_lever_up');s.setCnt('vertex_shadow_tick',168);
  assert.equal(untilDusk(s),Infinity);
  for(let i=0;i<5;i++)assert.doesNotMatch(await input('wait'),/镜像/);
  assert.equal(s.cnt('vertex_shadow_tick'),168);
});
test('关掉动态仍能看清双日截于地平线，东方与西方分别对应升落',()=>{
  for(const flip of [false,true]){
    const pose=solarFrame(3,15,flip,true);
    assert.equal(pose.rising.y,pose.falling.y);
    assert.equal(pose.rising.x<pose.falling.x,flip);
    assert.deepEqual(solarFrame(3,0,flip,true),pose);
    for(const phase of [4,5]){
      const last=solarFrame(phase,3,flip);
      assert.ok(last.rising.power>.99&&last.falling.power===0);
    }
  }
});
