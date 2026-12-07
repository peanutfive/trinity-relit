import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const foothills='tower_eastern_foothills', desert='tower_eastern_desert';

export async function playEasternFoothills({load,walk,saveReload,state,map,inspect,approaches,device,evidence}){
  const input=join(evidence,'t131-eastern-accepted',device+'-eastern-flat-from-tower.json');
  const savedState=async path=>JSON.parse(await readFile(path)).engine.state;
  const fromTower=await savedState(input);
  await load(input);
  const east=(await state()).exits.find(exit=>exit.dir==='e'&&exit.target===foothills);
  assert.ok(east,'荒地东侧可走到山脚');
  approaches[desert]??={};
  approaches[desert].e=[[east.x-51,east.y],[east.x-21,east.y],[east.x,east.y]];
  approaches[foothills]={
    n:[[207,186],[207,156]],nw:[[121,190],[78,162]],ne:[[319,186],[354,157]],
    e:[[414,183],[462,180]],se:[[410,197],[457,214]],w:[[110,192],[63,189],[16,185]],
  };
  await map(new Set(fromTower.visited),'before-foothills');
  await walk('e',foothills,'w',{moves:30});
  const reached=await saveReload('foothills-from-eastern-flat');
  const foothillSave=await savedState(reached);
  await map(new Set(foothillSave.visited),'foothills-map',null,[[desert,foothills]]);
  for(const dir of ['ne','e','se'])
    await walk(dir,foothills,undefined,{refused:true,refusalText:/陡.*崎岖/});
  await walk('n',foothills,undefined,{refused:true});
  await saveReload('foothills-after-refusal');
  await walk('nw',foothills,undefined,{refused:true});
  await inspect('foothills',/崎岖险峻/,[395,124]);
  await inspect('mountains',/东方/,[414,72]);
  await inspect('tower',/灰色的手指/,[45,137]);
  await walk('w',desert,'e',{moves:30});
  const back=await saveReload('east-from-foothills');
  assert.equal((await savedState(back)).counters.eastern_desert_origin,0);
  await map(new Set((await savedState(back)).visited),'returned-from-foothills-map',null,[[foothills,desert]]);
}
