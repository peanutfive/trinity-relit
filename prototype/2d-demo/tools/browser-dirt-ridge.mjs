import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const flat='highway_eastern_desert',dirt='southern_dirt_road',hill='southern_foothills';
const north='ranch_foothills',bank='south_reservoir',yard='se_yard';
const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
const toHill={e:['w',[56,207],[425,171],[[442,171],[459,171]]],ne:['sw',[132,236],[366,137],[[378,128],[391,118]]]};
const alongHill={n:[[181,190],[[181,176],[181,159]]],nw:[[103,184],[[94,176],[85,169],[74,161]]],
  w:[[49,201],[[35,204],[18,205]]],s:[[241,244],[[240,256],[237,273]]],sw:[[130,240],[[119,252],[104,262]]]};

export async function playDirtRidge({cross,load,saveReload,state,source,map,shot}){
  await load(source);
  await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
  await cross('s',flat,'n',[237,154],10,true,[237,241],[[237,250],[239,262],[239,274]]);
  await cross('s',dirt,'n',[234,154],20,true,[243,244],[[241,260],[239,274]]);
  const atDirt=await saveReload('dirt-from-crater-and-flat');
  for(const [out,[entrance,feet,approach,steps]] of Object.entries(toHill)){
    await load(atDirt);
    await cross(out,hill,entrance,feet,20,true,approach,steps);
    const atHill=await saveReload('ridge-from-dirt-'+out),snapshot=await read(atHill);
    assert.equal(snapshot.counters.southern_foothills_origin,1);
    const exits=(await state()).exits;
    for(const [dir,targets] of [['n',[north,bank]],['nw',[flat,yard]],['w',[flat,dirt]]]){
      assert.deepEqual(new Set(exits.find(e=>e.dir===dir).possibleTargets),new Set(targets));
    }
    await map(new Set(snapshot.visited),'map-from-dirt-'+out,null,[[dirt,hill]]);
    for(const back of ['s','sw']){
      await load(atHill);await cross(back,dirt,'ne',[359,147],20,true,...alongHill[back]);
      await cross('n',flat,'s',[239,237],20,true,[237,149],[[236,135],[234,119]]);
    }
    if(out==='e'){
      await load(atDirt);await cross(out,hill,entrance,feet,30,false,approach,steps);
      await cross('s',dirt,'ne',[359,147],30,false,...alongHill.s);
    }else{
      for(const [dir,targets,arrivals,landings] of [
        ['w',[flat,dirt],{[flat]:'se',[dirt]:'e'},{[flat]:[367,239],[dirt]:[421,171]}],
        ['nw',[flat,yard],'se',{[flat]:[367,239],[yard]:[298,169]}],
        ['n',[north,bank],'s',{[north]:[228,236],[bank]:[248,226]}],
      ]){
        const visited=new Set();
        for(let i=0;i<24&&visited.size<2;i++){
          await load(atHill);await cross(dir,targets,arrivals,landings,20,true,...alongHill[dir]);
          const room=(await state()).room;
          if(!visited.has(room)){await shot('dirt-ridge-'+dir+'-to-'+room);await saveReload('dirt-ridge-'+dir+'-to-'+room);}
          visited.add(room);
        }
        assert.deepEqual(visited,new Set(targets));
      }
    }
  }
}
