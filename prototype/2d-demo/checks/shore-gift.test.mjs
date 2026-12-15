import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {recordCompanionArrival,settleAfterExchange,rememberCompanionDrops} from '../roadrunner-layout.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {rubyChoices} from '../ranch-bird-offer.js';

const bank='south_reservoir',beak='roadrunner_beak',request='ask roadrunner for ruby',give='give ruby to roadrunner';
async function shore(){
  const g=await atTower();
  g.state.take('splinter');
  for(const cmd of ['take ruby','run se','run se','run e','s','se','run ne','u','take binoculars','d','take ruby','take binoculars','u','out','d'])
    await g.processInput(cmd);
  assert.equal(g.state.room,bank);
  assert.ok(g.state.carrying('ruby')&&g.state.carrying('binoculars'));
  return g;
}
async function play(g,cmd,re,cost=1,to=g.state.room){
  const s=g.state,turns=s.turns,clock=desertClockView(s).seconds,score=s.score,lines=[];
  g.ui.text=t=>lines.push(t);await g.processInput(cmd);
  assert.equal(s.room,to,cmd);assert.equal(s.turns-turns,cost,cmd);
  assert.equal(desertClockView(s).seconds-clock,15*cost,cmd);
  assert.equal(s.score,score);
  assert.match(lines.join(' '),re,cmd);
}
const bird=s=>getHotspots(s).find(o=>o.kind==='companion_bird');
const choice=s=>rubyChoices(s,'examine roadrunner').map(c=>c.command);
test('落水捞回原宝石，手里、鸟喙和地上是同一件；索回免费，拾取和直接拿回各一拍',async()=>{
  let g=await shore(),s=g.state;
  assert.equal(keyboardInteraction(s,bird(s),{heldItem:'ruby'}).command,give);
  assert.deepEqual(choice(s),[]);
  await play(g,request,/glances at the ruby/,0);
  await play(g,give,/snatches the ruby/);
  g=await restore(g.serialize());s=g.state;
  assert.equal(s.itemAt('ruby'),beak);
  assert.equal(keyboardInteraction(s,bird(s)).command,'examine roadrunner');
  assert.deepEqual(choice(s),['examine ruby','take ruby from roadrunner',request]);
  await play(g,'examine roadrunner',/holding a ruby in its beak/);
  await play(g,'examine ruby',/crimson fire/);
  const direct=await restore(g.serialize());
  await play(direct,'take ruby from roadrunner',/take the ruby from the roadrunner/);
  assert.ok(direct.state.carrying('ruby'));
  await play(g,request,/drops the ruby at your feet/,0);
  assert.equal(s.itemAt('ruby'),bank);
  assert.ok(!roadrunnerView(s).rubyInBeak);
  await play(g,'look down',/a ruby and a roadrunner/);
  await play(g,'向走鹃要回红宝石',/picks up the ruby/,0);
  await play(g,give,/not holding a ruby/,0);
  await play(g,'nw',/./,1,'front_yard');
  await play(g,'examine ruby',/see any ruby/,0);
  await play(g,'se',/./,1,bank);
  await play(g,'look down',/a roadrunner and a ruby/);
  g=await restore(g.serialize());
  await play(g,'take ruby',/pick up the ruby/);
  assert.ok(g.state.carrying('ruby'));
});
test('水里和池沿都不能隔空拿走岸上的宝石，沿路可随行到前院和前平台',async()=>{
  const g=await shore();
  await play(g,'把红宝石递给走鹃',/snatches/);
  for(const [cmd,to] of [['u','edge_reservoir'],['n','reservoir'],['d','underwater']]){
    await play(g,cmd,/./,1,to);
    assert.ok(!bird(g.state));assert.deepEqual(choice(g.state),[]);
    await play(g,'examine ruby',/see any ruby/,0);
    await play(g,'take ruby',/see any ruby/,0);
    await play(g,'take ruby from roadrunner',/Those things/,0);
    await play(g,request,/Those things/,0);
    assert.equal(g.state.itemAt('ruby'),beak);
  }
  for(const [cmd,to] of [['u','reservoir'],['s','edge_reservoir'],['d',bank],['nw','front_yard'],['w','front_deck']]){
    await play(g,cmd,/./,1,to);
    if(!bird(g.state))continue;
    assert.equal(bird(g.state).visualOptions.beakItem,'ruby');
    const branch=await restore(g.serialize());
    await play(branch,'take ruby',/take the ruby from the roadrunner/);
    assert.ok(branch.state.carrying('ruby'));
  }
});
test('望远镜分别对焦走鹃与宝石，掉落地面后保焦，拿在手中太近',async()=>{
  const g=await shore();
  const lens='look at ruby through binoculars';
  await play(g,lens,/focus that closely/);
  await play(g,give,/snatches/);
  await play(g,lens,/focus the binoculars on the ruby/);
  await play(g,'look at roadrunner through binoculars',/focus the binoculars on the roadrunner/);
  await play(g,lens,/focus the binoculars on the ruby/);
  await play(g,request,/drops/,0);
  await play(await restore(g.serialize()),lens,/^It appears much closer/);
});
test('窄路贴身交接后让出玩家脚下，索回的宝石在存档中仍有独立落点',async()=>{
  const g=await shore(),s=g.state,scene=SCENES[bank];
  s.setCnt('runner_foot_x_'+bank,227);s.setCnt('runner_foot_y_'+bank,188);
  const player={x:229,y:189,face:'left'};
  const snap=()=>({...s.serialize(),visual:{player,hotspots:getHotspots(s)}});
  const start=snap();
  await play(g,give,/snatches/);
  settleAfterExchange(start,s,scene,player,getHotspots(s));
  assert.ok(Math.hypot(bird(s).x-player.x,bird(s).y-player.y)>=18);
  const before=snap();
  await play(g,request,/drops/,0);
  rememberCompanionDrops(before,s,scene);
  settleAfterExchange(before,s,scene,player,getHotspots(s));
  const gem=getHotspots((await restore(g.serialize())).state).filter(o=>o.itemId==='ruby');
  assert.equal(gem.length,1);
  assert.ok(!isBlocked(scene,gem[0].x,gem[0].y));
  assert.ok(Math.hypot(bird(s).x-gem[0].x,bird(s).y-gem[0].y)>=15);
});
test('南岸到前院，鸟叼着宝石避开东南回程出口，靠近可观察',async()=>{
  const g=await shore(),s=g.state;
  await play(g,give,/snatches/);
  const before=s.serialize();
  await play(g,'nw',/./,1,'front_yard');
  const scene=SCENES.front_yard,player=scene.sourceArrivals[bank];
  const follow=recordCompanionArrival(before,s,scene,player,'se',getHotspots(s));
  assert.equal(follow.beakItem,'ruby');
  const target=bird(s),[x,y]=scene.exitAnchors.se;
  assert.ok(Math.hypot(target.x-x,target.y-y)>30);
  assert.ok(!isBlocked(scene,target.x,target.y));
  assert.equal(keyboardInteraction(s,target).command,'examine roadrunner');
});
