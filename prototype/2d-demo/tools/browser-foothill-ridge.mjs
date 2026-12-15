import assert from 'node:assert/strict';
import {join} from 'node:path';
import {readFile} from 'node:fs/promises';

const north='ranch_foothills',east='tower_eastern_foothills',tower='ne_of_tower',ranch='nw_ranch';

export async function playFoothillRidge({cross,load,saveReload,state,walk,approaches,source,records,evidence,device,map,inspect}){
  const read=async file=>JSON.parse(await readFile(file,'utf8')).engine.state;
  const save=name=>saveReload(name,undefined,{binoculars:'windmill'});
  approaches[ranch]={n:[[112,66],[113,49],[117,32],[120,16]]};
  approaches[north]={n:[[181,199],[159,179],[142,160],[134,149],[128,139]]};
  approaches[east]={s:[[232,224],[235,242],[235,255],[235,274]]};
  if(process.argv.includes('--southern-ridge-branch')){
    return southernBranch({load,walk,saveReload,state,approaches,source,records});
  }
  await load(source);
  await cross('se','shallow_crater','nw',[42,140],10,true,[411,258],[[423,266],[438,275]]);
  await cross('se',ranch,'nw',[82,71],10,true,[389,256],[[406,267],[422,275]]);
  await saveReload('ranch-after-running');
  await walk('n',north,'s');
  await walk('n',east,'s',{moves:30});
  assert.deepEqual(records.at(-2).feet,[235,237]);
  const checkpoint=await save('east-via-foothill-ridge'),saved=await read(checkpoint);
  await map(new Set(saved.visited),'foothill-ridge-map',null,[[east,north]]);
  const candidates=[north,tower],seen=new Set();
  for(let i=0;i<20&&seen.size<2;i++){
    await load(checkpoint);
    const exit=(await state()).exits.find(e=>e.dir==='s');
    assert.deepEqual(new Set(exit.possibleTargets),new Set(candidates));
    await walk('s',candidates,{[north]:'n',[tower]:'n'},{moves:30});
    const dest=(await state()).room;
    assert.deepEqual(records.at(-2).feet,dest===north?[130,177]:[227,234]);
    if(!seen.has(dest))await save('south-return-'+dest);
    seen.add(dest);
  }
  assert.deepEqual(seen,new Set(candidates));
  const late=join(evidence,'t154-ranch-foothills-ui',device+'-ranch-foothills-arrival.json');
  await load(late);await walk('n',east,'s',{moves:30});const lateEast=await save('late-before-south');
  await walk('s',candidates,null,{moves:30,interrupted:true,arrivesAtDeadline:true});
  await load(lateEast);
  await inspect('foothills',/崎岖/,[395,124]);await save('one-turn-too-late');
  await walk('s',candidates,null,{moves:30,interrupted:true});
}


async function southernBranch({load,walk,saveReload,state,approaches,source,records}){
  const start='base_of_tower',flank='north_of_tower',shore='north_reservoir',northeast='ne_ranch',south='southern_foothills';
  approaches[start].n=[[157,173],[172,151],[184,126]];
  approaches[flank]={ne:[[145,225],[133,245],[118,268]]};
  approaches[north].s=[[223,231],[227,250],[228,274]];
  approaches[north].sw=[[108,229],[94,247],[78,267]];
  approaches[shore]={sw:[[68,182],[57,206],[43,227],[36,249],[23,275]]};
  approaches[northeast]={s:[[254,201],[249,228],[249,248],[249,275]]};
  await load(source);await walk('n',flank,'s');await walk('ne',east,'sw');
  const eastern=await saveReload('east-via-tower-north');
  for(let attempt=0;attempt<20;attempt++){
    await load(eastern);await walk('s',[north,tower],'n',{moves:30});
    if((await state()).room===north)break;
  }
  assert.equal((await state()).room,north);
  const checkpoint=await saveReload('north-via-ridge');
  for(const dir of ['s','sw']){
    const candidates=dir==='s'?[south,shore]:[shore,northeast],seen=new Set();
    for(let attempt=0;attempt<20&&seen.size<2;attempt++){
      await load(checkpoint);
      assert.deepEqual(new Set((await state()).exits.find(e=>e.dir===dir).possibleTargets),new Set(candidates));
      await walk(dir,candidates,dir==='s'?'n':'ne',{moves:30,returnExit:room=>room!==south});
      const room=(await state()).room;
      assert.deepEqual(records.at(-2).feet,room===south?[179,209]:room===northeast?[333,99]:dir==='s'?[242,100]:[345,108]);
      if(!seen.has(room)){
        await saveReload('southern-branch-'+dir+'-'+room);
        if(room!==south)await walk(room===shore?'sw':'s','front_yard',room===shore?'ne':'n',{moves:1});
      }
      seen.add(room);
    }
    assert.deepEqual(seen,new Set(candidates));
  }
}
