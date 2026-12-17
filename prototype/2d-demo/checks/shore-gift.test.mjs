import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {roadrunnerView} from '../roadrunner-story.js';
import {recordCompanionArrival,settleAfterExchange,rememberCompanionDrops} from '../roadrunner-layout.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {SCENES} from '../scene-manifest.js';
import {exitDistance,isBlocked} from '../world.js';
import {birdChoices} from '../ranch-bird-offer.js';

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
const choice=s=>birdChoices(s,'examine roadrunner').map(c=>c.command);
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

test('南岸交替递出绷带、信用卡和红宝石，一回合取出口袋物，换下的只留在原地',async()=>{
  for(const [id,name,inspect] of [['bandage','bandage',/broad strip of gray cloth/],['credit_card','credit card',/It expires tomorrow/]]){
    let g=await shore();
    g.state.toPocket(id);
    await play(g,give,/snatches/);
    const cmd='give '+name+' to roadrunner';
    assert.equal(keyboardInteraction(g.state,bird(g.state),{heldItem:id}).command,cmd);
    await play(g,cmd,/out of your pocket first.*drops the ruby and snatches/s);
    assert.equal(bird(g.state).visualOptions.beakItem,id);
    assert.equal(g.state.itemAt('ruby'),bank);
    assert.ok(choice(g.state).includes(request));
    await play(g,'examine '+name,inspect);
    await play(g,'examine roadrunner',new RegExp('holding a '+name+' in its beak'));
    await play(g,'nw',/./,1,'front_yard');
    g=await restore(g.serialize());
    assert.ok(!choice(g.state).includes(request));
    await play(g,'take '+name+' from roadrunner',/from the roadrunner/);
    await play(g,'se',/./,1,bank);
    await play(g,'take ruby',/ruby|Taken/);
    assert.ok(g.state.carrying(id)&&g.state.carrying('ruby'));
  }
});

test('喙中绷带，要求走鹃取地面的宝石，不扣时间。两件分别落地，回读后可分开拾回',async()=>{
  const g=await shore(),s=g.state,scene=SCENES[bank];
  s.take('bandage');
  const player={x:229,y:189,face:'left'};
  const snap=()=>({...s.serialize(),visual:{player:{...player},hotspots:getHotspots(s)}});
  const move=async(cmd,re,cost=1)=>{
    const before=snap();await play(g,cmd,re,cost);
    rememberCompanionDrops(before,s,scene);
    settleAfterExchange(before,s,scene,player,getHotspots(s));
  };
  await move(give,/snatches/);
  await move('把绷带给走鹃',/drops the ruby and snatches the bandage/);
  const gem=getHotspots(s).find(o=>o.itemId==='ruby');
  player.x=158;player.y=161;player.face='right';
  await move(request,/drops the bandage, picks up the ruby and drops it at your feet/,0);
  const items=state=>getHotspots(state).filter(o=>['bandage','ruby'].includes(o.itemId)).map(o=>[o.itemId,o.x,o.y]);
  const points=items(s);
  assert.equal(points.length,2);
  assert.ok(Math.hypot(points[0][1]-points[1][1],points[0][2]-points[1][2])>=17);
  for(const [,x,y] of points)assert.ok(!isBlocked(scene,x,y));
  const [,x,y]=points.find(([id])=>id==='ruby');
  assert.ok(Math.hypot(x-player.x,y-player.y)<23&&Math.hypot(x-gem.x,y-gem.y)>25);
  assert.ok(!bird(s).visualOptions.beakItem);
  const saved=await restore(g.serialize());
  assert.deepEqual(items(saved.state),points);
  await play(saved,'take bandage',/bandage|Taken/);
  await play(saved,'take ruby',/ruby|Taken/);
  assert.ok(saved.state.carrying('ruby')&&saved.state.carrying('bandage'));
});

test('过大的物品与手中物仅得到歪头回应，原来叼着的物品保持不变',async()=>{
  const g=await shore(),s=g.state;
  s.take('splinter');s.take('bandage');
  await play(g,'ask roadrunner for bandage',/glances at the bandage/,0);
  await play(g,'give bandage to roadrunner',/snatches the bandage/);
  for(const id of ['splinter','binoculars']){
    await play(g,'give '+id+' to roadrunner',/obviously couldn't hold/);
    assert.ok(s.carrying(id));
    await play(g,'drop '+id,/./);
    await play(g,'ask roadrunner for '+id,/glances/,0);
    assert.ok(s.inRoom(id));assert.equal(s.itemAt('bandage'),beak);
  }
  await play(g,'向走鹃索回绷带',/drops the bandage at your feet/,0);
  await play(g,'give bandage to roadrunner',/not holding a bandage/,0);
});

for(const [x,y,face] of [[264,244,'left'],[248,240,'up']]){
test('南岸窄弯交回宝石，走鹃与主角不遮住绷带或宝石 '+x+','+y,async()=>{
  const g=await shore(),s=g.state,scene=SCENES[bank],player={x,y,face};
  s.take('bandage');
  await play(g,give,/snatches/);
  await play(g,'give bandage to roadrunner',/drops the ruby/);
  for(const [key,x,y] of [['runner_foot',264,237],['ruby_floor',249,226]]){
    s.setCnt(key+'_x_'+bank,x);s.setCnt(key+'_y_'+bank,y);
  }
  const before={...s.serialize(),visual:{player,hotspots:getHotspots(s)}};
  await play(g,request,/drops the bandage/,0);
  rememberCompanionDrops(before,s,scene);
  settleAfterExchange(before,s,scene,player,getHotspots(s));
  const resting=bird(s);
  assert.ok(!isBlocked(scene,resting.x,resting.y));
  for(const id of ['bandage','ruby']){
    const item=getHotspots(s).find(o=>o.itemId===id);
    assert.ok(Math.hypot(item.x-resting.x,item.y-resting.y)>=18,id);
    assert.ok(Math.hypot(item.x-player.x,item.y-player.y)>=18,id);
    assert.ok(!isBlocked(scene,item.x,item.y));
  }
});
}

test('从南岸带走鹃进浴室，索要不移动池中物，明确指令只叼绷带，两件落地物读档后仍可取回',async()=>{
  const g=await shore();
  g.state.take('bandage');
  for(const cmd of [give,'nw','w','open left door','sw','w','n','n','n','put binoculars in sink','put bandage in sink'])
    await g.processInput(cmd);
  const s=g.state;
  assert.equal(s.room,'bathroom');assert.equal(s.itemAt('ruby'),beak);
  for(const id of ['binoculars','bandage']){
    assert.ok(choice(s).includes('roadrunner, take '+id));
    await play(g,'ask roadrunner for '+id,/cocks its head/,0);
    assert.equal(s.itemAt(id),'ranch_basin');assert.equal(s.itemAt('ruby'),beak);
  }
  await play(g,'走鹃，拿望远镜',/sour look/,0);
  assert.equal(s.itemAt('ruby'),beak);assert.equal(s.itemAt('binoculars'),'ranch_basin');
  const count=s.cnt('runner_fetch_count');
  await play(g,'roadrunner, take bandage',/drops the ruby, picks up the bandage and deposits it at your feet/,0);
  assert.equal(s.cnt('runner_fetch_count'),count+1);
  const options=birdChoices(s,'examine roadrunner');
  assert.ok(!options.some(c=>c.id==='bird-basin-bandage'));
  assert.equal(options.find(c=>c.id==='bird-fetch-bandage').command,'roadrunner, take bandage');
  const next=await restore(g.serialize());
  for(const id of ['bandage','ruby']){
    assert.equal(next.state.itemAt(id),'bathroom');
    await play(next,'take '+id,/take|pick up|Taken/);assert.ok(next.state.carrying(id));
  }
  assert.equal(next.state.itemAt('binoculars'),'ranch_basin');
});

test('浴室手势和取物指令按绷带所在位置执行，口头指令免费，展示、递给、指向各一拍',async()=>{
  const g=await shore(),s=g.state;
  s.take('bandage');
  for(const cmd of [give,'nw','w','open left door','sw','w','n','n','n'])await g.processInput(cmd);
  assert.equal(s.room,'bathroom');
  assert.ok(choice(s).includes('show bandage to roadrunner'));
  await play(g,'给走鹃看绷带',/cocks its head/);
  assert.ok(s.carrying('bandage'));assert.equal(s.itemAt('ruby'),beak);
  await play(g,'走鹃，拿绷带',/couldn't reach the bandage/,0);
  await play(g,'give bandage to roadrunner',/drops the ruby and snatches the bandage/);
  assert.equal(s.itemAt('bandage'),beak);assert.ok(s.inRoom('ruby'));
  await play(g,'roadrunner, take bandage',/already has the bandage/,0);
  await play(g,'show bandage to roadrunner',/not holding a bandage/,0);
  await play(g,'指向绷带',/drops the bandage/);
  const n=s.cnt('runner_fetch_count');
  await play(g,'point at bandage',/picks up the bandage and drops/);
  await play(g,'roadrunner, take bandage',/nods brightly, picks up the bandage and deposits/,0);
  assert.equal(s.cnt('runner_fetch_count'),n+2);assert.ok(s.inRoom('bandage')&&s.inRoom('ruby'));
  await play(g,'take bandage',/take the bandage/);
  await play(g,'put bandage in sink',/in the sink/);
  await play(g,'point at bandage',/glances at the bandage/);
  await play(g,'give bandage to roadrunner',/not holding a bandage/,0);
  assert.equal(s.itemAt('bandage'),'ranch_basin');assert.equal(s.cnt('runner_fetch_count'),n+2);
  await play(g,'take bandage',/out of the sink/);
  s.toPocket('bandage');
  await play(g,'point at bandage',/out of your pocket/);
  await play(g,'roadrunner, take bandage',/probably ought to take the bandage/,0);
  await play(g,'show bandage to roadrunner',/taking the bandage out.*cocks its head/s);
  assert.ok(s.carrying('bandage'));
});

test('浴室门前的两份落地物与走鹃让开整段门槛，展示时鸟先让开人物轮廓',async()=>{
  const g=await shore(),s=g.state;
  s.take('bandage');
  for(const cmd of [give,'nw','w','open left door','sw','w','n','n','n'])await g.processInput(cmd);
  const scene=SCENES.bathroom,exit={span:scene.exitSpans.s};
  s.setCnt('runner_foot_x_bathroom',266);s.setCnt('runner_foot_y_bathroom',202);
  const hero={x:264,y:212};
  const before=()=>({room:s.room,itemLoc:{...s.itemLoc},counters:{...s.counters},visual:{player:hero,hotspots:getHotspots(s)}});
  const start=before();
  await g.processInput('show bandage to roadrunner');
  settleAfterExchange(start,s,scene,hero,getHotspots(s),true);
  assert.ok(Math.abs(bird(s).x-hero.x)>=21);
  s.setCnt('runner_foot_x_bathroom',240);s.setCnt('runner_foot_y_bathroom',205);
  s.moveItem('bandage',beak);s.drop('ruby');
  s.setCnt('ruby_floor_x_bathroom',283);s.setCnt('ruby_floor_y_bathroom',212);
  Object.assign(hero,{x:240,y:216});
  const old=before();await g.processInput('point at bandage');
  rememberCompanionDrops(old,s,scene);settleAfterExchange(old,s,scene,hero,getHotspots(s));
  assert.ok(exitDistance(exit,bird(s))>=25);
  for(const id of ['bandage','ruby']){
    const item=getHotspots(s).find(o=>o.itemId===id);
    assert.ok(item&&exitDistance(exit,item)>=21,id);
  }
});
