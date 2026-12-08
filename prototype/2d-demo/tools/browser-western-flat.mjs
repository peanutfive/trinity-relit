import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_western_desert',south='south_of_tower',middle='tower_south_highway';
const link='tower_crossroads_highway',flank='sw_of_tower',road='tower_southwest_road',crossing='tower_desert_crossroads';
const opposite={n:'s',ne:'sw',e:'w',se:'nw',s:'n',sw:'ne',w:'e',nw:'se'};

export async function playWesternFlat({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device}){
  const file=(directory,name)=>join(evidence,directory,device+'-'+name+'.json');
  const saved=async path=>JSON.parse(await readFile(path)).engine.state;
  const known=async path=>new Set((await saved(path)).visited);
  const originNumbers={[south]:1,[middle]:2,[link]:3,[flank]:4,[road]:5,[crossing]:6};
  const startingPoints={
    [south]:source,[middle]:file('t137t138-highway-accepted','south-highway-outbound'),
    [link]:file('t139-highway-accepted','highway-from-tower_desert_crossroads'),
    [flank]:file('t127-final','tower-flank-junction'),
    [road]:file('t129-highway-final','highway-from-flank'),
    [crossing]:file('t128-southern-final','first-crossroads'),
  };
  approaches[south]={sw:[[147,223],[127,241],[115,252],[103,264]]};
  approaches[middle]={
    sw:[[70,230],[49,244],[29,258]],w:[[60,175],[36,175],[16,176]],nw:[[100,150],[80,137],[65,122]],
  };
  approaches[link]={
    n:[[231,158],[230,140],[229,121]],ne:[[343,150],[362,137],[378,123]],e:[[413,171],[440,171],[463,171]],
  };
  approaches[flank]={
    s:[[222,184],[202,214],[174,236],[168,255],[168,274]],
    se:[[251,195],[274,201],[298,204],[312,212],[331,220],[350,226]],
  };
  approaches[road]={
    e:[[420,173],[444,173],[461,173]],se:[[401,261],[421,264],[435,266],[447,267]],s:[[237,231],[237,255],[237,275]],
  };
  approaches[crossing]={e:[[413,159],[439,159],[461,159]]};
  approaches[flat]={
    n:[[252,156],[246,147],[239,141],[239,119]],ne:[[347,162],[356,149],[364,138],[379,123]],
    e:[[427,160],[434,169],[440,174],[463,176]],se:[[348,225],[355,237],[360,247],[378,261]],
    s:[[253,234],[247,244],[240,250],[240,274]],sw:[[134,229],[130,241],[122,251],[108,263]],
    w:[[54,159],[45,167],[40,173],[17,176]],nw:[[118,155],[112,142],[101,136],[83,122]],
  };
  // Each row uses a real entrance. Alternatives are the original destinations seen across seeds.
  const visits=[
    [south,'sw','ne',[south]], [middle,'sw','ne',[middle]], [middle,'w','e',[middle]],
    [middle,'nw','se',[middle]], [link,'n','s',[link]], [link,'ne','sw',[link]],
    [link,'e','w',[link]], [flank,'se','n',[flank]], [flank,'s','nw',[flank]],
    [road,'e','ne',[middle,south]], [road,'se','w',[road]], [road,'s','n',[road]],
    [crossing,'e','w',[crossing]],
  ];
  let southArrival;
  for(const [origin,enter,leave,targets] of visits){
    await load(startingPoints[origin]);
    await walk(enter,flat,opposite[enter]);
    const receipt=await saveReload('flat-from-'+origin+'-'+enter);
    assert.equal((await saved(receipt)).counters.western_highway_desert_origin,originNumbers[origin]);
    await map(await known(receipt),'map-from-'+origin+'-'+enter,null,[[origin,flat]]);
    if(origin===south){
      southArrival=receipt;
      await inspect('tower',/灰色的手指/,[354,97]);
      await inspect('mountains',/东方/,[423,98]);
    }
    await walk(leave,targets,opposite[leave],{moves:30});
    const destination=(await state()).room;
    records.push({origin,enter,leave,allowedDestinations:targets,destination});
  }
  for(const [leave,targets] of [['n',[road,flank]],['w',[road,crossing]]]){
    await load(southArrival);
    await walk(leave,targets,opposite[leave],{moves:30});
    const last=await saveReload('returned-from-southern-origin-on-'+leave);
    await map(await known(last),'map-after-return-'+leave,null,[[flat,(await state()).room]]);
    records.push({origin:south,leave,allowedDestinations:targets,destination:(await state()).room});
  }
  assert.equal(new Set(visits.map(([o,d])=>o+'/'+d)).size,13);
}
