import assert from 'node:assert/strict';
import test from 'node:test';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';

const back='back_yard',nw='nw_ranch',ne='ne_ranch';
async function arrive(){
  const g=await retrieveGlasses();
  for(const [cmd,room] of [['nw','front_yard'],['w','front_deck'],['n','ne_yard'],
    ['open door','ne_yard'],['w','bedroom'],['w','spare_room'],['open screen door','spare_room'],['w',back]])
    await go(g,cmd,room,1);
  return g;
}
async function see(g,cmd,reply,cost=1){
  const lines=[];g.ui.text=text=>lines.push(text);
  await go(g,cmd,g.state.room,cost);
  assert.match(lines.join(' '),reply,cmd);
}
const lens=noun=>'look at '+noun+' through binoculars';

test('西北铁门两面延续同一焦距，门内小径和门外公路则分别调焦',async()=>{
  const save=(await arrive()).serialize();
  for(const noun of ['gate','wall','house','mountains','road','path']){
    let g=await restore(save);
    const street=noun==='road'||noun==='path';
    await see(g,lens(noun),street?/focus the binoculars on the path/:/focus the binoculars/);
    await go(g,'open gate',back,1);
    await go(g,'nw',nw,1);
    await see(g,lens(noun),street?/focus the binoculars on the paved road/:/^(It appears|Peering closely)/);
    await go(g,'close gate',nw,1);
    await see(g,'in',/iron gate is closed/,0);
    g=await restore(g.serialize());
    await see(g,lens(noun),/^(It appears|Peering closely)/);
    await go(g,'open gate',nw,1);
    await go(g,'se',back,1);
    await see(g,lens(noun),street?/focus the binoculars on the path/:/^(It appears|Peering closely)/);
  }
});

test('北墙公路实走往返，石墙两端对同一个方向的观察各自独立',async()=>{
  const g=await arrive();
  await go(g,'open gate',back,1);
  await go(g,'nw',nw,1);
  const save=g.serialize();
  await go(g,'e',ne,20);
  await go(g,'w',nw,20);
  const h=await restore(save);
  await see(h,'look se',/iron gate that way/);
  await see(h,'look nw',/paved road that way/);
  await see(h,'examine path',/leads northeast/);
  await see(h,lens('road'),/focus the binoculars/);
  await go(h,'run e',ne,10);
  await see(h,lens('path'),/^It appears/);
  await see(h,'look se',/reservoir that way/);
  await see(h,'look sw',/ranch house that way/);
  await see(h,'look w',/paved road that way/);
  await see(h,'examine path',/bends west and south/);
  await see(h,'查看房屋',/deck is attached/);
  await see(h,'examine reservoir',/sixty feet/);
  await see(h,'look down',/roadrunner on the ground/);
  await see(h,lens('reservoir'),/focus the binoculars on the reservoir/);
  await go(h,'run w',nw,10);
  await see(h,lens('reservoir'),/see any reservoir/,0);
});

test('东北角无法看到铁门，免费拒绝并保留上一次焦点',async()=>{
  const g=await arrive();
  await go(g,'open gate',back,1);
  await go(g,'nw',nw,1);
  await see(g,lens('gate'),/focus the binoculars on the iron gate/);
  await go(g,'run e',ne,10);
  await see(g,'examine gate',/see that here/,0);
  await see(g,lens('gate'),/see that here/,0);
  await see(g,lens('windmill'),/see any windmill/,0);
  await go(g,'run w',nw,9);
  await see(g,lens('gate'),/^It appears much closer/);
});

test('东北角找不到门时下一次行动延续本回合，重复询问不累加，存读和查表保留',async()=>{
  const g=await arrive();
  await go(g,'open gate',back,1);
  await go(g,'nw',nw,1);
  await go(g,'run e',ne,10);
  const initial=g.serialize();
  await see(g,'open gate',/see that here/,0);
  await see(g,'look through gate',/see that here/,0);
  await go(g,'inventory',ne,0);
  await go(g,'time',ne,0);
  const save=g.serialize();
  for(const [action,room,elapsed] of [['look',ne,0],['w',nw,19],['run w',nw,9],['s','front_yard',0],[lens('road'),ne,0]]){
    const h=await restore(save);
    await go(h,action,room,elapsed);
    await go(h,'look',room,1);
  }
  const control=await restore(initial);
  await see(control,'examine windmill',/see any windmill/,0);
  await go(control,'run w',nw,10);
});
