import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const flat='highway_eastern_desert',south='south_of_tower',highway='tower_south_highway',fork='tower_far_south_highway';
const savedState=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
const intoFlat={
  [south]:{se:[[350,242],[[362,252],[373,263]]]},
  [highway]:{ne:[[325,138],[[338,129],[350,121]]],e:[[425,176],[[444,178],[462,181]]],se:[[369,244],[[382,252],[394,261]]]},
  [fork]:{ne:[[369,160],[[383,153],[395,145]]]},
};
const opposite={ne:'sw',e:'w',se:'nw',sw:'ne',w:'e',nw:'se'};
const arriving={ne:[124,236],e:[57,177],se:[110,146]};
const returning={sw:{[highway]:[320,148],[fork]:[361,166]},w:{[highway]:[423,181]},nw:{[south]:[343,235],[highway]:[364,234]}};
const outbound={sw:[[120,243],[[108,253],[94,264]]],w:[[50,177],[[34,177],[17,177]]],nw:[[103,141],[[92,129],[79,119]]]};
const savedOrigins=[
  [5,'t165-dirt-ridge-ui','dirt-ridge-nw-to-highway_eastern_desert'],
  [6,'t153-crater-running-accepted','flat-from-shallow_crater-s'],
  [7,'t152-western-running-ui','flat-from-nw_ranch-w'],
  [8,'t152-western-running-ui','flat-from-sw_ranch-s'],
  [9,'t151-running-both-devices','flat-after-running'],
];

export async function playEasternFlatWest({cross,load,walk,saveReload,approaches,source,state,evidence,device,map}){
  const historic=(dir,file)=>join(evidence,dir,device+'-'+file+'.json');
  const timestamped=name=>saveReload(name);
  const number={[south]:1,[highway]:2,[fork]:3};
  const roads={};
  approaches.base_of_tower.s=[[219,231],[218,255],[218,275]];
  approaches[south]={s:[[240,220],[240,238],[240,255],[240,275]]};
  approaches[highway]={s:[[117,202],[104,226],[99,238],[93,254],[89,273]]};
  await load(source);
  for(const place of [south,highway,fork]){
    await walk('s',place,'n');
    roads[place]=await timestamped('baseline-'+place);
  }
  async function explore(checkpoint,origin,run){
    const alternatives={
      sw:origin===2?[highway]:origin===3?[fork]:[fork,highway],w:[highway],nw:origin===1?[south]:origin===2?[highway]:[highway,south],
    };
    for(const [dir,targets] of Object.entries(alternatives)){
      const seen=new Set();
      for(let attempt=0;attempt<24&&seen.size!==targets.length;attempt++){
        await load(checkpoint);
        const exit=(await state()).exits.find(e=>e.dir===dir);
        assert.deepEqual(new Set(exit.possibleTargets||[exit.target]),new Set(targets));
        await cross(dir,targets,opposite[dir],returning[dir],run?20:30,run,...outbound[dir]);
        const room=(await state()).room;
        if(!seen.has(room)&&origin<=3&&run&&dir==='nw')await timestamped('returned-from-'+origin+'-via-'+dir+'-to-'+room);
        seen.add(room);
      }
      assert.deepEqual(seen,new Set(targets));
    }
  }
  for(const [origin,directions] of Object.entries(intoFlat)){
    for(const [dir,trail] of Object.entries(directions)){
      for(const run of [false,true]){
        await load(roads[origin]);
        await cross(dir,flat,opposite[dir],arriving[dir],run?10:20,run,...trail);
        const name='flat-from-'+origin+'-'+dir+(run?'-running':'-walking');
        const checkpoint=await timestamped(name),s=await savedState(checkpoint);
        assert.equal(s.counters.eastern_highway_desert_origin,number[origin]);
        await map(new Set(s.visited),name,null,[[flat,origin]]);
        await explore(checkpoint,number[origin],run);
      }
    }
  }
  await load(historic('t165-dirt-ridge-ui','dirt-from-crater-and-flat'));
  await cross('n',flat,'s',[239,237],20,true,[237,149],[[236,135],[234,119]]);
  const dirt=await timestamped('flat-from-dirt');
  assert.equal((await savedState(dirt)).counters.eastern_highway_desert_origin,4);
  await explore(dirt,4,true);
  for(const [origin,folder,name] of savedOrigins){
    const file=historic(folder,name);
    assert.equal((await savedState(file)).counters.eastern_highway_desert_origin,origin);
    await explore(file,origin,true);
  }
}
