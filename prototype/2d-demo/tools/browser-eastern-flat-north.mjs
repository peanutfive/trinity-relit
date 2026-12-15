import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_eastern_desert',crater='shallow_crater',sw='sw_ranch',nw='nw_ranch',se='se_ranch';
const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
const heading={
  n:{rooms:[crater,sw],feet:{[crater]:[237,241],[sw]:[219,244]},side:'s',at:[239,146],steps:[[238,134],[237,118]]},
  ne:{rooms:[nw,sw],feet:{[nw]:[56,225],[sw]:[56,223],[crater]:[98,246],[se]:[58,246]},side:'sw',at:[368,145],steps:[[379,134],[392,120]]},
};
const backTrails={
  [crater]:{s:[[237,241],[[237,248],[239,263],[239,274]]]},
  [sw]:{s:[[232,251],[[245,262],[252,274]]],sw:[[51,225],[[35,231],[20,239]]]},
  [nw]:{sw:[[49,227],[[35,234],[19,242]]]},
  [se]:{sw:[[47,254],[[32,263],[16,273]]]},
};
const flatArrival={n:[237,154],ne:[364,148]};

export async function playEasternFlatNorth({cross,load,saveReload,state,source,map,walk,approaches,device,evidence}){
  approaches.base_of_tower.s=[[219,231],[218,255],[218,275]];
  approaches.south_of_tower={se:[[330,226],[350,242],[362,252],[373,263]]};
  await load(source);await walk('s','south_of_tower','n');await walk('se',flat,'nw');
  const start=await saveReload('flat-from-south-of-tower');
  for(const [dir,route] of Object.entries(heading)){
    const seen=new Set();
    for(let i=0;i<24&&seen.size<2;i++){
      await load(start);
      assert.deepEqual(new Set((await state()).exits.find(e=>e.dir===dir).possibleTargets),new Set(route.rooms));
      await cross(dir,route.rooms,route.side,route.feet,20,true,route.at,route.steps);
      const room=(await state()).room;
      if(seen.has(room))continue;
      await saveReload('first-'+dir+'-to-'+room);
      await cross(route.side,flat,dir,flatArrival[dir],10,true,...backTrails[room][route.side]);
      const back=await saveReload('returned-after-'+dir+'-to-'+room,undefined,room===crater?{}:{binoculars:'windmill'});
      const saved=await read(back);
      await map(new Set(saved.visited),'flat-map-'+dir+'-via-'+room,null,
        room===crater?[[room,flat]]:[],room===crater?/浅坑/:room===sw?/牧场西南/:/牧场西北/);
      const onward=room===nw?'ne':dir, fixed=heading[onward];
      assert.equal((await state()).exits.find(e=>e.dir===onward).target,room);
      assert.ok(!(await state()).exits.find(e=>e.dir===onward).possibleTargets?.length);
      await cross(onward,room,fixed.side,fixed.feet[room],20,true,fixed.at,fixed.steps);
      seen.add(room);
    }
    assert.deepEqual(seen,new Set(route.rooms));
  }
  // The southeast ranch is not a random destination from the southern highway.
  // Its own trail provides a separate, previously played entrance for testing the fixed return.
  await load(join(evidence,'t148-southeast-first',device+'-southeast-before-trails.json'));
  await cross('sw',flat,'ne',flatArrival.ne,10,true,...backTrails[se].sw);
  const exits=(await state()).exits;
  assert.deepEqual(new Set(exits.find(e=>e.dir==='n').possibleTargets),new Set([crater,sw]));
  assert.equal(exits.find(e=>e.dir==='ne').target,se);
  await cross('ne',se,'sw',heading.ne.feet[se],20,true,heading.ne.at,heading.ne.steps);
}
