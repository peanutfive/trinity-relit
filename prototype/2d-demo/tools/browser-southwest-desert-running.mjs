import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const tower='base_of_tower', west='west_of_tower', flank='sw_of_tower';
const sand='tower_southern_desert', flat='tower_southwest_desert';
const northwest='nw_of_tower', road='tower_nw_road';

export async function playSouthwestDesertRunning({cross,load,saveReload,state,source,map,records}){
  await load(source);
  const start=await state();
  await cross('w',west,'e',[418,157],10,true,[46,179],[[32,183],[16,187]]);
  await cross('sw',sand,'ne',[352,133],10,true,[47,185],[[31,194],[16,200]]);
  await cross('n',flat,'s',[236,235],20,true,[230,138],[[230,122],[229,105]]);
  const checkpoint=await saveReload('two-flats-before-fork');
  const saved=JSON.parse(await readFile(checkpoint));
  await map(new Set(saved.engine.state.visited),'two-flats-map',null);
  const roads=[road,northwest], roadEntrances={[road]:'s',[northwest]:'sw'}, roadFeet={[road]:[252,234],[northwest]:[62,195]};
  const forks=[
    ['se',[west,flank],{[west]:'w',[flank]:'nw'},{[west]:[65,155],[flank]:[87,127]},[350,242],[[358,254],[371,271]]],
    ['ne',roads,roadEntrances,roadFeet,[353,136],[[365,124],[374,116]]],
    ['e',roads,roadEntrances,roadFeet,[428,174],[[444,174],[461,174]]],
  ];
  for(const [dir,targets,entrances,feet,approach,steps] of forks){
    const seen=new Set();
    for(let i=0;i<30&&seen.size<targets.length;i++){
      await load(checkpoint);
      const before=await state();
      const exit=before.exits.find(e=>e.dir===dir);
      assert.deepEqual(new Set(exit.possibleTargets),new Set(targets));
      await cross(dir,targets,entrances,feet,20,true,approach,steps);
      const arrival=await state();
      if(seen.has(arrival.room))continue;
      seen.add(arrival.room);
      const receipt=await saveReload('from-flats-'+dir+'-to-'+arrival.room);
      await map(new Set(JSON.parse(await readFile(receipt)).engine.state.visited),'destination-'+dir+'-'+arrival.room,null);
      if(dir==='se'){
        if(arrival.room===west)await cross('e',tower,'w',[54,176],10,true,[432,155],[[449,154],[466,153]]);
        else await cross('ne',tower,'sw',[146,243],10,true,[408,110],[[422,103],[440,96]]);
        const end=await state();
        assert.equal(end.turns-start.turns,70);
        assert.equal(end.desertClock.seconds-start.desertClock.seconds,1050);
        records.push({loop:arrival.room,turns:[start.turns,end.turns],time:[start.desertClock.display,end.desertClock.display]});
      }
    }
    assert.deepEqual(seen,new Set(targets));
  }
}
