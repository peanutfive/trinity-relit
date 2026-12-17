import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const basin=[[215,111],[199,78]];
const mark=[[137,110],[121,87]];
const floor=[[104,241],[104,255]];
export async function playInteriorDetail({start,save,load,state,action,inspect,equip,clear,click,shot,point,page,
  device,crossRooms,towardBedroom,windowChoice,windowLens,walkWithKeys}){
  async function checkpoint(name,focus){
    const file=await save(name);
    const actual=JSON.parse(await readFile(file)).engine.state.counters.binoculars_shore_target;
    assert.equal(actual,focus,name);
    return file;
  }
  async function basinLens(focus,photo){
    await clear();
    await inspect('examine sink',...basin,{next:'#basin-focus'});
    await action('look at sink through binoculars',()=>click('#basin-focus'),{focus,photo});
  }
  async function markChoice(next,cmd,caption,photo){
    await clear();
    await inspect('examine corner',...mark,{next},[137,137]);
    assert.equal(await page.locator('.location').isVisible(),false,'放大查看印迹时地名卡不可遮挡浅色板缝');
    if(photo)await shot(photo);
    await action(cmd,()=>click(next),{caption});
    assert.equal(await page.locator('.location').isVisible(),true,'离开特写应恢复地名卡');
  }
  async function markLens(focus,photo){
    await equip();
    await inspect('look at corner through binoculars',...mark,{focus,photo},[137,137]);
  }

  await start('t234-final','early-bathroom-with-bandage','bathroom');
  const entry=await save('before-bathroom-window');
  await shot('bathroom-from-doorway');
  await windowChoice('#room-window-knock','knock on glass',/用|意义|必要|无益|无济|白费/,'bathroom-window-choices');
  await windowChoice('#room-window-through','look through window',/看不|看清|看见|看到/);
  await windowChoice('#room-window-push','push window',/推|动|放弃/);
  await windowChoice('#room-window-listen','listen to window',/静|声音/);

  await load(entry);await windowLens(true,'bathroom-window-focus');
  await checkpoint('bathroom-window-in-focus',41);await windowLens(false);
  await basinLens(true,'bathroom-basin-focus');await checkpoint('bathroom-basin-in-focus',42);
  await basinLens(false);await windowLens(true);
  await action('put binoculars in sink',async()=>{
    if(device==='touch')return point(...basin[1]);
    await walkWithKeys('bathroom',[basin[0]]);
    assert.equal((await state()).nearby,'洗手池');await page.keyboard.press('f');
  },{lost:['binoculars']});
  await save('bathroom-glasses-in-basin',{binoculars:'ranch_basin'});
  await clear();await inspect('examine sink',...basin,{next:'#basin-take-binoculars'});
  await action('take binoculars from sink',()=>click('#basin-take-binoculars'),{gained:['binoculars']});
  await save('bathroom-glasses-recovered');

  await start('t230-final','spare-room-before-screen','spare_room');
  await windowLens(true);
  await crossRooms([['n','bathroom',[228,83],[228,45]]]);await windowLens(false);
  await crossRooms([['s','spare_room',[236,205],[236,252]],towardBedroom.at(-1)]);
  await windowLens(false,'bedroom-after-bathroom');
  const bedroom=await checkpoint('bedroom-before-mark',41);
  await markLens(true,'bedroom-mark-focus');await checkpoint('bedroom-mark-in-focus',43);await markLens(false);
  await inspect('look at floor through binoculars',...floor,{focus:true,photo:'bedroom-floor-focus'});
  await checkpoint('bedroom-floor-in-focus',24);await markLens(true);await windowLens(true);
  await load(bedroom);
  await markChoice('#bedroom-listen','listen to corner',/静|声|动静/,'bedroom-mark-choices');
  await markChoice('#bedroom-approach','enter corner',/近|靠|旁/);
  await save('bedroom-after-approaching');
}
