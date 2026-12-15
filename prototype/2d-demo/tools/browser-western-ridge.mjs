import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',tower='east_of_tower',ridge='ranch_foothills',crater='shallow_crater';
const ridgeFeet={ne:[111,238],e:[61,185],se:[78,165]};
const towerFeet={sw:[376,159],w:[420,177],nw:[352,221]};
const back={ne:'sw',e:'w',se:'nw',sw:'ne',w:'e',nw:'se'};

export async function playWesternRidge({load,walk,state,saveReload,map,approaches,source,records,device,evidence}){
  const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
  approaches[base].e=[[387,198],[425,194],[464,184]];
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[tower]={ne:[[368,158],[384,145],[396,138],[406,131]],e:[[417,177],[437,176],[451,176],[461,176]],se:[[353,219],[371,239],[385,253]]};
  approaches[ridge]={sw:[[108,229],[94,247],[78,267]],w:[[57,184],[39,184],[18,184]],nw:[[82,157],[62,143],[51,132]]};
  approaches[crater]={ne:[[364,134],[385,117],[401,99],[410,92]],e:[[414,130],[435,128],[452,127],[464,126]]};
  approaches.desert_6={w:[[57,154],[38,154],[16,154]]};
  for(const [region,entry,dirs,returns] of [[tower,'e',['ne','e','se'],['sw','w','nw']],[crater,'se',['ne','e'],['sw','w']]]){
    await load(source);await walk(entry,region,back[entry]);
    const regionFile=await saveReload('start-'+region);
    for(const dir of dirs){
      await load(regionFile);await walk(dir,ridge,back[dir]);
      assert.deepEqual(records.at(-2).feet,ridgeFeet[dir]);
      const stored=await saveReload('ridge-via-'+region+'-'+dir),s=await read(stored);
      assert.equal(s.counters.ranch_foothills_origin,region===tower?3:4);
      const routeSummary=region===tower ? /西南 \/ 西 \/ 西北 · 塔东/ : /西南 \/ 西 · 浅坑/;
      await map(new Set(s.visited),'ridge-map-'+region+'-'+dir,null,[[region,ridge]],routeSummary);
      for(const out of returns){
        await load(stored);
        await walk(out,region,back[out],{moves:30});
        assert.deepEqual(records.at(-2).feet,region===tower?towerFeet[out]:out==='sw'?[375,134]:[430,139]);
      }
    }
  }
  // A pre-clock save keeps the east room it could originally reach.
  const historical=join(evidence,'t102-bird-onward-crater','crater-played.json');
  const historicState=await read(historical);
  await load(historical);await walk('e','desert_6','w',{moves:1,birdFollows:false});
  const oldEast=await saveReload('historical-east-visit',undefined,{},historicState);
  await map(new Set((await read(oldEast)).visited),'historical-east-map',null,[[crater,'desert_6']]);
  await walk('w',crater,'e',{moves:1});
  // Start the detour again from before the first visit to the old eastern sand.
  await load(historical);
  await walk('ne',ridge,'sw');
  const legacyRidge=await saveReload('historical-northeast-ridge',undefined,{},historicState);
  for(const direction of ['sw','w']){
    await load(legacyRidge);await walk(direction,crater,'ne',{moves:30});
    assert.deepEqual(records.at(-2).feet,[375,134]);
    assert.equal((await state()).exits.find(exit=>exit.dir==='e').target,'desert_6');
  }
  const ranchStart=join(evidence,'t154-ranch-foothills-ui',device+'-ranch-foothills-arrival.json');
  const candidates=[tower,crater],seen=new Set();
  for(let attempt=0;attempt<20&&seen.size<2;attempt++){
    await load(ranchStart);const exit=(await state()).exits.find(e=>e.dir==='w');
    assert.deepEqual(new Set(exit.possibleTargets),new Set(candidates));
    await walk('w',candidates,{[tower]:'e',[crater]:'e'},{moves:30});
    seen.add((await state()).room);
  }
  assert.deepEqual(seen,new Set(candidates));
  records.push({westernReturnFromRanch:[...seen]});
}
