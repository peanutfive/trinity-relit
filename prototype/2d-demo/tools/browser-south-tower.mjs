import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',south='south_of_tower',east='east_of_tower',crater='shallow_crater';
const southwest='sw_of_tower',west='west_of_tower',legacy='desert_5';

export async function playSouthTower({load,walk,saveReload,state,map,inspect,approaches,page,menu,click,source,records,evidence,device}){
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  async function checkpoint(name,edges){
    const file=await saveReload(name);
    await map(new Set((await saved(file)).visited),name+'-map',null,edges);
    return file;
  }
  approaches[south]={
    n:[[241,151],[241,136],[240,115]],ne:[[343,156],[362,139],[380,121]],
    e:[[416,171],[440,171],[464,171]],w:[[64,171],[39,171],[16,171]],
    nw:[[125,156],[111,138],[93,122]],
  };
  approaches[crater]={w:[[62,153],[43,150],[30,147],[16,144]],nw:[[38,141],[38,128],[48,119],[55,110]]};
  approaches[east]={sw:[[145,202],[113,224],[96,243],[79,257]]};
  approaches[legacy]={e:[[424,137],[449,136],[464,136]]};
  approaches[base].s=[[219,231],[218,255],[218,275]];
  approaches[west].se=[[301,222],[322,235],[337,243],[349,258],[361,274]];
  approaches[southwest]={e:[[416,163],[439,163],[464,164]]};
  await load(source);
  await map(new Set((await saved(source)).visited),'before-tower-south');
  await walk('s',south,'n');
  const first=await checkpoint('south-tower-from-base',[[south,base]]);
  await inspect('tower',/灰色的手指/,[240,97]);
  await inspect('mountains',/东方/,[448,98]);
  await inspect('road',/北.*塔.*南.*荒漠/,[282,231],'examine road',[250,205]);
  await saveReload('south-tower-after-observations');
  for(const [out,destination,back] of [['n',base,'s'],['ne',east,'sw'],['e',crater,'w'],['w',southwest,'e'],['nw',west,'se']]){
    await load(first);
    await walk(out,destination,back);
    const visit=await checkpoint('from-south-tower-on-'+out,[[south,destination]]);
    if(destination===crater){
      assert.equal((await saved(visit)).counters.crater_west_route,1);
      assert.equal((await state()).exits.find(exit=>exit.dir==='w')?.target,south);
    }
    await walk(back,south,out);
  }
  const oldCrater=join(evidence,'t135-east-tower-accepted',device+'-from-east-tower-on-s.json');
  const oldWest=process.env.PLAYED_LEGACY_WEST || join(evidence,'t136-tower-south','legacy-desert-5.json');
  assert.equal((await saved(oldCrater)).counters.crater_west_route,undefined);
  assert.equal((await saved(oldWest)).counters.crater_west_route,undefined);
  await load(oldCrater);
  await walk('w',legacy,'e',{moves:1,birdFollows:false});
  await saveReload('legacy-west-from-old-crater');
  await load(oldWest,{birdVisible:false});
  await walk('e',crater,'w',{moves:1});
  const oldRoute=await checkpoint('legacy-west-returned-to-crater',[[legacy,crater]]);
  assert.equal((await saved(oldRoute)).counters.crater_west_route,2);
  await walk('w',legacy,'e',{moves:1,birdFollows:false});
  records.push({legacySource:oldWest,priorCrater:oldCrater,west:legacy});
  await load(oldRoute);
  await walk('nw',base,'se');
  const modern=await saveReload('old-crater-return-to-tower-foot');
  assert.equal((await saved(modern)).counters.crater_west_route,1);
  if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
  else await page.keyboard.press('m');
  await click('[aria-label="恢复全图"]');
  await click('[data-room-id="shallow_crater"] .map-marker');
  assert.equal((await state()).map.selected,crater);
  const exits=await page.locator('.chapter-map-detail .map-route-summary').innerText();
  assert.doesNotMatch(exits,/西 · 西侧沙地|西 · 塔南/,'离开旧浅坑后不能继续标旧西口或泄露未到过的塔南');
  await click('.chapter-map-close');
  records.push({legacyMapAfterTower:exits});
}
