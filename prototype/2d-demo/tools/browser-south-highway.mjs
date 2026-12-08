import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const south='south_of_tower',highway='tower_south_highway',fork='tower_far_south_highway';

export async function playSouthHighway({load,walk,saveReload,watch,state,map,inspect,approaches,source,records}){
  const known=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);
  async function checkpoint(name,connections){
    const file=await saveReload(name);
    await map(await known(file),name+'-map',null,connections);
  }
  approaches[south]={s:[[240,220],[240,238],[240,255],[240,275]]};
  approaches[highway]={
    n:[[136,162],[143,150],[150,131],[154,117]],
    s:[[117,202],[104,226],[99,238],[93,254],[89,273]],
  };
  approaches[fork]={n:[[239,158],[239,147],[240,128],[240,111]]};
  await load(source);
  const initial=await state();
  await watch();
  await map(await known(source),'before-southern-highway');
  await walk('s',highway,'n');
  await checkpoint('south-highway-outbound',[[south,highway]]);
  await inspect('tower',/灰色的手指/,[156,99]);
  await inspect('road',/北.*高塔.*南.*荒漠/,[149,229],'examine road',[173,208]);
  await walk('s',fork,'n');
  await checkpoint('far-south-junction',[[south,highway],[highway,fork]]);
  await inspect('road',/弯向西北/,[139,133],'examine road',[144,158]);
  await inspect('south-road',/北.*高塔.*南.*荒漠/,[275,223],'examine south road',[246,200]);
  await inspect('trail',/通往东南/,[344,174],'examine trail',[323,195]);
  await walk('n',highway,'s');
  await walk('n',south,'s');
  await checkpoint('returned-to-tower-south',[[south,highway],[highway,fork]]);
  const final=await state();
  assert.equal(final.turns-initial.turns,85);
  assert.deepEqual(final.inventory,initial.inventory);
  assert.equal(final.score,initial.score);
  records.push({roundTrip:[south,highway,fork,highway,south],travelTurns:80,observations:5,elapsedSeconds:final.desertClock.seconds-initial.desertClock.seconds});
}

export async function playCrossroadsHighway({load,walk,saveReload,inspect,map,approaches,evidence,device,source,records}){
  const via='tower_crossroads_highway',crossroads='tower_desert_crossroads';
  const oldCrossroads=join(evidence,'t128-southern-final',device+'-first-crossroads.json');
  approaches[fork]={nw:[[183,143],[137,133],[95,126],[54,116]]};
  approaches[crossroads]={se:[[329,172],[369,187],[399,207],[418,229],[427,250],[439,268]]};
  approaches[via]={
    nw:[[157,147],[136,137],[122,130],[108,123]],
    se:[[362,241],[382,247],[408,260],[426,271]],
  };
  const arrivals=[];
  for(const route of [
    {start:source,room:fork,out:'nw',back:'se',expected:[382,247]},
    {start:oldCrossroads,room:crossroads,out:'se',back:'nw',expected:[148,142]},
  ]){
    await load(route.start);
    await walk(route.out,via,route.back);
    const receipt=records.findLast(row=>row.to===via);
    assert.deepEqual(receipt.feet,route.expected);
    const save=await saveReload('highway-from-'+route.room);
    const known=new Set(JSON.parse(await readFile(save)).engine.state.visited);
    await map(known,'map-highway-from-'+route.room,null,[[via,route.room]]);
    if(route.room===fork){
      await inspect('road',/西北.*东南|东南.*西北/,[270,199],'examine road',[286,218]);
    }else{
      await inspect('tower',/灰色的手指/,[290,97]);
      await inspect('mountains',/东方/,[398,100]);
    }
    await walk(route.back,route.room,route.out);
    await saveReload('returned-from-highway-to-'+route.room);
    arrivals.push({source:route.start,room:route.room,arrived:receipt.feet});
  }
  records.push({arrivals});
}
