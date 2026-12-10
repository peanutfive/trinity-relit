import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const corner='sw_ranch',north='nw_ranch',flat='highway_eastern_desert',gate='sw_yard_iron_gate_open';
const opposite={s:'n',sw:'ne',w:'e',nw:'se',n:'s',ne:'sw',e:'w',se:'nw'};
const intoFlat={s:[237,154],sw:[364,148],w:[425,178],nw:[367,239]};
const intoRanch={n:[219,244],ne:[56,223],e:[55,132],se:[53,40]};

export async function playSouthwestBorder({checkMap,load,walk,saveReload,state,approaches,records,evidence,device,point,until,drain}){
  const save=async name=>saveReload(name,undefined,{binoculars:'windmill'});
  const read=async file=>JSON.parse(await readFile(file)).engine.state;
  approaches[north]={s:[[151,221],[150,245],[150,264],[150,275]]};
  approaches[corner]={
    nw:[[146,97],[117,80],[86,59],[53,40],[21,25]],
    w:[[141,159],[101,150],[55,132],[18,119]],
    sw:[[153,184],[113,196],[69,216],[20,239]],
    s:[[166,192],[186,221],[219,244],[245,262],[252,274]],
  };
  approaches[flat]={
    n:[[250,154],[242,138],[238,129],[237,118]],ne:[[350,162],[368,145],[382,133],[392,120]],
    e:[[416,167],[432,175],[446,178],[462,178]],se:[[374,231],[377,243],[383,253],[396,268]],
  };
  async function toggleGate(open){
    const before=await state(),command=(open?'open':'close')+' iron gate';
    assert.equal(before.flags.includes(gate),!open);
    await point(...(open?[243,106]:[231,92]));
    const after=await until(s=>s.lastCommand===command&&s.mode==='dialogue','操作牧场西南角铁门');
    assert.equal(after.flags.includes(gate),open);assert.equal(after.turns-before.turns,1);
    await drain();records.push({command,turns:after.turns});
  }
  const start=join(evidence,'t146-ranch-flats-accepted',device+'-northwest-corner-from-tower.json');
  await load(start);
  await walk('s',corner,'n');
  const southwest=await save('southwest-corner-before-trails');
  for(const dir of ['s','sw','w','nw']){
    await load(southwest);
    const open=dir==='sw';
    if(open)await toggleGate(true);
    await walk(dir,flat,opposite[dir]);assert.deepEqual(records.at(-2).feet,intoFlat[dir]);
    const atFlat=await save('flat-from-southwest-corner-'+dir),flatData=await read(atFlat);
    assert.equal(flatData.chapter,'desert');assert.equal(flatData.counters.eastern_highway_desert_origin,8);
    assert.equal(flatData.flags.includes(gate),open);
    await checkMap(flat,'desert',corner,'ranch','flat-from-sw-ranch-'+dir,{directions:['北','东北','东','东南'],destination:'牧场西南（牧场）'});
    for(const back of ['n','ne','e','se']){
      await load(atFlat);
      await walk(back,corner,opposite[back],{moves:30});assert.deepEqual(records.at(-2).feet,intoRanch[back]);
      const here=await state();assert.equal(here.chapter,'ranch');assert.equal(here.flags.includes(gate),open);
      if(back==='se'){
        const after=await save('returned-to-southwest-ranch-'+dir);
        assert.equal((await read(after)).chapter,'ranch');
        await checkMap(corner,'ranch',flat,'desert','sw-ranch-return-'+dir,{directions:['南','西南','西','西北'],destination:'公路东侧荒地（新墨西哥沙漠）'});
        if(open)await toggleGate(false);
      }
    }
  }
  const other=join(evidence,'t142-highway-east-label-final',device+'-east-flat-from-south_of_tower-se.json');
  for(const [dir,alternative,entry] of [['n','shallow_crater','s'],['ne',north,'sw'],['e','southern_foothills','w']]){
    const seen=new Set();
    for(let attempt=0;attempt<8&&seen.size<2;attempt++){
      await load(other);
      const before=await state(),exit=before.exits.find(e=>e.dir===dir);
      assert.deepEqual(new Set(exit.possibleTargets),new Set([alternative,corner]));
      await walk(dir,[alternative,corner],{[alternative]:entry,[corner]:opposite[dir]},{moves:30});
      const after=await state();assert.equal(after.chapter,[north,corner].includes(after.room)?'ranch':'desert');
      seen.add(after.room);
    }
    records.push({source:other,mixedDirection:dir,candidates:[alternative,corner],actual:[...seen]});
  }
}
