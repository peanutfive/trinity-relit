import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='east_of_tower',north='ranch_foothills',south='southern_foothills';
const eastYard='se_yard',westYard='sw_yard',flat='highway_eastern_desert';
const candidates=[flat,eastYard];
const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;

export async function playSouthernRidgeFork({cross,load,saveReload,state,walk,approaches,source,records,map,shot}){
  approaches.base_of_tower.e=[[387,198],[425,194],[464,184]];
  approaches[tower]={e:[[417,177],[437,176],[451,176],[461,176]]};
  approaches[north]={s:[[223,231],[227,250],[228,274]]};
  approaches[eastYard]={w:[[58,143],[42,144],[28,144],[16,144]]};
  await load(source);await walk('e',tower,'w');await walk('e',north,'w');
  const northFile=await saveReload('north-via-east-of-tower');
  for(let i=0;i<24;i++){
    await load(northFile);await walk('s',[south,'north_reservoir'],'n',{moves:30});
    if((await state()).room===south)break;
  }
  assert.equal((await state()).room,south);
  const fork=await saveReload('before-northwest-fork');
  const saved=await read(fork);
  assert.equal(saved.counters.southern_foothills_origin,4);
  await map(new Set(saved.visited),'map-before-fork',null,[[north,south]]);
  const visited=new Set();
  for(let tries=0;tries<24&&visited.size<2;tries++){
    await load(fork);
    assert.deepEqual(new Set((await state()).exits.find(x=>x.dir==='nw').possibleTargets),new Set(candidates));
    await cross('nw',candidates,'se',{[flat]:[367,239],[eastYard]:[298,169]},20,true,[103,184],[[94,176],[85,169],[74,161]]);
    const s=await state();if(visited.has(s.room))continue;
    assert.equal(s.navigation.arrival.matched,s.room===flat);
    const stop=await saveReload('fork-to-'+s.room);assert.equal((await state()).room,s.room);
    if(s.room===flat){
      await map(new Set((await read(stop)).visited),'map-eastern-desert-return',null,[[south,flat]]);
      const exits=(await state()).exits;
      assert.equal(exits.find(e=>e.dir==='se').target,south);
      assert.deepEqual(new Set(exits.find(e=>e.dir==='e').possibleTargets),new Set(['sw_ranch',south]));
      await cross('se',south,'nw',[103,184],20,true,[376,243],[[385,253],[396,268]]);
      const returned=await saveReload('southern-foothills-from-desert');
      const routes=(await state()).exits;
      assert.deepEqual(new Set(routes.find(e=>e.dir==='nw').possibleTargets),new Set(candidates));
      assert.deepEqual(new Set(routes.find(e=>e.dir==='n').possibleTargets),new Set([north,'south_reservoir']));
      assert.match(routes.find(e=>e.dir==='ne').label,/陡坡/);
      await map(new Set((await read(returned)).visited),'map-back-on-hills',null,[[south,flat]]);
    }else{
      const exits=(await state()).exits;
      assert.ok(exits.every(e=>e.target!==south&&!e.possibleTargets?.includes(south)));
      assert.equal(exits.find(e=>e.dir==='se').target,'se_ranch');
      await shot('inside-southeast-courtyard');
      await walk('w',westYard,'e',{moves:1});assert.deepEqual(records.at(-2).feet,[425,99]);
      await saveReload('southwest-courtyard-after-fork',undefined,{binoculars:'windmill'});
    }
    visited.add(s.room);
  }
  assert.deepEqual(visited,new Set(candidates));
}
