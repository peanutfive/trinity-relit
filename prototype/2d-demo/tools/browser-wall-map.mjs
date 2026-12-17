import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const map=[[322,86],[322,33]],wall=[[378,78],[378,32]];
const spareFloor=[[311,225],[311,242]],bedroomFloor=[[104,241],[104,255]];
// Keep the normal landing clear of the bird when going north for the second time.
const south=['s','spare_room',[236,205],[236,252]],north=['n','bathroom',[228,83],[228,45]];
export async function playWallMap({start,save,load,state,action,inspect,equip,clear,click,shot,page,
  crossRooms,towardBedroom,towardFrontDoor,windowLens}){
  async function saveFocus(name,expected){
    const file=await save(name);
    assert.equal(JSON.parse(await readFile(file)).engine.state.counters.binoculars_shore_target,expected,name);
    return file;
  }
  async function choice(id,command,caption,photo){
    await clear();
    assert.ok(!(await state()).objects.some(o=>o.actions?.some(a=>a.command==='look at wall through binoculars')));
    const next='#ranch-map-'+id;
    await inspect('examine map',...map,{next,caption:/附带|盒装|地图/});
    assert.equal(await page.locator('.location').isVisible(),false,'左侧特写不应被地名卡覆盖');
    if(photo)await shot(photo);
    await action(command,()=>click(next),{caption});
    assert.equal(await page.locator('.location').isVisible(),true,'挂图特写收起后恢复地名卡');
    assert.equal((await state()).objects.filter(o=>o.id==='spare_room:wall-map').length,1);
  }
  async function lens(item,target,focus,photo){
    await equip();
    await inspect('look at '+item+' through binoculars',...target,{focus,photo});
  }

  await start('t236-final','bathroom-window-in-focus','bathroom');
  await crossRooms([south]);await shot('spare-from-bathroom');
  const arrival=await saveFocus('spare-before-map',41);
  await choice('behind','look behind map',/没|无|空/,'map-first-look');
  await saveFocus('spare-after-first-map',41);
  assert.ok((await state()).observed.includes('spare_room:wall-map'));
  await choice('take','take map',/墙|固定/,'map-revisited');
  await choice('under','look under map',/没|无|空|看不/);
  await saveFocus('spare-map-still-hanging',41);
  await load(arrival);await windowLens(false);
  await lens('map',map,true,'spare-map-focus');await saveFocus('spare-focused-map',45);
  await lens('map',map,false,'spare-map-after-reload');
  await lens('wall',wall,true,'spare-wall-focus');await saveFocus('spare-focused-wall',28);
  await lens('wall',wall,false);await windowLens(true);await lens('map',map,true);

  await start('t230-final','spare-room-before-screen','spare_room');
  await lens('floor',spareFloor,true,'spare-floor-focus');await saveFocus('spare-focused-floor',24);
  await crossRooms([towardBedroom.at(-1)]);await lens('floor',bedroomFloor,false,'bedroom-keeps-floor');
  await crossRooms([towardFrontDoor[0]]);await lens('floor',spareFloor,false);
  await lens('map',map,true);await crossRooms([north,south]);await lens('map',map,false);
  await windowLens(true);await shot('spare-path-back-to-bathroom');
  await crossRooms([north]);await windowLens(false);
  await crossRooms([south]);await lens('map',map,true);await saveFocus('spare-map-after-two-neighbours',45);
}
