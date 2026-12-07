import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const tower='nw_of_tower',inner='tower_nw_road',north='tower_northern_desert',road='tower_outer_road',east='tower_eastern_desert';

export async function playEasternFlat({load,walk,saveReload,state,map,inspect,approaches,device,evidence,records}){
  const source=(dir,suffix)=>join(evidence,dir,device+'-'+suffix+'.json');
  const towerSave=source('t117t119-accepted','reverse-nw_of_tower-on-nw');
  const innerSave=source('t117t119-accepted','pavement-tower_nw_road-on-nw');
  const roadSave=source('t120t122-accepted','outer-road-arrival');
  const original=async file=>JSON.parse(await readFile(file)).engine.state;
  const known=async file=>new Set((await original(file)).visited);
  async function checkpoint(name,edges){
    const file=await saveReload(name);await map(await known(file),name+'-map',null,edges);
    return file;
  }

  approaches[tower].n=[[221,151],[240,131],[231,112]];
  approaches[tower].ne=[[243,137],[252,122],[265,100]];
  approaches[road].e=[[416,157],[437,154],[460,153]];
  approaches[road].ne=[[414,146],[423,131],[440,110]];
  approaches[inner].n=[[312,151],[307,133],[302,116]];
  approaches[inner].ne=[[340,139],[361,120],[378,109]];
  approaches[inner].e=[[412,116],[438,120],[460,126]];
  approaches[north]={e:[[420,175],[461,174]]};
  approaches[east]={
    n:[[223,150],[230,114]],ne:[[344,148],[377,113]],nw:[[80,139],[43,114]],
    w:[[57,172],[17,169]],s:[[248,237],[236,274]],sw:[[152,233],[140,248],[139,269]],
  };
  await load(towerSave);
  assert.equal((await state()).turns,192);
  await map(await known(towerSave),'tower-before-eastern-flat');
  await walk('n',east,'s');
  const first=await checkpoint('eastern-flat-from-tower',[[tower,east]]);
  const towerOrigin=(await original(first)).counters.eastern_desert_origin;assert.ok(towerOrigin>0);
  await walk('n',east,undefined,{refused:true});await saveReload('eastern-flat-after-refusal');
  await walk('ne',east,undefined,{refused:true});await walk('nw',east,undefined,{refused:true});
  await walk('s',tower,'n',{moves:30});await saveReload('northwest-tower-return');
  await load(towerSave);await walk('ne',east,'sw');await walk('sw',tower,'ne',{moves:30});
  const candidates=new Set();let reachedNorth;
  for(let attempt=0;attempt<16&&candidates.size<2;attempt++){
    await load(first);
    await walk('w',[north,road],{[north]:'e',[road]:'e'},{moves:30});
    const s=await state();candidates.add(s.room);records.push({wanderingExit:'w',destination:s.room});
    if(s.room===north&&!reachedNorth)reachedNorth=await checkpoint('northern-flat-from-east',[[north,east]]);
  }
  assert.deepEqual(candidates,new Set([north,road]));
  await load(reachedNorth);
  await walk('e',east,'w',{moves:30});
  const cleared=await checkpoint('eastern-return-from-north',[[north,east]]);
  assert.equal((await original(cleared)).counters.eastern_desert_origin,0);

  await load(roadSave);assert.equal((await state()).turns,231);
  await walk('e',east,'w');const fromRoad=await checkpoint('eastern-flat-from-road',[[road,east]]);
  const roadOrigin=(await original(fromRoad)).counters.eastern_desert_origin;
  assert.ok(roadOrigin>0 && roadOrigin!==towerOrigin);
  await walk('w',road,'e',{moves:30});await saveReload('outer-road-via-east');
  await load(roadSave);await walk('ne',east,'sw');
  await inspect('mountains',/群山/,[425,79]);await walk('sw',road,'ne',{moves:30});
  for(const [out,back] of [['n','s'],['ne','sw'],['e','w']]){
    await load(innerSave);await walk(out,east,back);await walk(back,inner,out,{moves:30});
  }
}
