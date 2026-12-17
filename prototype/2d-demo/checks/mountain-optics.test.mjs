import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore,go,retrieveGlasses} from './desert-road-fixture.mjs';
import {MOUNTAIN_FOCUS} from '../mountain-optics.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';

async function look(game,cmd,cost=1){
  const lines=[];game.ui.text=t=>lines.push(t);
  await go(game,cmd,game.state.room,cost);
  return lines.join(' ');
}
function action(game,target,heldItem){
  const landmark=getHotspots(game.state,{heldItem}).find(o=>o.id===game.state.room+':'+target);
  assert.ok(landmark,target);
  return resolveInteraction(game.state,landmark,{heldItem});
}

test('裸眼看清土路再沿路走，对焦时不会误走，岔口来回按原来路计时',async()=>{
  let g=await retrieveGlasses();
  const dirt='southern_dirt_road',junction='tower_far_south_highway';
  await go(g,'run e','southern_foothills',10);
  await go(g,'run s',dirt,20);
  const objects=getHotspots(g.state);
  for(const [x,y] of [[73,136],[106,156]])assert.equal(pointerTarget(objects,{x,y})?.id,dirt+':road');
  assert.ok(!pointerTarget(objects,{x:131,y:167}));
  assert.equal(action(g,'road',null),'examine road');
  assert.match(await look(g,action(g,'road',null)),/leads northwest/);
  g=await restore(g.serialize());
  assert.equal(action(g,'road','binoculars'),'look at road through binoculars');
  assert.equal(action(g,'road',null),'nw');
  for(const input of ['follow dirt road','沿着土路走','walk down the road','nw']){
    const fork=await restore(g.serialize());
    await go(fork,input,junction,1);
    assert.ok(fork.state.has('binoculars'));
  }
});

test('土路、远塔和山脉分别对焦，脚下太近不重置焦距，落地后须先取回镜筒',async()=>{
  let g=await retrieveGlasses();
  await go(g,'run e','southern_foothills',10);
  await go(g,'run s','southern_dirt_road',20);
  const score=g.state.score;
  assert.match(await look(g,action(g,'road','binoculars')),/focus the binoculars on the dirt road.*closer/);
  g=await restore(g.serialize());
  assert.match(await look(g,'用望远镜看地面'),/won't focus that closely/);
  assert.doesNotMatch(await look(g,'examine dirt road with binoculars'),/You focus/);
  assert.match(await look(g,action(g,'tower','binoculars')),/focus the binoculars on the tower.*searchlight/);
  assert.doesNotMatch(await look(g,'用望远镜看远塔'),/You focus/);
  assert.match(await look(g,action(g,'mountains','binoculars')),/focus the binoculars on the mountains/);
  await look(g,'drop binoculars');
  assert.match(await look(g,'look at road through binoculars'),/have to be holding/);
  assert.match(await look(g,'look down'),/pair of binoculars/);
  assert.match(await look(g,'take all'),/pair of binoculars: Taken/);
  assert.ok(g.state.carrying('binoculars'));assert.equal(g.state.score,score);
});
for(const ridge of ['southern_foothills','ranch_foothills']){
  test(ridge+' 从水底取镜到山麓，举镜、裸眼、切换目标和读档均保留焦距',async()=>{
    const game=await retrieveGlasses();
    if(ridge==='ranch_foothills'){
      await go(game,'run ne','under_windmill',10);
      await go(game,'run n',ridge,10);
    }else await go(game,'run e',ridge,10);
    const lens=action(game,'mountains','binoculars');
    assert.equal(lens,'look at mountains through binoculars');
    assert.equal(action(game,'foothills',null),'examine foothills');
    assert.equal(action(game,'tower','binoculars'),'examine tower');
    assert.match(await look(game,lens),/You focus the binoculars on the mountains\. Peering closely/);
    assert.equal(game.state.cnt('binoculars_shore_target'),MOUNTAIN_FOCUS.mountains);
    assert.match(await look(game,'examine foothills'),/rugged and formidable/);
    const next=await restore(game.serialize());
    const repeat=await look(next,'用望远镜看远山');
    assert.match(repeat,/mountains are barren and featureless/);
    assert.doesNotMatch(repeat,/You focus|调好焦距/);
    assert.match(await look(next,'look through binoculars at foothill'),/You focus the binoculars on the foothills/);
    assert.doesNotMatch(await look(next,action(next,'foothills','binoculars')),/You focus|调好焦距/);
    assert.match(await look(next,'look at roadrunner through binoculars'),/focus the binoculars on the roadrunner/);
    assert.match(await look(next,'透过双筒望远镜观察山麓'),/调好焦距/);
    assert.ok(!next.state.hasFlag('binoculars_focused_on_roadrunner'));
  });
}
test('镜子不在场不扣时，掉在地上无法调焦，拾回后仍指向旧目标',async()=>{
  const empty=await atTower();
  for(const cmd of ['run se','run s','run se'])await empty.processInput(cmd);
  assert.equal(empty.state.room,'southern_foothills');
  assert.match(await look(empty,'用望远镜看远山',0),/can't see any binoculars/);
  const game=await retrieveGlasses();
  await go(game,'run e','southern_foothills',10);
  await look(game,'用望远镜看远山');
  await look(game,'drop binoculars');
  assert.equal(action(game,'mountains','binoculars'),'examine mountains');
  assert.match(await look(game,'用望远镜看山麓'),/have to be holding/);
  await look(game,'take binoculars');
  assert.doesNotMatch(await look(game,'look at mountain through binoculars'),/You focus/);
});

test('穿过南麓抵达土路或公路东侧时，山脊仍在焦内，山麓不可见且不耗时',async t=>{
  const game=await retrieveGlasses();
  await go(game,'run e','southern_foothills',10);
  await look(game,'用望远镜看群山');
  const draw=t.mock.method(Math,'random',()=>0);
  for(const [dir,room] of [['w','highway_eastern_desert'],['s','southern_dirt_road']]){
    const active=await restore(game.serialize());
    await go(active,'run '+dir,room,20);
    assert.match(await look(active,'用望远镜看山麓',0),/can't see any foothills/);
    const view=await look(active,action(active,'mountains','binoculars'));
    assert.match(view,/mountains are barren and featureless/);
    assert.doesNotMatch(view,/You focus/);
    const empty=await atTower();
    await go(empty,'run se','shallow_crater',10);
    await go(empty,'run s','highway_eastern_desert',10);
    if(dir==='s')await go(empty,'run s',room,20);
    assert.match(await look(empty,'用望远镜看山麓',0),/Those things aren't here/);
    assert.match(await look(empty,'用望远镜看群山',0),/can't see any binoculars/);
  }
  draw.mock.restore();
});

test('从风车经北麓进东面山麓，换景对焦和南向返程分岔分别保留',async t=>{
  const game=await retrieveGlasses();
  await go(game,'run ne','under_windmill',10);
  await go(game,'run n','ranch_foothills',10);
  await look(game,'用望远镜看山脊');
  const start=game.serialize();
  await go(await restore(start),'n','tower_eastern_foothills',30);
  await go(game,'run n','tower_eastern_foothills',20);
  assert.doesNotMatch(await look(game,action(game,'mountains','binoculars')),/You focus/);
  assert.match(await look(game,action(game,'foothills','binoculars')),/focus the binoculars on the foothills/);
  const draw=t.mock.method(Math,'random',()=>0);
  const saved=game.serialize();
  for(const [value,target] of [[0,'ranch_foothills'],[.99,'ne_of_tower']]){
    draw.mock.mockImplementation(()=>value);
    const active=await restore(saved);
    await go(active,'run s',target,20);
    assert.ok(active.state.carrying('binoculars'));
  }
});
