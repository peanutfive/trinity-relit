import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base='base_of_tower',plain='ne_of_tower',north='north_of_tower';
const sand='tower_eastern_desert',foot='tower_eastern_foothills';

export async function playNortheastTower({load,walk,saveReload,state,map,inspect,approaches,page,source}){
  const known=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);
  approaches[base].ne=[[284,148],[314,137],[344,126]];
  approaches[plain]={
    sw:[[323,190],[345,175],[368,159]],w:[[407,195],[433,196],[461,197]],
    n:[[234,229],[231,255],[230,275]],ne:[[143,227],[123,249],[108,271]],
    nw:[[306,222],[330,249],[347,272]],
  };
  approaches[north]={...approaches[north],e:[[65,182],[44,177],[18,174]]};
  approaches[foot]={...approaches[foot],s:[[235,223],[235,249],[235,274]],sw:[[193,209],[162,231],[146,250],[129,268]]};
  approaches[sand]={...approaches[sand],se:[[346,220],[370,247],[389,269]]};
  await load(source);await map(await known(source),'base-before-northeast');
  await walk('ne',plain,'sw');
  const first=await saveReload('northeast-from-base');
  const compass=page.locator('.compass');
  assert.equal(await compass.getAttribute('aria-label'),'北在下方');
  await map(await known(first),'map-northeast-from-base',null,[[base,plain]]);
  await inspect('tower',/灰色的手指/,[369,99]);
  await inspect('mountains',/东方/,[65,135]);
  await walk('sw',base,'ne');
  for(const [out,there,back,spent] of [['w',north,'e',20],['n',foot,'s',30],['ne',foot,'sw',30],['nw',sand,'se',30]]){
    await load(first);
    await walk(out,there,back);
    const visit=await saveReload('from-northeast-on-'+out);
    await map(await known(visit),'map-from-northeast-on-'+out,null,[[plain,there]]);
    await walk(back,plain,out,{moves:spent});
  }
  assert.equal((await state()).room,plain);
}
