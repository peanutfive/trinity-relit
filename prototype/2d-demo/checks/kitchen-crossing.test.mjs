import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,go,restore} from './desert-road-fixture.mjs';

const se='se_room',kitchen='kitchen',nw='nw_room',hall='hallway',ice='icehouse';
const lens=name=>'look at '+name+' through binoculars';
async function enterHouse(){
  const g=await retrieveGlasses();
  for(const [cmd,to] of [['nw','front_yard'],['w','front_deck'],['open left door','front_deck'],['sw',se]])
    await go(g,cmd,to,1);
  return g;
}
async function act(g,cmd,match,cost=1){
  const lines=[];g.ui.text=text=>lines.push(text);
  await go(g,cmd,g.state.room,cost);
  const text=lines.join(' ');
  assert.match(text,match,cmd);
  return text;
}

test('室内两扇外门独立，关门不阻断东南房到厨房和西北房的通路',async()=>{
  const g=await enterHouse();
  await go(g,'close front door',se,1);
  await go(g,'w',kitchen,1);
  await go(g,'open door',kitchen,1);
  await go(g,'close door',kitchen,1);
  await act(g,'w',/outer door is closed/,0);
  for(const cmd of ['in','out'])await act(g,cmd,/Which way/,0);
  for(const d of ['n','e'])await act(g,'look '+d,/ranch house that way/);
  await act(g,'look west',/outer door that way/);
  await act(g,'look s',/unusual in that direction/);
  await act(g,'examine stove pipes',/nothing unusual in the stove pipes/);
  await act(g,'倾听炉管',/pipes are silent/);
  await act(g,lens('pipes'),/They appear much closer now/);
  await go(g,'n',nw,1);
  await go(g,'s',kitchen,1);
  await go(g,'e',se,1);
  await act(g,'e',/front door is closed/,0);
  await go(g,'open front door',se,1);
  await go(g,'e','front_deck',1);
});

test('从东南房经厨房和西北房到冰库，地板连续保焦，脚下地面太近不改变焦点',async()=>{
  let g=await enterHouse();
  await act(g,lens('floor'),/focus the binoculars on the floor/);
  for(const [cmd,to] of [['w',kitchen],['n',nw],['s',kitchen],['open door',kitchen],['w',hall],['d',ice],['u',hall],['e',kitchen]]){
    await go(g,cmd,to,1);
    g=await restore(g.serialize());
    await act(g,lens('ground'),/focus that closely/);
    await act(g,'用望远镜看地板',/^It appears much closer/);
  }
  await act(g,'look in floor',/inside a floor/);
  await act(g,'touch floor',/Fiddling with the floor/);
});

test('外门、楼梯与内墙分别对焦，走廊和冰库楼梯共用焦点，梯下看不见外门',async()=>{
  const base=await enterHouse();
  await go(base,'w',kitchen,1);
  for(const name of ['outer door','stairs','wall','ceiling']){
    const g=await restore(base.serialize());
    if(name==='stairs')await act(g,lens(name),/see any stairs/,0);
    else await act(g,lens(name),/focus the binoculars/);
    await go(g,'open door',kitchen,1);
    await go(g,'w',hall,1);
    await act(g,lens(name),name==='stairs'?/focus the binoculars on the stairway/:/^It appears/);
    await go(g,'d',ice,1);
    if(name==='outer door')await act(g,lens(name),/see any outer door/,0);
    else await act(g,lens(name),/^It appears/);
    await act(g,lens('steps'),/see any steps/,0);
    await act(g,'touch wall',/cool and clammy/);
    await act(g,'examine wall',/don't need to refer/,0);
    await go(g,'u',hall,1);
    await act(g,lens(name),/^It appears/);
  }
});

test('走鹃跟随上下楼，留在地下的望远镜只在原房间出现且保留进入顺序',async()=>{
  let g=await enterHouse();
  await go(g,'w',kitchen,1);
  await go(g,'open outer door',kitchen,1);
  for(const [here,away,out,back] of [[kitchen,nw,'n','s'],[ice,hall,'u','d']]){
    if(here===ice){await go(g,'w',hall,1);await go(g,'d',ice,1);}
    await go(g,'drop binoculars',here,1);
    await act(g,'look down',/pair of binoculars and a roadrunner on the floor/);
    await go(g,out,away,1);
    assert.doesNotMatch(await act(g,'低头看',/roadrunner/),/binoculars/);
    await go(g,back,here,1);
    g=await restore(g.serialize());
    await act(g,'search floor',/roadrunner and a pair of binoculars on the floor/);
    await go(g,'take binoculars',here,1);
    assert.doesNotMatch(await act(g,'examine floor',/roadrunner/),/binoculars/);
  }
});

test('放镜后保存不改变排列，读回存档后走鹃排在前面，取放一次恢复原顺序',async()=>{
  const g=await enterHouse();
  await go(g,'w',kitchen,1);
  await act(g,'drop binoculars',/You drop the pair/);
  const save=g.serialize();
  await act(g,'look down',/pair of binoculars and a roadrunner/);
  const restored=await restore(save);
  await act(restored,'look down',/roadrunner and a pair of binoculars/);
  await act(restored,'take binoculars',/^Taken\./);
  await act(restored,'drop binoculars',/You drop the pair/);
  await act(restored,'look down',/pair of binoculars and a roadrunner/);
  await act(restored,'take binoculars',/You take the pair/);
});

test('东南房玻璃、窗扇与前门各自响应，敲门不切换开闭',async()=>{
  const g=await enterHouse(),s=g.state,key='front_deck_left_door_open';
  for(const [cmd,re] of [
    ['examine glass',/windows are closed/],['look in window',/Little can be seen/],
    ['push window',/stubborn/],['推窗户',/stubborn/],['examine windows',/windows are closed/],
    ['listen to window',/windows are silent/],['knock on glass',/no point/],
    ['knock on front door',/already open/],['敲前门',/already open/],
  ]){
    await act(g,cmd,re);
    assert.equal(s.hasFlag(key),true);
  }
  await go(g,'close front door',se,1);
  await act(g,'knock on door',/no answer/);
  assert.equal(s.hasFlag(key),false);
  const saved=await restore(g.serialize());
  await act(saved,'look through front door',/front door is closed/);
  await act(saved,'透过玻璃',/Little can be seen/);
  await go(saved,'open front door',se,1);
  await go(saved,'e','front_deck',1);
});
test('东南房和卧室用同一个窗焦点，穿过前门后回看左门需要重新对焦',async()=>{
  let g=await enterHouse();
  await act(g,lens('window'),/focus the binoculars on the windows. They appear much closer/);
  await go(g,'close front door',se,1);
  g=await restore(g.serialize());
  await act(g,'用望远镜看玻璃',/^They appear much closer/);
  for(const [cmd,to] of [['w',kitchen],['n',nw],['n','spare_room'],['e','bedroom']])await go(g,cmd,to,1);
  await act(g,lens('window'),/^They appear much closer/);
  for(const [cmd,to] of [['w','spare_room'],['s',nw],['s',kitchen],['e',se]])await go(g,cmd,to,1);
  await act(g,lens('windows'),/^They appear much closer/);
  await act(g,lens('front door'),/focus the binoculars on the front door/);
  await go(g,'open front door',se,1);
  await act(g,lens('front door'),/^It appears much closer/);
  await go(g,'e','front_deck',1);
  await act(g,lens('left door'),/focus the binoculars on the left door/);
  await go(g,'sw',se,1);
  await act(g,lens('front door'),/focus the binoculars on the front door/);
});

test('从东南房到卧室依次看五处窗，推窗后保焦，门与窗不串用',async()=>{
  const g=await enterHouse();
  await act(g,lens('window'),/focus the binoculars on the windows/);
  for(const [cmd,to] of [['w',kitchen],['n',nw],['n','spare_room'],['e','bedroom']]){
    await go(g,cmd,to,1);
    await act(g,'examine window',/windows are closed/);
    await act(g,'push window',/stubborn/);
    await act(g,'look through window',/Little can be seen/);
    await act(g,'listen to window',/windows are silent/);
    await act(g,lens('window'),/^They appear much closer/);
    if(to===nw)await act(g,'knock on door',/see any door/,0);
  }
});
test('厨房与走廊共用外门，敲门时保持原有门态和房间',async()=>{
  let g=await enterHouse();
  const key='hallway_outer_door_open';
  await go(g,'w',kitchen,1);
  for(const [room,other,dir] of [[kitchen,hall,'w'],[hall,kitchen,'e']]){
    if(g.state.hasFlag(key))await go(g,'close outer door',room,1);
    g=await restore(g.serialize());
    await act(g,'knock on outer door',/no answer/);
    assert.ok(!g.state.hasFlag(key));
    await go(g,'open door',room,1);
    await act(g,'敲外门',/already open/);
    assert.ok(g.state.hasFlag(key));
    await go(g,dir,other,1);
  }
});

test('走廊与冰库没有窗，拒绝不耗时也不改厨房焦点；普通摸墙仍耗一拍',async()=>{
  const g=await enterHouse();
  await go(g,'w',kitchen,1);
  await act(g,lens('window'),/focus the binoculars on the windows/);
  await go(g,'open outer door',kitchen,1);
  for(const [cmd,room] of [['w',hall],['d',ice],['u',hall]]){
    await go(g,cmd,room,1);
    for(const look of ['examine window','open window','look through window',lens('window'),'用望远镜看窗户'])
      await act(g,look,/see any window here/,0);
    await act(g,'listen to window',/hear any window here/,0);
    if(room===ice){
      await act(g,'touch wall',/cool and clammy/);
      await act(g,'listen to wall',/refer to the wall/,0);
      await act(g,'listen to ceiling',/ceiling is silent/);
    }
  }
  await go(g,'e',kitchen,1);
  await act(g,lens('window'),/^They appear much closer/);
});

test('先找冰才延续这一拍，查时间和读档不清掉，连续查冰不叠加',async()=>{
  const g=await enterHouse();
  for(const [cmd,room] of [['w',kitchen],['open outer door',kitchen],['w',hall],['d',ice]])await go(g,cmd,room,1);
  await act(g,'examine ice',/see that here/,0);
  await act(g,'查看冰',/see that here/,0);
  await act(g,'time',/watch/,0);
  const h=await restore(g.serialize());
  await act(h,'touch wall',/cool and clammy/,0);
  await act(h,'touch wall',/cool and clammy/);
  const climb=await restore(g.serialize());
  await go(climb,'u',hall,0);
  await go(climb,'d',ice,1);
  await act(climb,'touch wall',/cool and clammy/);
  const wait=await restore(g.serialize());
  await go(wait,'wait',ice,2);
  await act(wait,'touch wall',/cool and clammy/);
});
