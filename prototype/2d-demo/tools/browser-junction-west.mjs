import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const south='south_of_tower',highway='tower_south_highway',fork='tower_far_south_highway',flat='junction_western_desert';
const toFlat={
  w:{side:'e',feet:[423,140],ground:[52,164],steps:[[33,164],[16,164]]},
  sw:{side:'ne',feet:[351,142],ground:[120,242],steps:[[107,251],[93,261]]},
};
const toFork={
  e:{side:'w',feet:[58,164],ground:[423,140],steps:[[447,140],[462,140]]},
  ne:{side:'sw',feet:[124,239],ground:[351,142],steps:[[360,130],[377,117]]},
};
const known=async file=>new Set(JSON.parse(await readFile(file,'utf8')).engine.state.visited);

export async function playJunctionWest({cross,load,walk,saveReload,approaches,source,state,records,map,inspect}){
  approaches.base_of_tower.s=[[219,231],[218,255],[218,275]];
  approaches[south]={s:[[240,220],[240,238],[240,255],[240,275]]};
  approaches[highway]={s:[[117,202],[104,226],[99,238],[93,254],[89,273]]};
  approaches[flat]={
    s:[[237,225],[237,243],[237,252],[237,274]],
    sw:[[155,226],[119,244],[89,258],[70,270]],
  };
  await load(source);await walk('s',south,'n');await walk('s',highway,'n');await walk('s',fork,'n');
  const junction=await saveReload('south-junction-after-three-roads');
  for(const [out,path] of Object.entries(toFlat)){
    for(const run of [false,true]){
      await load(junction);
      await cross(out,flat,path.side,path.feet,run?10:20,run,path.ground,path.steps);
      const saved=await saveReload('western-desert-'+out+(run?'-running':'-walking'));
      await map(await known(saved),'map-in-west-'+out+'-'+run,null,[[fork,flat]],/南部公路岔口/);
      if(out==='w'&&!run){
        await inspect('tower',/灰色的手指/,[284,100],'examine tower',[272,154]);
        await inspect('mountains',/东方/,[421,99],'examine mountains',[379,156]);
        const before=await state();
        await walk('s',flat,null,{refused:true,refusalText:/荒[地漠]|沙漠/});
        const first=records.at(-1).lines;
        await walk('sw',flat,null,{refused:true,refusalText:/荒[地漠]|沙漠/});
        assert.notDeepEqual(first,records.at(-1).lines);
        assert.equal((await state()).turns,before.turns);
      }
      for(const [back,route] of Object.entries(toFork)){
        await load(saved);
        await cross(back,fork,route.side,route.feet,run?20:30,run,route.ground,route.steps);
        if(back==='ne'){
          const returned=await saveReload('back-to-junction-'+out+'-'+run);
          await map(await known(returned),'map-at-road-'+out+'-'+run,null,[[fork,flat]]);
        }
      }
    }
  }
}

export async function playJunctionNorth({cross,load,walk,saveReload,approaches,source,state,map}){
  const dirt='southern_dirt_road',bend='tower_crossroads_highway',roads='tower_desert_crossroads';
  const fromPocket={
    n:{side:'s',feet:{[bend]:[236,239],[roads]:[245,237]},at:[224,150],steps:[[224,132],[224,117]]},
    ne:{side:'sw',feet:{[fork]:[124,239],[bend]:[120,237]},at:[351,142],steps:[[360,130],[377,117]]},
    e:{side:'w',feet:{[fork]:[58,164],[bend]:[56,173]},at:[423,140],steps:[[447,140],[462,140]]},
  };
  const fromRoads={s:[[245,240],[[245,256],[245,275]]]};
  const fromBend={s:[[236,239],[[236,254],[236,273]]],sw:[[120,237],[[104,249],[92,259]]],
    w:[[56,173],[[36,173],[17,173]]]};
  approaches[dirt]={nw:[[86,150],[74,136],[62,127],[48,121]]};
  await load(source);
  await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
  await cross('s','highway_eastern_desert','n',[237,154],10,true,[237,241],[[237,250],[239,262],[239,274]]);
  await cross('s',dirt,'n',[234,154],20,true,[243,244],[[241,260],[239,274]]);
  await walk('nw',fork,'se',{moves:1});
  await cross('w',flat,'e',[423,140],10,true,toFlat.w.ground,toFlat.w.steps);
  const fromFork=await saveReload('west-of-junction-via-crater');
  const stops=new Map();
  for(let tryNumber=0;tryNumber<24&&stops.size<2;tryNumber++){
    await load(fromFork);
    const r=fromPocket.n,targets=[bend,roads];
    assert.deepEqual(new Set((await state()).exits.find(e=>e.dir==='n').possibleTargets),new Set(targets));
    await cross('n',targets,r.side,r.feet,20,true,r.at,r.steps);
    const target=(await state()).room;
    if(!stops.has(target))stops.set(target,await saveReload('north-draw-'+target));
  }
  assert.deepEqual(new Set(stops.keys()),new Set([bend,roads]));
  for(const [room,file] of stops){
    const ways=room===bend?fromBend:fromRoads;
    for(const [into,[at,steps]] of Object.entries(ways)){
      await load(file);
      const back={s:'n',sw:'ne',w:'e'}[into];
      const feet={s:[224,153],sw:[351,142],w:[423,140]}[into];
      await cross(into,flat,back,feet,10,true,at,steps);
      const stored=await saveReload('saved-from-'+room+'-'+into);
      await map(await known(stored),'map-from-'+room+'-'+into,null,[[flat,room]]);
      for(const [out,route] of Object.entries(fromPocket)){
        const targets=out==='n'?[room]:room===bend?[bend]:[fork,bend],seen=new Set();
        for(let attempt=0;attempt<24&&seen.size<targets.length;attempt++){
          await load(stored);
          const exit=(await state()).exits.find(e=>e.dir===out);
          if(targets.length===1){assert.equal(exit.target,targets[0]);assert.ok(!exit.possibleTargets?.length);}
          else assert.deepEqual(new Set(exit.possibleTargets),new Set(targets));
          await cross(out,targets,route.side,route.feet,20,true,route.at,route.steps);
          const result=(await state()).room;
          if(!seen.has(result)&&out==='n')await saveReload('returned-north-from-'+room+'-'+into);
          seen.add(result);
        }
        assert.deepEqual(seen,new Set(targets));
      }
    }
  }
}
