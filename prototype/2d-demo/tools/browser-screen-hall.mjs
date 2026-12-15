import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const flag='back_yard_screen_door_open';
const screens={
  spare_room:{feet:[78,139],closed:[52,132],open:[63,138],openHandle:[52,155],closeHandle:[64,159],
    passage:[49,146],dir:'w',to:'back_yard'},
  back_yard:{feet:[368,133],closed:[408,122],open:[395,125],openHandle:[408,150],closeHandle:[395,151],
    passage:[409,147],dir:'e',to:'spare_room'},
};

export async function playScreenHall({towardBedroom,start,save,load,state,action,inspect,windowLens,equip,
  clear,click,shot,point,crossRooms}){
  const isOpen=async()=>(await state()).flags.includes(flag);
  const wall='touch wall';
  async function saveFocus(name,expected){
    const file=await save(name);
    const state=JSON.parse(await readFile(file)).engine.state;
    assert.equal(state.counters.binoculars_shore_target,expected);
    return file;
  }
  async function screenChoice(id,cmd,pattern){
    await clear();const s=await state(),d=screens[s.room],open=await isOpen();
    await inspect('examine screen door',d.feet,open?d.open:d.closed,{next:id,caption:open?/开/:/关|闭/});
    await shot(s.room+'-'+id.slice(1)+'-'+(open?'open':'closed'));
    await action(cmd,()=>click(id),{caption:pattern});
    assert.equal(await isOpen(),open,'细看门没有开关门');
  }
  async function focus(change){
    await equip();const s=await state(),d=screens[s.room],open=await isOpen();
    await inspect('look at screen door through binoculars',d.feet,open?d.open:d.closed,
      {focus:change,photo:s.room+'-'+(open?'open':'closed')+'-screen-focus'});
  }
  async function toggle(open){
    await clear();const d=screens[(await state()).room];assert.equal(await isOpen(),!open);
    await action((open?'open':'close')+' screen door',()=>point(...(open?d.openHandle:d.closeHandle)));
    assert.equal(await isOpen(),open);
  }
  async function crossScreen(){
    assert.ok(await isOpen());const d=screens[(await state()).room];
    await action(d.dir,()=>point(...d.passage),{to:d.to});
  }
  const peek=()=>screenChoice('#screen-peek','look through screen door',/看不清|看不到/);
  const knock=open=>screenChoice('#room-screen-knock','knock on screen door',open?/开/:/应门|回应|应答/);
  await start('t228-release','kitchen-before-outer-door','kitchen');
  const source=await save('kitchen-before-screen-and-hall');
  await crossRooms(towardBedroom.slice(1,3));const firstSpare=await save('spare-room-before-screen');
  assert.equal(await isOpen(),false);
  await knock(false);await peek();await focus(true);await toggle(true);await crossScreen();
  const outside=await saveFocus('back-yard-after-screen',22);await focus(false);await knock(true);await toggle(false);
  await peek();await toggle(true);await crossScreen();await save('spare-room-after-screen');
  await load(outside);await toggle(false);await knock(false);
  await load(firstSpare);await focus(true);await toggle(true);await focus(false);

  await load(source);await windowLens(true,'kitchen-before-icehouse');
  await clear();await action('open outer door',()=>point(42,172));await action('w',()=>point(39,178),{to:'hallway'});
  const noWindow=async()=>{
    const s=await state();
    assert.ok(!s.objects.some(o=>o.actions?.some(a=>/window/.test(a.command))),s.room+' 实景中没有窗');
  };
  await noWindow();await save('hall-before-icehouse');
  await action('w',()=>point(118,181),{to:'icehouse'});await noWindow();await shot('icehouse-natural-light');
  assert.ok(!(await state()).inventory.some(id=>['lantern','splinter'].includes(id)));
  await inspect(wall,[215,104],[215,54],{caption:/凉|冷|湿/});
  const icehouse=await saveFocus('icehouse-after-touching-wall',41);
  await action('e',()=>point(375,130),{to:'hallway'});await noWindow();
  await action('e',()=>point(320,160),{to:'kitchen'});await windowLens(false,'kitchen-after-icehouse');
  await saveFocus('kitchen-after-icehouse',41);
  await load(icehouse);
  await inspect(wall,[215,104],[215,54],{next:'#room-check-ice',caption:/凉|冷|湿/});
  await action('examine ice',()=>click('#room-check-ice'),{cost:0,caption:/冰/});
  await inspect(wall,[215,104],[215,54],{cost:0,caption:/凉|冷|湿/});
  await inspect(wall,[215,104],[215,54],{caption:/凉|冷|湿/});
}
