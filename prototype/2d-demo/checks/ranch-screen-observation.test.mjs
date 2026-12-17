import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {parseRanchScreenObservation} from '../ranch-screen-observation.js';
import {cornerChoices} from '../ranch-yard-observation.js';
import {ranchDoorObservationChoices,ranchDoorDetailNoun,doorDetailPosition} from '../ranch-door-inspection.js';

test('牧场铁门特写避让人物和两侧地点名',()=>{
  for(const portrait of [true,false]){
    const {x}=doorDetailPosition('back_yard',368,170,portrait);
    assert.ok(x>130&&x+170<348,'纱门特写不能挡住西北门边的走鹃和门前的玩家');
  }
  for(const room of ['nw_ranch','back_yard'])for(const portrait of [false,true]){
    for(const width of [125,167,206])for(const px of [120,142,205,236,251,308]){
      const {x,y}=doorDetailPosition(room,px,width,portrait);
      assert.ok(x>px+13||x+width<px-13);
      assert.ok(x>0&&x+width<480);
      if(!portrait)assert.ok(y>40||(room==='nw_ranch'?x+width<400:x>80));
    }
  }
});

test('在后院环顾时，西北通铁门，东侧是纱门，南侧能看见走廊',async()=>{
  const {engine,act}=await fromBedroom(),yard='back_yard';
  await act('open screen door','spare_room');await act('w',yard);
  const s=engine.state,[nw,east,south]=cornerChoices(s,'look');
  assert.match(await act(nw.command,yard),/iron gate that way/);
  assert.match(await act(cornerChoices(s,nw.command)[0].command,yard),/gray finger/);
  assert.match(await act(east.command,yard),/screen door that way/);
  assert.match(await act(south.command,yard),/hallway that way/);
  assert.match(await act('向西南看',yard),/stone wall that way/);
  assert.match(await act('look northeast',yard),/ranch house that way/);
  await act('s','hallway');await act('n',yard);
  assert.equal(s.hasFlag('back_yard_screen_door_open'),true);
  assert.equal(s.hasFlag('back_yard_iron_gate_open'),false);
});

test('纱门和铁门各自的门底与门后视野随门态变化，观察不改门闩',async()=>{
  const {engine,act}=await fromBedroom(),yard='back_yard';
  await act('open screen door','spare_room');await act('w',yard);
  const screen='back_yard_screen_door_open',gate='back_yard_iron_gate_open';
  const underDoor=ranchDoorObservationChoices(engine.state,'look through screen door').find(a=>a.id==='yard-screen-under');
  assert.equal(underDoor.command,'look under screen door');
  assert.equal(ranchDoorDetailNoun(engine.state,underDoor.command),'screen door');
  assert.equal(ranchDoorDetailNoun(engine.state,'look under gate'),'iron gate');
  for(const open of [true,false]){
    if(!open){await act('close screen door',yard);await act('open gate',yard);}
    assert.match(await act(underDoor.command,yard),/under the screen door/);
    assert.match(await act('查看门底铁门',yard),/under the iron gate/);
    assert.match(await act('look over screen door',yard),open?/screen door is open/:/screen door is closed/);
    assert.match(await act('look behind screen door',yard),/Little can be seen/);
    assert.match(await act('look behind iron gate',yard),open?/iron gate is closed/:/Little can be seen/);
    assert.match(await act('climb gate',yard),/impossible/);
    for(const cmd of ['pull gate','push gate'])assert.match(await act(cmd,yard),/iron gate wouldn't/);
    await engine.deserialize(engine.serialize());
    assert.equal(engine.state.hasFlag(screen),open);assert.equal(engine.state.hasFlag(gate),!open);
  }
});

test('由浅坑抵达牧场，望向公路、远塔与门口只观察不走路',async()=>{
  const engine=createPrologueSession(),messages=[];
  engine.ui.text=line=>messages.push(line);
  await engine.transitionChapter({to:'desert',roomCandidates:['shallow_crater']});
  await engine.processInput('se');
  const s=engine.state;
  assert.equal(s.room,'nw_ranch');
  const [road,gate]=cornerChoices(s,'look'),[tower]=cornerChoices(s,road.command);
  for(const [cmd,re] of [[road.command,/paved road that way/],[gate.command,/iron gate that way/],
    [tower.command,/gray finger/],['look nw',/paved road/],['向东南看',/iron gate/],['look north',/desert that way/]]){
    const before=s.turns;
    messages.length=0;await engine.processInput(cmd);
    assert.match(messages.join(' '),re,cmd);
    assert.equal(s.turns,before+1);assert.equal(s.room,'nw_ranch');
  }
  assert.equal(s.hasFlag('back_yard_iron_gate_open'),false);
  assert.equal(parseRanchScreenObservation(s,'look behind screen door'),null);
  assert.deepEqual(cornerChoices({room:'hallway'},'look'),[]);
  assert.equal(cornerChoices({room:'back_yard'},'look').length,3);
});

test('铁门两侧共用门态，门外推拉、俯视和看门后不自动开门',async()=>{
  const {engine,act}=await fromBedroom(),room='nw_ranch',yard='back_yard';
  await act('open screen door','spare_room');
  await act('w',yard);await act('open iron gate',yard);await act('nw',room);
  const peek='look through iron gate';
  const under=ranchDoorObservationChoices(engine.state,peek).find(o=>o.id==='yard-gate-under');
  assert.equal(under.command,'look under gate');
  assert.equal(ranchDoorDetailNoun(engine.state,under.command),'iron gate');
  for(const open of [true,false]){
    if(!open)await act('close gate',room);
    for(const cmd of [peek,'look behind gate','探看门后铁门'])
      assert.match(await act(cmd,room),open?/Little can be seen/:/iron gate is closed/);
    assert.match(await act(under.command,room),/under the iron gate/);
    assert.match(await act('look over gate',room),open?/iron gate is open/:/iron gate is closed/);
    for(const cmd of ['push gate','pull gate','拉铁门'])
      assert.match(await act(cmd,room),/anything useful/);
    assert.match(await act('climb gate',room),/impossible/);
    assert.equal(engine.state.hasFlag('back_yard_iron_gate_open'),open);
    await engine.deserialize(engine.serialize());
  }
  await act('se',room,0);await act('in',room,0);
  await act('open gate',room);await act('se',yard);await act('close gate',yard);
  await act('nw',yard,0);
});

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
