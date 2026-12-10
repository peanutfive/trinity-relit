import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_eastern_desert';
const opposite={e:'w',w:'e',n:'s',s:'n',nw:'se',sw:'ne',ne:'sw',se:'nw'};
const desert={
  n:[[239,146],[[238,134],[237,118]],[237,154]],
  ne:[[368,145],[[379,134],[392,120]],[364,148]],
  e:[[430,175],[[445,178],[462,178]],[425,178]],
  se:[[379,244],[[385,254],[396,268]],[367,239]],
};
const trails=[
  {room:'nw_ranch',file:['t146-ranch-flats-accepted','northwest-corner-from-tower'],origin:7,
    paths:{w:[[51,155],[[33,155],[18,155]],[58,155]],sw:[[49,227],[[35,234],[19,242]],[56,225]]}},
  {room:'sw_ranch',file:['t147-southwest-ranch-accepted','southwest-corner-before-trails'],origin:8,
    paths:{s:[[232,251],[[245,262],[252,274]],[219,244]],sw:[[51,225],[[35,231],[20,239]],[56,223]],
    w:[[50,130],[[35,124],[18,119]],[55,132]],nw:[[48,38],[[34,31],[21,25]],[53,40]]}},
];

export async function playWesternTrails({cross,load,saveReload,state,evidence,device,shot}){
  const crater=process.argv.includes('--crater-running');
  const regions=crater?[{room:'shallow_crater',file:['t145-crater-washes-accepted','crater-arrival-before-washes'],origin:6,
    paths:{s:[[237,241],[[237,248],[239,263],[239,274]],[237,241]],sw:[[94,251],[[87,261],[68,275]],[98,246]]}}]:trails;
  for(const {room,file,origin,paths} of regions){
    const source=join(evidence,file[0],device+'-'+file[1]+'.json');
    for(const [out,[approach,waypoints]] of Object.entries(paths)){
      await load(source);
      await cross(out,flat,opposite[out],desert[opposite[out]][2],10,true,approach,waypoints);
      const checkpoint=await saveReload('flat-from-'+room+'-'+out,undefined,crater?{}:{binoculars:'windmill'});
      const saved=JSON.parse(await readFile(checkpoint,'utf8')).engine.state;
      assert.equal(saved.chapter,'desert');assert.equal(saved.counters.eastern_highway_desert_origin,origin);
      for(const [inbound,[,,feet]] of Object.entries(paths)){
        await load(checkpoint);
        const back=opposite[inbound], [near,steps]=desert[back];
        await cross(back,room,inbound,feet,20,true,near,steps);
        assert.equal((await state()).chapter,crater?'desert':'ranch');
      }
      await shot('returned-'+room+'-'+out);
    }
    const [out,[approach,waypoints,feet]]=Object.entries(paths)[0],back=opposite[out];
    await load(source);
    await cross(out,flat,back,desert[back][2],20,false,approach,waypoints);
    await cross(back,room,out,feet,30,false,...desert[back].slice(0,2));
  }
}
