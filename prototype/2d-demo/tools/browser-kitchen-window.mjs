import assert from 'node:assert/strict';
import {roomWindows} from '../ranch-windows.js';

const openFlag='hallway_outer_door_open';
const doors={
  kitchen:{stand:[90,155],closed:[41,150],open:[51,147],handleClosed:[42,172],handleOpen:[52,168],exit:[39,178],dir:'w',to:'hallway'},
  hallway:{stand:[275,137],closed:[318,138],open:[307,131],handleClosed:[321,163],handleOpen:[307,158],exit:[320,160],dir:'e',to:'kitchen'},
};

export async function playKitchenWindow({towardBedroom,towardFrontDoor,start,save,load,state,action,inspect,
  windowLens,windowChoice,clear,click,shot,point,crossRooms,page}){
  const changedOnVisit={knife:'cupboard'};
  const isOpen=async()=>(await state()).flags.includes(openFlag);
  async function knock(open){
    const s=await state(),door=doors[s.room];
    assert.equal(await isOpen(),open);
    await inspect('examine outer door',door.stand,open?door.open:door.closed,{next:'#room-outer-knock',caption:open?/开/:/关|闭/});
    await shot(s.room+'-'+(open?'open':'closed')+'-knock-choice');
    await action('knock on outer door',()=>click('#room-outer-knock'),{caption:open?/开/:/应门|应答|回应/});
    assert.equal(await isOpen(),open,'敲门后门态保持');
  }
  async function toggle(open){
    const door=doors[(await state()).room];
    assert.equal(await isOpen(),!open);
    await action((open?'open':'close')+' outer door',()=>point(...(open?door.handleClosed:door.handleOpen)));
    assert.equal(await isOpen(),open);
  }
  async function pass(){
    const door=doors[(await state()).room];
    assert.ok(await isOpen());
    await action(door.dir,()=>point(...door.exit),{to:door.to});
  }
  await start('t226-final','early-room-with-glasses','se_room');
  const source=await save('southeast-before-five-windows');
  await windowLens(true,'southeast-first-focus');
  for(const [direction,route] of [['outward',towardBedroom],['return',towardFrontDoor]]){
    for(const leg of route){
      await crossRooms([leg]);
      const scene=await state(),room=scene.room;
      if(room==='nw_room')assert.ok(!scene.objects.some(o=>o.actions?.some(a=>a.command==='examine outer door')));
      if(direction==='outward'){
        const canvas=await page.locator('canvas').boundingBox(),card=await page.locator('.location').boundingBox();
        const [[x1,y1],,[x2,y2]]=roomWindows[room].regions[0];
        assert.ok(card.x+card.width<=canvas.x+canvas.width*x1/480||card.x>=canvas.x+canvas.width*x2/480
          ||card.y+card.height<=canvas.y+canvas.height*y1/288||card.y>=canvas.y+canvas.height*y2/288,
          room+' 的地名卡不能遮住窗框');
        await shot(room+'-window-from-entry');
      }
      await windowLens(false,room+'-'+direction+'-window');
      if(room==='bedroom')await save('bedroom-after-five-windows',changedOnVisit);
    }
  }
  await save('southeast-after-five-windows',changedOnVisit);
  await load(source);await clear();await crossRooms([towardBedroom[0]]);
  await save('kitchen-before-outer-door',changedOnVisit);
  await knock(false);await toggle(true);await knock(true);await pass();
  await toggle(false);await save('hallway-closed-outer-door',changedOnVisit);await knock(false);
  await toggle(true);await pass();await save('kitchen-returned-from-hallway',changedOnVisit);
  await load(source);
  const actions=[['#room-window-push','push window',/推|动/],['#room-window-through','look through window',/看不|看清/],
    ['#room-window-listen','listen to window',/动静|声音/]];
  for(const [i,option] of actions.entries()){
    await crossRooms([towardBedroom[i]]);
    await windowChoice(...option);
  }
}
