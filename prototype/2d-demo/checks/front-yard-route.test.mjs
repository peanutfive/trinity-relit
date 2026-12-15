import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';

const front='front_yard',north='ne_ranch',deck='front_deck',room='se_room';
const lens=noun=>'look at '+noun+' through binoculars';
async function atFront(){
  const g=await retrieveGlasses();
  await go(g,'nw',front,1);
  return g;
}
async function inspect(g,input,pattern,cost=1){
  const lines=[];g.ui.text=text=>lines.push(text);
  await go(g,input,g.state.room,cost);
  assert.match(lines.join(' '),pattern,input);
  return lines.join(' ');
}

test('前院的池壁、石墙和坡道按实际出口分别判断，朝阻挡方向看可辨景物',async()=>{
  const g=await atFront();
  for(const [dir,noun] of Object.entries({n:'desert',ne:'desert',e:'reservoir',se:'desert',s:'desert',sw:'stone wall',w:'ranch house',nw:'stone wall'}))
    await inspect(g,'look '+dir,new RegExp(noun+' that way'));
  for(const dir of ['sw','nw','e'])await inspect(g,dir,/blocks your path/,0);
  await inspect(g,'examine path',/paved road bends north/);
  await inspect(g,'enter ramp',/impossible/);
  await inspect(g,'go down ramp',/bottom of the ramp/);
  for(const step of ['climb ramp','go up ramp','上坡']){
    await go(g,step,deck,1);
    await go(g,'d',front,1);
  }
  await go(g,'run n',north,1);
  await go(g,'run s',front,1);
});

test('东北角与前院的路、山和水库沿用焦距，坡道与平台需要重新对焦',async()=>{
  const g=await atFront();
  for(const [one,other] of [['path','road'],['water','reservoir'],['reservoir','water'],['wall','wall'],['mountains','mountains']]){
    await go(g,'n',north,1);
    await inspect(g,lens(one),/much closer|barren and featureless/);
    await go(g,'s',front,1);
    await inspect(g,lens(other),/^(It appears much closer|Peering closely)/);
  }
  await go(g,'n',north,1);
  for(const target of ['ramp','deck'])await inspect(g,lens(target),/can't see/,0);
  await inspect(g,'look in water',/stand on tiptoe/);
  await inspect(g,'look into the reservoir',/filled to the brim/);
  await go(g,'s',front,1);
  await inspect(g,lens('ramp'),/focus the binoculars on the ramp/);
  await inspect(g,lens('deck'),/focus the binoculars on the deck/);
  await go(g,'drop binoculars',front,1);
  await go(g,'n',north,1);
  await go(g,'s',front,1);
  await inspect(g,'低头看',/roadrunner and a pair of binoculars on the ground/);
  await go(g,'take binoculars',front,1);
  assert.doesNotMatch(await inspect(g,'查看地面',/roadrunner/),/binoculars/);
});

test('平台左门与东南房前门共用开关，撞门与主动尝试入门的耗时不同',async()=>{
  let g=await atFront();
  await go(g,'w',deck,1);
  for(const dir of ['in','w','sw','nw'])await inspect(g,dir,/closed/,0);
  await inspect(g,'enter left door',/left door is closed/);
  await go(g,'open left door',deck,1);
  await go(g,'enter left door',room,1);
  await inspect(g,'look in door',/Little can be seen/);
  await inspect(g,'examine room',/wide open/);
  await go(g,'close front door',room,1);
  g=await restore(g.serialize());
  await inspect(g,'e',/front door is closed/,0);
  await inspect(g,'enter door',/impossible/);
  await inspect(g,'look through door',/front door is closed/);
  await inspect(g,'listen to front door',/front door is silent/);
  for(const dir of ['in','out'])await inspect(g,dir,/Which way/,0);
  await inspect(g,'examine house',/front door in the east wall is closed/);
  await go(g,'open door',room,1);
  await go(g,'e',deck,1);
  await go(g,'open right door',deck,1);
  for(const dir of ['w','in'])await inspect(g,dir,/northwest or southwest/,0);
  await go(g,'close right door',deck,1);
  await go(g,'d',front,1);
});

test('前门两面与室内地板各自调焦，走鹃跟进东南房，落地物在离开和重载后仍能找回',async()=>{
  let g=await atFront();
  await go(g,'上坡',deck,1);
  await inspect(g,lens('left door'),/focus the binoculars on the left door/);
  await go(g,'open left door',deck,1);
  await go(g,'sw',room,1);
  await inspect(g,lens('door'),/focus the binoculars on the front door/);
  await inspect(g,lens('front door'),/^It appears/);
  await inspect(g,lens('floor'),/focus the binoculars on the floor/);
  await inspect(g,lens('door'),/focus the binoculars on the front door/);
  for(const [dir,noun] of Object.entries({n:'ranch house',e:'front door',w:'kitchen'}))
    await inspect(g,'look '+dir,new RegExp(noun+' that way'));
  for(const dir of ['ne','nw','s','sw','se'])await inspect(g,'look '+dir,/unusual in that direction/);
  await inspect(g,'examine deck',/see any deck/,0);
  await go(g,'drop binoculars',room,1);
  await go(g,'e',deck,1);
  g=await restore(g.serialize());
  await go(g,'sw',room,1);
  await inspect(g,'look down',/roadrunner and a pair of binoculars on the floor/);
  await go(g,'take binoculars',room,1);
  await go(g,'e',deck,1);
  await inspect(g,lens('left door'),/focus the binoculars on the left door/);
});
