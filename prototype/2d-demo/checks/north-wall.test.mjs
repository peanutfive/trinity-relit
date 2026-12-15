import test from 'node:test';
import assert from 'node:assert/strict';
import {retrieveGlasses,restore,go} from './desert-road-fixture.mjs';
import {wallChoice,wallTargets} from '../ranch-wall.js';

const back='back_yard',nw='nw_ranch',ne='ne_ranch',inside='ne_yard',deck='front_deck',front='front_yard';
const descriptions={
  [back]:/patch of dust/, [nw]:/cheap tin roof\./, [ne]:/A deck is attached/,
  [inside]:/openings in this corner/, [deck]:/Two doors lead inside/, [front]:/A deck is attached/,
};
const feedback={
  [back]:/presence of the iron gate/, [nw]:/presence of the iron gate/,
  [inside]:/^You clamber over the stone wall\./, [ne]:/^You clamber over the stone wall\./,
  [deck]:/presence of the ramp/, [front]:/presence of the ramp/,
};
async function fromBank(room){
  const g=await retrieveGlasses();
  await go(g,'nw',front,1);
  if(room===ne||room===nw){
    await go(g,'n',ne,1);
    if(room===nw)await go(g,'w',nw,20);
  }else if(room!==front){
    await go(g,'w',deck,1);
    if(room!==deck)await go(g,'n',inside,1);
    if(room===back){
      for(const [cmd,to] of [['open door',inside],['w','bedroom'],['w','spare_room'],['open screen door','spare_room'],['w',back]])
        await go(g,cmd,to,1);
    }
  }
  assert.equal(g.state.room,room);
  return g;
}
async function check(g,cmd,pattern,to=g.state.room,cost=1){
  const lines=[];g.ui.text=t=>lines.push(t);
  await go(g,cmd,to,cost);
  assert.match(lines.join(' '),pattern,cmd);
}
const doors=g=>[...g.state.flags].filter(id=>/gate|door_open/.test(id)).sort();
for(const room of [back,nw,inside,ne,deck,front]){
  test(room+' 从墙前放镜、主动翻越、读档折返，视野与随行物品归属正确',async()=>{
    let g=await fromBank(room);
    const target=wallTargets[room],score=g.state.score,initial=doors(g);
    assert.equal(wallTargets[target],room);
    assert.ok(wallChoice(g.state,'examine stone wall'));
    assert.equal(wallChoice(g.state,'examine reservoir'),false);
    assert.equal(wallChoice(g.state,'look at wall through binoculars'),false);
    await check(g,'look through wall',descriptions[room]);
    await check(g,'climb wall',/too narrow/);
    await check(g,'touch stone wall',/Fiddling/);
    await check(g,'listen to wall',/silent/);
    await check(g,'look behind wall',/nothing behind/);
    await check(g,'drop binoculars',/^You drop the pair of binoculars/);
    await check(g,'jump over wall',feedback[room],target);
    g=await restore(g.serialize());
    assert.equal(g.state.itemAt('binoculars'),room);
    await check(g,'look down',/roadrunner on the ground/);
    await check(g,'翻越石墙',feedback[target],room);
    await check(g,'look down',/roadrunner and a pair of binoculars on the ground/);
    await check(g,'take binoculars',/^Taken\./);
    assert.equal(g.state.score,score);
    assert.deepEqual(doors(g),initial);
  });
}
for(const [room,commands] of [[deck,['open left door','open right door']],[inside,['open door']],[back,['open gate']]]){
  test(room+' 每种门态下都能翻越，沿路走仍受门态约束',async()=>{
    const gate=room===back?'back_yard_iron_gate_open':'ne_yard_outside_door_open';
    const flags=room===deck?['front_deck_left_door_open','front_deck_right_door_open']:[gate];
    const save=(await fromBank(room)).serialize();
    for(let mask=0;mask<2**commands.length;mask++){
      const g=await restore(save);
      for(const [i,cmd] of commands.entries())if(mask&(1<<i))await check(g,cmd,/You open/);
      const open=doors(g);
      for(const [i,flag] of flags.entries())assert.equal(g.state.hasFlag(flag),Boolean(mask&(1<<i)));
      await check(g,'climb over the stone wall',feedback[room],wallTargets[room]);
      await check(g,'翻过石墙',feedback[wallTargets[room]],room);
      assert.deepEqual(doors(g),open);
      if(room===deck){
        await go(g,'d',front,1);await check(g,'w',/ascend the ramp/,deck);
      }else if(room===inside)await go(g,'w',mask?'bedroom':room,mask);
      else await go(g,'nw',mask?nw:room,mask);
    }
  });
}
