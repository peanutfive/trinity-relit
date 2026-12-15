import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {getHotspots} from '../interaction-catalog.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {rememberCompanionDrops,settleAfterExchange} from '../roadrunner-layout.js';
import {gestureChoices} from '../ranch-bird-offer.js';

const beak='roadrunner_beak',yard='front_yard',deck='front_deck';
const choices=(s,cmd='examine roadrunner')=>gestureChoices(s,cmd).map(c=>c.command);
async function arrive(room){
  const g=await atTower();
  g.state.take('bandage');
  for(const cmd of ['take ruby','run se','run se','run e','s','se','nw'])await g.processInput(cmd);
  if(room===deck)await g.processInput('w');
  assert.equal(g.state.room,room);
  assert.ok(g.state.carrying('ruby')&&roadrunnerView(g.state).visible);
  return g;
}
async function act(g,cmd,pattern,cost=1){
  const s=g.state,score=s.score,t=s.turns,seconds=desertClockView(s).seconds;
  const lines=[];g.ui.text=v=>lines.push(v);
  await g.processInput(cmd);
  assert.equal(s.turns-t,cost,cmd);
  assert.equal(desertClockView(s).seconds-seconds,cost*15,cmd);
  assert.equal(s.score,score);
  assert.match(lines.join(' '),pattern,cmd);
}
for(const room of [yard,deck]){
  test(room+' · 展示与递出各有结果，指向手、喙、地面的宝石各走一回合',async()=>{
    const g=await arrive(room),s=g.state;
    assert.ok(choices(s).includes('show ruby to roadrunner'));
    await act(g,'给走鹃看红宝石',/nods slyly/);
    await act(g,'point at ruby',/glances at the ruby/);
    assert.ok(s.carrying('ruby'));
    await act(g,'give ruby to roadrunner',/snatches the ruby/);
    assert.equal(s.itemAt('ruby'),beak);
    assert.ok(choices(s,'examine ruby').includes('point at ruby'));
    await act(g,'show ruby to roadrunner',/not holding a ruby/,0);
    await act(g,'指向红宝石',/drops the ruby at your feet/);
    assert.ok(s.inRoom('ruby'));
    assert.ok(choices(s).includes('point at ruby'));
    await act(g,'give bandage to roadrunner',/snatches the bandage/);
    await act(g,'point at ruby',/drops the bandage, picks up the ruby and drops it at your feet/);
    const h=await restore(g.serialize());
    assert.equal(h.state.cnt('runner_fetch_count'),1);
    assert.ok(h.state.inRoom('ruby')&&h.state.inRoom('bandage'));
    await act(h,'take bandage',/take the bandage/);
    await act(h,'take ruby',/ruby|Taken/);
    assert.ok(h.state.carrying('ruby')&&h.state.carrying('bandage'));
  });
  test(room+' · 开口请它拿与指给它看有不同的回应，呼唤不推进时间',async()=>{
    const g=await arrive(room),s=g.state;
    await act(g,'roadrunner, take ruby',/couldn't reach/,0);
    await act(g,'give ruby to roadrunner',/snatches/);
    await act(g,'roadrunner, take ruby',/already has/,0);
    await act(g,'pet roadrunner',/rubs its head/);
    await act(g,'listen to roadrunner',/is silent/);
    await act(g,'call roadrunner',/precise Roadrunner/,0);
    await act(g,'呼唤走鹃',/precise Roadrunner/,0);
    assert.equal(s.cnt('runner_call_count'),2);
    assert.equal(s.itemAt('ruby'),beak);
    await act(g,'ask roadrunner for ruby',/drops/,0);
    await act(g,'走鹃，拿红宝石',/nods brightly, picks up the ruby and deposits/,0);
    assert.ok(s.inRoom('ruby'));
  });
}
test('摸过走鹃后经两院去走廊，仍由外门开闭决定鸟能否跟进屋',async()=>{
  for(const opened of [false,true]){
    const g=await arrive(deck),s=g.state;
    await act(g,'give ruby to roadrunner',/snatches/);
    await act(g,'摸摸走鹃',/rubs its head/);
    if(opened)await g.processInput('open left door');
    for(const cmd of ['s','w','n'])await g.processInput(cmd);
    assert.equal(s.room,'hallway');
    assert.equal(roadrunnerView(s).visible,opened);
    await act(g,'hello roadrunner',opened?/precise Roadrunner/:/see any roadrunner/,0);
    if(!opened)assert.deepEqual(choices(s),[]);
    assert.equal(s.itemAt('ruby'),beak);
    await g.processInput('s');
    await act(g,'take ruby',/from the roadrunner/);
    assert.ok(s.carrying('ruby'));
  }
});

test('东南岔道边指向喙中或地面宝石，落点让开人物和通往南岸的出口',async()=>{
  const g=await arrive(yard),s=g.state,scene=SCENES[yard];
  await act(g,'give ruby to roadrunner',/snatches/);
  const [ex,ey]=scene.exitAnchors.se;
  for(const [x,y] of [[438,249],[439.84,248.77],[427,250]]){
    s.setCnt('runner_foot_x_'+yard,414);s.setCnt('runner_foot_y_'+yard,242);
    const player={x,y,face:'left'};
    const before={...s.serialize(),visual:{player,hotspots:getHotspots(s)}};
    await act(g,'point at ruby',/at your feet/);
    rememberCompanionDrops(before,s,scene);
    settleAfterExchange(before,s,scene,player,getHotspots(s));
    const item=getHotspots(s).find(o=>o.itemId==='ruby');
    const bird=getHotspots(s).find(o=>o.kind==='companion_bird');
    assert.ok(Math.hypot(item.x-bird.x,item.y-bird.y)>=18,JSON.stringify([x,y,item.x,item.y,bird.x,bird.y]));
    assert.ok(Math.hypot(item.x-x,item.y-y)>=18);
    assert.ok(Math.hypot(item.x-ex,item.y-ey)>=36);
    assert.ok(!isBlocked(scene,item.x,item.y));
  }
});

test('指向口袋里的宝石仍留在口袋，展示时才先掏出，各花一拍',async()=>{
  const g=await arrive(deck);
  g.state.toPocket('ruby');
  await act(g,'point at ruby',/take it out of your pocket first/);
  assert.ok(g.state.inPocket('ruby'));
  await act(g,'show ruby to roadrunner',/out of your pocket first.*nods slyly/s);
  assert.ok(g.state.carrying('ruby'));
});
