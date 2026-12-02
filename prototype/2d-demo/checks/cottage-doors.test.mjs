import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {cottageDoorView} from '../cottage-doors.js';

function session(){
  const output=[];
  const engine=createPrologueSession({ui:{text:t=>output.push(t),system:t=>output.push(t),location(){},inventory(){},userInput(){}}});
  return {engine,async step(input,room,cost,pattern){
    const {turns,score}=engine.state;
    output.length=0;
    await engine.processInput(input);
    assert.equal(engine.state.room,room,input);
    assert.equal(engine.state.turns,turns+cost,input);
    assert.equal(engine.state.score,score,input);
    if(pattern)assert.match(output.join('\n'),pattern,input);
  }};
}

test('两扇门的四种状态、明确跨门和普通移动、成功往返各自保存',async()=>{
  const {engine,step}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  await step('ne','chasms_brink',1);
  await step('ne','bluff',1,/To the east stands/);
  await step('out','bluff',0,/already outside/);
  await step('e','bluff',0,/front door is closed/);
  await step('in','bluff',0,/front door is closed/);
  await step('enter front door','bluff',1,/front door is closed/);
  await step('enter cottage','bluff',1,/front door is closed/);
  await step('查看前门','bluff',1,/front door is closed/);
  await step('push front door','bluff',1,/wouldn't do anything useful/);
  await step('打开前门','bluff',1,/open the front door/);
  await step('open front door','bluff',1,/already open/);
  await step('in','cottage',1,/Another door leading east is closed/);
  await step('out','cottage',0,/Which way/);
  await step('in','cottage',0,/already inside/);
  await step('enter cottage','cottage',1,/already in the cottage/);
  await step('open door','cottage',0,/Which door/);
  await step('close front door','cottage',1,/close the front door/);
  await step('look','cottage',1,/both closed/);
  await step('w','cottage',0,/front door is closed/);
  await step('e','cottage',0,/back door is closed/);
  await step('打开后门','cottage',1,/open the back door/);
  await step('look','cottage',1,/Another door leading west is closed/);
  await step('open front door','cottage',1,/open the front door/);
  await step('look','cottage',1,/both wide open/);
  await step('e','herb_garden',1,/open back door/);
  await step('close back door','herb_garden',1,/close the back door/);
  await step('w','herb_garden',0,/back door is closed/);
  await step('enter cottage','herb_garden',1,/back door is closed/);
  await step('in','herb_garden',0,/Which way do you want to go in/);
  await step('out','herb_garden',0,/already outside/);
  await step('examine gate','herb_garden',0,/see that here/);
  await step('examine front door','herb_garden',0,/any front door/);
  await step('看百里香','herb_garden',1,/before the toadstool ruined it/);
  await step('摘取百里香','herb_garden',1,/much thyme left/);
  await step('examine herbs','herb_garden',1,/parallel rows/);
  await step('pick herbs','herb_garden',1,/nice and symmetrical/);
  assert.equal(engine.state.itemAt('thyme'),'herb_garden');
  const next=session();await next.engine.deserialize(engine.serialize());
  const s=next.engine.state;
  assert.equal(cottageDoorView(s).frontOpen,true);
  assert.equal(cottageDoorView(s).backOpen,false);
  assert.equal(next.engine.currentRoom().exits(s).w.rememberedTo,'cottage');
  await next.step('open garden door','herb_garden',1,/open the back door/);
  await next.step('enter garden door','cottage',1,/both wide open/);
  await next.step('w','bluff',1,/front door is open/);
});

test('穿越拱架确实翻面，断崖两条归路与前后门按新的实地方向往返',async()=>{
  const {engine,step}=session();
  await engine.transitionChapter({to:'wabe',roomCandidates:['south_bog']});
  for(const cmd of ['move log','take splinter','e','s','se','w','n','u','s','d'])await engine.processInput(cmd);
  assert.equal(engine.state.flipped,true);
  for(const cmd of ['e','nw','w','n','ne'])await engine.processInput(cmd);
  assert.equal(engine.state.room,'chasms_brink');
  await step('ne','promontory',1);
  await step('sw','chasms_brink',1);
  await step('nw','bluff',1,/To the west stands/);
  await step('se','chasms_brink',1);
  await step('nw','bluff',1);
  await step('sw','craters_edge',1);
  await step('ne','bluff',1);
  await step('w','bluff',0,/closed/);
  await step('enter cottage','bluff',1,/long way to fall/);
  await step('open front door','bluff',1,/open/);
  await step('w','cottage',1,/Another door leading west is closed/);
  await step('open back door','cottage',1,/open/);
  await step('w','herb_garden',1,/back door is open/);
  await step('enter cottage','herb_garden',1,/tall fence/);
  await step('e','cottage',1);
  await step('e','bluff',1);
});

test('没有门态的真实旧格式可在原室开门；已保存的草药、物品和地图记忆不因初始化改变',async()=>{
  const first=session();await first.engine.transitionChapter({to:'wabe',roomCandidates:['herb_garden']});
  await first.engine.processInput('search refuse');
  await first.engine.processInput('take garlic');
  const save=first.engine.serialize();
  const {engine,step}=session();await engine.deserialize(save);
  assert.equal(engine.state.carrying('garlic'),true);
  assert.equal(engine.state.visited.has('herb_garden'),true);
  assert.equal(cottageDoorView(engine.state.serialize()).backOpen,false);
  await step('enter front door','herb_garden',0,/any front door/);
  await step('open back door','herb_garden',1);
  await step('enter back door','cottage',1);
  assert.equal(engine.state.carrying('garlic'),true);
});
