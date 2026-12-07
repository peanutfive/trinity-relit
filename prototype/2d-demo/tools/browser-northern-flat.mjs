import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='tower_northern_desert',sand='tower_southwest_desert',road='tower_outer_road';

export async function playNorthernFlat({load,walk,saveReload,state,map,inspect,approaches,device,evidence,records}){
  const read=async file=>JSON.parse(await readFile(file)).engine.state;
  const jeepSave=join(evidence,'t120t122-accepted',device+'-outer-road-arrival.json');
  const flankSave=join(evidence,'t127-final',device+'-desert-from-tower-flank.json');
  approaches[road].n=[[237,142],[230,129],[216,118],[203,110]];
  approaches[flat]={
    n:[[235,154],[234,116]],ne:[[342,147],[377,117]],
    e:[[410,179],[439,175],[461,174]],s:[[227,237],[232,274]],
    se:[[340,236],[359,249],[377,267]],
  };
  await load(jeepSave);
  assert.equal((await state()).turns,231);
  await map(new Set((await read(jeepSave)).visited),'north-flat-before-road');
  await walk('n',flat,'s');
  const reached=await saveReload('north-flat-from-road');
  const roadState=await read(reached);assert.equal(roadState.counters.northern_desert_from_road,1);
  await map(new Set(roadState.visited),'north-flat-road-map',null,[[flat,road]]);
  await walk('n',flat,undefined,{refused:true});
  await saveReload('north-flat-first-refusal');await walk('ne',flat,undefined,{refused:true});
  await walk('s',road,'n',{moves:30});
  await saveReload('outer-road-from-north');
  await load(reached);await inspect('mountains',/群山/,[375,85]);
  await walk('e',road,'n',{moves:30});
  await saveReload('outer-road-from-east');

  // Replay the real approach until it selects the northern flats. An unlucky
  // run must report missing coverage; changing the game's random seed hides it.
  let landed;const northDestinations=new Set();
  for(let attempt=0;attempt<16&&northDestinations.size<2;attempt++){
    await load(flankSave);assert.equal((await state()).turns,210);
    await walk('n',[flat,road],{[flat]:'s',[road]:'sw'},{moves:30});
    const arrived=await state();
    northDestinations.add(arrived.room);
    records.push({wanderingAttempt:attempt+1,destination:arrived.room});
    if(arrived.room===flat&&!landed)landed=await saveReload('north-flat-from-sand');
  }
  assert.deepEqual(northDestinations,new Set([road,flat]),'随机步行须实际发现两处地点');
  await load(landed);
  const fromSand=await read(landed);assert.equal(fromSand.counters.northern_desert_from_road,0);
  assert.equal((await state()).exits.find(e=>e.dir==='e')?.target,'tower_eastern_desert');
  for(const direction of ['s','se']){
    await load(landed);await walk(direction,sand,'n',{moves:30});
    const file=await saveReload('sand-back-from-north-'+direction);
    const returned=await read(file);assert.equal(returned.counters.southwest_desert_origin,0);
    const north=(await state()).exits.find(e=>e.dir==='n');assert.deepEqual(new Set(north.possibleTargets),new Set([road,flat]));
    await map(new Set(returned.visited),'sand-possible-north-'+direction,null,[[sand,flat]],/可能抵达/);
  }
}
