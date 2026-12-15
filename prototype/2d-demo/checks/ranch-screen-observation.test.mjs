import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {parseRanchScreenObservation} from '../ranch-screen-observation.js';

async function fromBedroom(){
  const engine=createPrologueSession(), messages=[];
  engine.ui.text=line=>messages.push(line);
  await engine.transitionChapter({to:'ranch',roomCandidates:['bedroom']});
  async function act(command,room,turns=1){
    const before=engine.state.turns;
    messages.length=0;
    await engine.processInput(command);
    assert.equal(engine.state.turns-before,turns,command);
    assert.equal(engine.state.room,room,command);
    return messages.join('\n');
  }
  await act('w','spare_room');
  return {engine,act};
}

test('经过备用房与后院，两侧能隔着关拢的纱门看、听，闭门受阻不耗回合',async()=>{
  const {engine,act}=await fromBedroom();
  const inventory=engine.state.inventoryList();
  assert.match(await act('examine door','spare_room'),/screen door is closed/);
  assert.match(await act('look through screen door','spare_room'),/Little can be seen/);
  assert.match(await act('倾听纱门','spare_room'),/screen door is silent/);
  assert.match(await act('w','spare_room',0),/screen door is closed/);
  await act('open door','spare_room');
  await act('w','back_yard');
  assert.match(await act('examine screen door','back_yard'),/screen door is open/);
  assert.match(await act('look in door','back_yard'),/Little can be seen/);
  await act('close screen door','back_yard');
  await engine.deserialize(engine.serialize());
  assert.match(await act('e','back_yard',0),/screen door is closed/);
  assert.match(await act('透过纱门','back_yard'),/Little can be seen/);
  assert.match(await act('listen to door','back_yard'),/screen door is silent/);
  await act('open door','back_yard');
  await act('e','spare_room');
  assert.match(await act('触摸纱门','spare_room'),/Fiddling with the screen door/);
  await act('e','bedroom');
  assert.deepEqual(engine.state.inventoryList(),inventory);
});

test('后院石墙可以观察或试着攀爬；朝被墙挡住的四个方向走保留当前回合',async()=>{
  const {engine,act}=await fromBedroom();
  await act('open door','spare_room');
  await act('w','back_yard');
  const score=engine.state.score,flags=new Set(engine.state.flags);
  for(const command of ['examine stone wall','look over the wall','观察围墙'])
    assert.match(await act(command,'back_yard'),/three or four feet high/);
  assert.match(await act('攀爬石墙','back_yard'),/too narrow/);
  assert.match(await act('search wall','back_yard'),/don't see anything unusual/);
  assert.match(await act('look in wall','back_yard'),/patch of dust/);
  for(const dir of ['n','ne','sw','w'])assert.match(await act(dir,'back_yard',0),/stone wall blocks/);
  assert.equal(engine.state.score,score);
  assert.deepEqual(new Set(engine.state.flags),flags);
  assert.equal(parseRanchScreenObservation({room:'nw_ranch'},'examine wall'),null);
  assert.equal(parseRanchScreenObservation({room:'spare_room'},'examine map'),null);
});

test('推拉、敲击和透视都不会自己打开纱门，门内外焦点随身',async()=>{
  const {engine,act}=await fromBedroom(),s=engine.state;
  const lens='look at screen door through binoculars',key='back_yard_screen_door_open';
  s.take('binoculars');
  assert.match(await act(lens,'spare_room'),/focus the binoculars on the screen door/);
  assert.equal(s.cnt('binoculars_shore_target'),22);
  for(const [room,dir,to] of [['spare_room','w','back_yard'],['back_yard','e','spare_room']]){
    if(s.hasFlag(key))await act('close screen door',room);
    assert.match(await act('knock on screen door',room),/no answer/);
    assert.match(await act('look through screen',room),/screen door.*Little can be seen/);
    assert.match(await act('push screen door',room),/accomplish nothing/);
    assert.match(await act('pull screen door',room),/no desirable effect/);
    assert.ok(!s.hasFlag(key));
    await act('open screen door',room);
    assert.match(await act('敲纱门',room),/already open/);
    assert.match(await act(lens,room),/^It appears/);
    await act(dir,to);
    assert.match(await act(lens,to),/^It appears/);
  }
});
