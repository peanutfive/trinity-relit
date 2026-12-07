import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base='base_of_tower',east='east_of_tower',crater='shallow_crater';
const north='north_of_tower',northeast='ne_of_tower';

export async function playEastTower({load,walk,saveReload,state,map,inspect,approaches,page,source,records}){
  const known=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);
  async function checkpoint(name,edges){
    const file=await saveReload(name);
    await map(await known(file),name+'-map',null,edges);
    return file;
  }
  approaches[east]={
    w:[[59,175],[37,173],[17,174]],
    nw:[[115,160],[94,144],[77,130]],
    n:[[239,175],[240,150],[240,128]],
    s:[[237,229],[236,250],[236,273]],
  };
  approaches[northeast]={s:[[235,195],[233,180],[231,158]]};
  approaches[north]={se:[[99,148],[78,133],[61,119]]};
  approaches[base].e=[[387,198],[425,194],[464,184]];
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[crater]={n:[[264,142],[286,118],[298,99],[294,81]],nw:[[38,141],[38,128],[48,119],[55,110]]};
  await load(source);
  await map(await known(source),'before-east-tower');
  await walk('e',east,'w');
  assert.equal(await page.locator('.compass').getAttribute('aria-label'),'北在上方');
  assert.ok((await state()).objects.every(object=>!object.id.endsWith(':crater')&&!object.id.endsWith(':foothills')));
  const first=await checkpoint('east-tower-from-base',[[base,east]]);
  await inspect('tower',/灰色的手指/,[72,110]);
  await inspect('mountains',/东方/,[438,104]);
  await saveReload('east-tower-after-observations');
  let northSlope;
  for(const [direction,destination,back] of [['s',crater,'n'],['n',northeast,'s'],['nw',north,'se']]){
    await load(first);
    const turn=(await state()).turns;
    await walk(direction,destination,back);
    if(destination===crater)northSlope=(await state()).player;
    await checkpoint('from-east-tower-on-'+direction,[[east,destination]]);
    await walk(back,east,direction);
    await walk('w',base,'e');
    assert.equal((await state()).turns,turn+60);
    records.push({roundTripFrom:east,via:destination,returnTo:base,turns:60});
  }
  await load(source);
  await walk('se',crater,'nw');
  const oldPath=(await state()).player;
  assert.ok(oldPath.x+100<northSlope.x,'浅坑西北旧小路与新北坡应有独立来向');
  await walk('nw',base,'se');
}
