import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';

const spare='spare_room',back='back_yard',nw='nw_room';
async function arrive(room){
  const g=await retrieveGlasses();
  for(const [c,r] of [['nw','front_yard'],['w','front_deck'],['n','ne_yard'],['open door','ne_yard'],['w','bedroom'],['w',spare]])
    await go(g,c,r,1);
  if(room===back){
    await go(g,'open screen door',spare,1);
    await go(g,'w',back,1);
  }else await go(g,'s',nw,1);
  return g;
}
async function see(g,input,reply,cost=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  await go(g,input,g.state.room,cost);
  const text=lines.join(' ');
  assert.match(text,reply,input);
  return text;
}

test('西北房间没有餐桌和座椅，向南能看见厨房，北返再来仍能拾回望远镜',async()=>{
  let g=await arrive(nw);
  await see(g,'look n',/unusual in that direction/);
  await see(g,'look south',/kitchen that way/);
  await see(g,'examine kitchen',/Little can be seen/);
  await see(g,'examine table',/see any table/,0);
  for(const noun of ['chair','dining room'])await see(g,'examine '+noun,/vocabulary/,0);
  for(const dir of ['in','out'])await see(g,dir,/Which way/,0);
  await go(g,'drop binoculars',nw,1);
  await go(g,'n',spare,1);
  g=await restore(g.serialize());
  assert.doesNotMatch(await see(g,'look down',/roadrunner/),/binoculars/);
  await go(g,'s',nw,1);
  await see(g,'查看地板',/roadrunner and a pair of binoculars/);
  await go(g,'take binoculars',nw,1);
  await see(g,'look down',/^You see a roadrunner/);
  await go(g,'n',spare,1);
});

test('后院远望八方和实走分别判断，东北有屋仍被墙挡，东南无入口',async()=>{
  const g=await arrive(back);
  for(const [dir,noun] of Object.entries({n:'stone wall',ne:'ranch house',e:'screen door',se:'ranch house',
    s:'hallway',sw:'stone wall',w:'stone wall',nw:'iron gate'}))
    await see(g,'look '+dir,new RegExp(noun+' that way'));
  for(const dir of ['n','ne','sw','w'])await see(g,dir,/stone wall blocks/,0);
  await see(g,'se',/no entrance/,0);
  await see(g,'out',/iron gate is closed/,0);
  await see(g,'in',/Which way/,0);
  await see(g,'examine house',/open screen door leads east/);
  await go(g,'close screen door',back,1);
  await see(g,'examine house',/closed screen door leads east/);
  await see(g,'look through screen door',/Little can be seen/);
  await see(g,'e',/screen door is closed/,0);
  await go(g,'进入走廊','hallway',1);
  await go(g,'n',back,1);
  await go(g,'open screen door',back,1);
  await go(g,'e',spare,1);
});

test('后院举镜区分走廊、两扇门与墙面，近景过近不会重置焦点',async()=>{
  let g=await arrive(back);
  for(const [noun,label] of [['house','ranch house'],['wall','stone wall'],['screen door','screen door'],
    ['gate','iron gate'],['hallway','hallway'],['mountains','mountains']]){
    const cmd='look at '+noun+' through binoculars';
    await see(g,cmd,new RegExp('focus the binoculars on the '+label));
    g=await restore(g.serialize());
    await see(g,'用望远镜看地面',/focus that closely/);
    assert.doesNotMatch(await see(g,cmd,/much closer|barren and featureless/),/focus the binoculars/);
  }
  await see(g,'look outside',/already outside/);
  await see(g,'look into house',/Little can be seen/);
  await see(g,'examine floor',/see any floor/,0);
  await see(g,'examine dust',/vocabulary/,0);
  await go(g,'drop binoculars',back,1);
  await go(g,'e',spare,1);
  await go(g,'w',back,1);
  await see(g,'look down',/roadrunner and a pair of binoculars on the ground/);
  await go(g,'take binoculars',back,1);
  await go(g,'e',spare,1);
});

test('后院四种开闭组合里，“门”指纱门，铁门只受自己的门闩控制',async()=>{
  const screen='back_yard_screen_door_open',gate='back_yard_iron_gate_open';
  const arrived=await arrive(back);
  for(const openScreen of [true,false])for(const openGate of [true,false]){
    const g=await restore(arrived.serialize());
    if(!openScreen)await go(g,'close screen door',back,1);
    if(openGate)await go(g,'open iron gate',back,1);
    const response=open=>open?/already open/:/no answer/;
    await see(g,'knock on door',response(openScreen));
    await see(g,'knock on screen',response(openScreen));
    await see(g,'敲铁门',response(openGate));
    await see(g,'look behind screen door',/Little can be seen/);
    await see(g,'look behind gate',openGate?/Little can be seen/:/iron gate is closed/);
    await see(g,'look over gate',openGate?/gate is open/:/gate is closed/);
    await see(g,'look under gate',/under the iron gate/);
    await see(g,'examine screen',/the screen door.*screen door is/);
    await see(g,'listen to screen',/screen door is silent/);
    for(const dir of ['north','west'])await see(g,'look '+dir,/stone wall that way/);
    assert.equal(g.state.hasFlag(screen),openScreen);
    assert.equal(g.state.hasFlag(gate),openGate);
  }
});

test('纱门切铁门要重调焦距，越过铁门和开关门后仍保焦，回到备用房沿用纱门焦点',async()=>{
  let g=await arrive(back);
  const look=n=>'look at '+n+' through binoculars';
  await see(g,look('door'),/focus the binoculars on the screen door/);
  await see(g,look('screen'),/screen door.*It appears much closer/);
  await see(g,look('gate'),/focus the binoculars on the iron gate/);
  await go(g,'open iron gate',back,1);
  await go(g,'nw','nw_ranch',1);
  await see(g,look('iron gate'),/^It appears/);
  await see(g,'knock on gate',/already open/);
  await go(g,'close iron gate','nw_ranch',1);
  g=await restore(g.serialize());
  await see(g,'knock on iron gate',/no answer/);
  await see(g,look('iron gate'),/^It appears/);
  await go(g,'open iron gate','nw_ranch',1);
  await go(g,'se',back,1);
  await see(g,look('gate'),/^It appears/);
  await see(g,look('screen door'),/focus the binoculars on the screen door/);
  await go(g,'e',spare,1);
  await see(g,look('screen door'),/^It appears/);
});

test('观察后院地面、气味和走廊不触发离场，无法看见的地块免费',async()=>{
  const g=await arrive(back);
  await see(g,'examine patch',/see any patch/,0);
  await see(g,'search ground',/ground/);
  await see(g,'touch ground',/Fiddling with the ground/);
  await see(g,'smell',/smell anything unusual/);
  await see(g,'look toward hallway',/Little can be seen/);
  await see(g,'listen to hallway',/hallway is silent/);
  assert.equal(g.state.room,back);
});
