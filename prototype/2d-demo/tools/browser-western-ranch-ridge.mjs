import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const northwest='nw_ranch', southwest='sw_ranch', south='southern_foothills', north='ranch_foothills';
const northBank='north_reservoir', southBank='south_reservoir', northeast='ne_ranch';

export async function playWesternRanchRidge({cross,load,saveReload,state,walk,approaches,source,records,map}){
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
  const northwestTrail=[[250,28],[[261,20],[274,12]]], southwestTrail=[[320,262],[[338,268],[354,274]]];
  const northToSW=[[105,239],[[91,253],[78,267]]],southToNW=[[103,184],[[94,176],[85,169],[74,161]]];
  const southToN=[[181,190],[[181,176],[181,159]]],northToS=[[227,241],[[228,258],[228,274]]];
  approaches[north]={s:[[223,231],[227,250],[228,274]]};
  await load(source);
  await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
  await cross('se',northwest,'nw',[82,71],10,true,[389,256],[[406,267],[422,275]]);
  const atNW=await saveReload('northwest-from-tower');
  for(const run of [false,true]){
    await load(atNW);
    await cross('ne',north,'sw',[111,238],run?10:20,run,...northwestTrail);
    const atHill=await save('north-ridge-'+(run?'running':'walking'));
    await map(new Set((await read(atHill)).visited),'map-northwest-'+run,null,[],/牧场西北/);
    await cross('sw',northwest,'ne',[239,39],run?20:30,run,...northToSW);
    if(!run){await load(atHill);await walk('s',northwest,'n',{moves:30});assert.deepEqual(records.at(-2).feet,[113,54]);}
  }
  await load(atNW);
  await cross('s',southwest,'n',[155,55],10,true,[150,245],[[150,260],[150,275]]);
  const atSW=await save('southwest-from-tower');
  for(const run of [false,true]){
    await load(atSW);
    await cross('se',south,'nw',[103,184],run?10:20,run,...southwestTrail);
    const atHill=await save('south-ridge-'+(run?'running':'walking'));
    const snapshot=await read(atHill);
    assert.equal(snapshot.counters.southern_foothills_origin,7);
    await map(new Set(snapshot.visited),'map-southwest-'+run,null,[],/牧场西南/);
    await cross('nw',southwest,'se',[312,260],run?20:30,run,...southToNW);
    if(!run)continue;

    async function branch(checkpoint,dir,destinations,entrance,feet,trail){
      const saves=new Map();
      for(let attempt=0;attempt<24&&saves.size<destinations.length;attempt++){
        await load(checkpoint);
        const e=(await state()).exits.find(e=>e.dir===dir);
        assert.deepEqual(new Set(e.possibleTargets),new Set(destinations));
        await cross(dir,destinations,entrance,feet,20,true,...trail);
        const room=(await state()).room;
        if(!saves.has(room))saves.set(room,await save('from-'+(await read(checkpoint)).room+'-'+dir+'-to-'+room));
      }
      assert.deepEqual(new Set(saves.keys()),new Set(destinations));
      return saves;
    }
    const mountains=await branch(atHill,'n',[north,southBank],'s',{[north]:[228,236],[southBank]:[248,226]},southToN);
    const crossed=mountains.get(north), crossedState=await read(crossed);
    assert.equal(crossedState.counters.ranch_foothills_origin,9);
    await load(crossed);await map(new Set(crossedState.visited),'both-mountains',null,[[north,south]]);
    const again=await branch(crossed,'s',[south,northBank],'n',{[south]:[179,209],[northBank]:[242,100]},northToS);
    await load(again.get(south));
    const exits=(await state()).exits;
    assert.deepEqual(new Set(exits.find(e=>e.dir==='n').possibleTargets),new Set([north,southBank]));
    assert.notEqual(exits.find(e=>e.dir==='nw')?.target,southwest);
    await branch(crossed,'sw',[northBank,northeast],'ne',{[northBank]:[345,108],[northeast]:[333,99]},northToSW);
  }
}
