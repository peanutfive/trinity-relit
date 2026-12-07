import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const west='west_of_tower',flank='sw_of_tower',south='tower_southern_desert',crossing='tower_desert_crossroads';
const highway='tower_southwest_road';

export async function playSouthwestHighway({load,walk:travel,saveReload,state,map,inspect,approaches,device,evidence,records}){
  const feet={
    [highway]:{ne:[399,104],sw:[70,238],nw:[90,127],w:[61,163],n:[225,138]},
    [south]:{se:[399,240],e:[415,173],s:[261,235],ne:[352,133]},
    [crossing]:{ne:[382,111]},[flank]:{sw:[70,233],w:[67,169]},
  };
  async function walk(dir,to,entrance,options){
    await travel(dir,to,entrance,options);
    const after=await state(),actualEntrance=after.navigation.arrival.entrance;
    const landing=feet[after.room]?.[actualEntrance];
    if(landing)assert.deepEqual([after.player.x,after.player.y],landing);
  }
  const source=(directory,checkpoint)=>join(evidence,directory,device+'-'+checkpoint+'.json');
  const earlyFlank=source('t127-final','tower-flank-junction');
  const playedCrossing=source('t128-southern-final','first-crossroads');
  const fromOpenSand=source('t128-southern-final','southern-desert-from-sand');
  const known=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);
  const roadPair=[highway,flank],junctionPair=[highway,crossing];
  async function checkpoint(name,connections){
    const file=await saveReload(name);
    const packet=JSON.parse(await readFile(file));
    await map(new Set(packet.engine.state.visited),name+'-map',null,connections);
    return file;
  }
  // Approach on the asphalt itself. Each side has its own preserved entry.
  approaches[flank]={...approaches[flank],sw:[[62,231],[46,239],[24,250]]};
  approaches[west].sw=[[57,183],[37,192],[16,200]];
  approaches[crossing]={ne:[[390,110],[408,104],[427,95]]};
  approaches[highway]={
    sw:[[53,242],[37,246],[22,252]],ne:[[399,104],[421,95],[442,87]],
    nw:[[93,126],[71,115],[54,108]],w:[[62,163],[18,161]],n:[[231,139],[225,100]],
  };
  approaches[south]={
    e:[[422,171],[458,173]],se:[[399,236],[423,253],[444,268]],s:[[270,229],[261,250],[260,273]],
  };

  await load(earlyFlank);await map(await known(earlyFlank),'unvisited-highway-from-tower');
  assert.equal((await state()).turns,190);
  await walk('sw',highway,'ne');
  const earlyRoad=await checkpoint('highway-from-flank',[roadPair]);
  await inspect('road',/路/,[185,190], 'examine road',[191,201]);
  await walk('sw',crossing,'ne');
  await checkpoint('crossroads-via-highway',[roadPair,junctionPair]);
  await walk('ne',highway,'sw');await walk('ne',flank,'sw');
  await checkpoint('flank-after-highway-circuit',[roadPair,junctionPair]);

  await load(playedCrossing);await map(await known(playedCrossing),'unvisited-highway-from-crossroads');
  assert.equal((await state()).turns,211);
  await walk('ne',highway,'sw');
  await checkpoint('highway-from-crossroads',[roadPair,junctionPair]);
  await walk('sw',crossing,'ne');await checkpoint('returned-to-crossroads',[roadPair,junctionPair]);

  await load(earlyRoad);
  await walk('nw',south,'se');
  const desertReturn=await checkpoint('sand-from-highway',[[highway,south]]);
  for(const [dir,entrance] of [['n','s'],['w','e']]){
    await load(earlyRoad);await walk(dir,south,entrance);
  }
  for(const [dir,entrance] of [['se','nw'],['s','n'],['e','w']]){
    await load(desertReturn);
    await walk(dir,highway,entrance,{moves:30});
  }

  // The barren approach has two original outcomes. Observe independent walks
  // from the same played save. Do not prescribe the random generator in the browser.
  await load();await walk('w',west,'e');await walk('sw',south,'ne');
  const westOrigin=await checkpoint('sand-from-west-tower',[[west,south]]);
  const observed=new Set();
  for(let attempt=0;attempt<6 && (attempt<2||observed.size<2);attempt++){
    await load(attempt%2===0?westOrigin:fromOpenSand);
    await walk('e',[flank,highway],{[flank]:'w',[highway]:'w'},{moves:30});
    observed.add((await state()).room);
  }
  records.push({randomEast:[...observed]});
}
