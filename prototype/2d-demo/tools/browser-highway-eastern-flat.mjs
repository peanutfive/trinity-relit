import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_eastern_desert',south='south_of_tower',middle='tower_south_highway',fork='tower_far_south_highway';
const opposite={se:'nw',e:'w',ne:'sw',nw:'se',w:'e',sw:'ne'};

export async function playHighwayEasternFlat({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device,page}){
  const previous=name=>join(evidence,'t137t138-highway-accepted',device+'-'+name+'.json');
  const starts={[south]:source,[middle]:previous('south-highway-outbound'),[fork]:previous('far-south-junction')};
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  const visited=async file=>new Set((await saved(file)).visited);
  const originNumbers={[south]:1,[middle]:2,[fork]:3};
  approaches[south]={se:[[330,226],[350,242],[362,252],[373,263]]};
  approaches[middle]={
    ne:[[310,149],[330,135],[350,121]],e:[[414,173],[436,177],[462,181]],se:[[353,233],[378,250],[394,261]],
  };
  approaches[fork]={ne:[[347,176],[371,160],[383,153],[395,145]]};
  approaches[flat]={
    nw:[[118,156],[107,140],[94,128],[79,119]],w:[[53,157],[44,167],[39,174],[17,177]],
    sw:[[139,226],[123,244],[110,253],[94,264]],
  };
  const entries=[
    [south,'se',['nw','w','sw']], [middle,'ne',['sw']], [middle,'e',['w']],
    [middle,'se',['nw']], [fork,'ne',['sw','w','nw']],
  ];
  const returns={
    [south]:{nw:[south],w:[middle],sw:[fork,middle]},
    [middle]:{nw:[middle],w:[middle],sw:[middle]},
    [fork]:{nw:[middle,south],w:[middle],sw:[fork]},
  };
  for(const [origin,incoming,directions] of entries){
    await load(starts[origin]);
    await walk(incoming,flat,opposite[incoming]);
    if(origin===south){
      const marker=(await state()).routeMarker;
      assert.equal(marker?.exit.dir,'nw');
      const canvas=await page.locator('canvas').boundingBox(),title=await page.locator('.location').boundingBox();
      const left=canvas.x+marker.left*canvas.width/480,top=canvas.y+marker.top*canvas.height/288;
      assert.ok(left>title.x+title.width||top>title.y+title.height,'西北路标不得盖在地名卡上');
    }
    const arrival=await saveReload('east-flat-from-'+origin+'-'+incoming);
    assert.equal((await saved(arrival)).counters.eastern_highway_desert_origin,originNumbers[origin]);
    await map(await visited(arrival),'map-'+origin+'-'+incoming,null,[[origin,flat]]);
    for(const [index,dir] of directions.entries()){
      if(index>0)await load(arrival);
      if(origin===south&&index===0){
        await inspect('tower',/灰色的手指/,[79,100]);
        await inspect('mountains',/东方/,[437,98]);
      }
      const candidates=returns[origin][dir];
      await walk(dir,candidates,opposite[dir],{moves:30});
      const destination=(await state()).room;
      assert.ok(candidates.includes(destination));
      if(candidates.length>1){
        const returned=await saveReload('east-flat-random-from-'+origin+'-via-'+dir);
        await map(await visited(returned),'map-return-from-'+origin,null,[[destination,flat]]);
      }
      records.push({origin,incoming,via:dir,candidates,destination});
    }
  }
}
