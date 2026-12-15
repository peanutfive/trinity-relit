import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const base='base_of_tower',tower='ne_of_tower',ridge='ranch_foothills',east='tower_eastern_foothills',crater='shallow_crater';
const known=async file=>new Set(JSON.parse(await readFile(file)).engine.state.visited);

export async function playNorthwestRidge({load,walk,state,saveReload,map,approaches,source,records,page}){
  approaches[base].ne=[[284,148],[314,137],[344,126]];
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[tower]={e:[[86,202],[55,202],[36,202],[16,202]],se:[[130,184],[116,177],[94,168],[77,160]]};
  approaches[crater]={ne:[[364,134],[385,117],[401,99],[410,92]]};
  approaches[ridge]={w:[[57,184],[39,184],[18,184]],nw:[[82,157],[62,143],[51,132]],n:[[181,199],[159,179],[142,160],[134,149],[128,139]]};
  await load(source);await walk('ne',tower,'sw');
  const approach=await saveReload('tower-northeast-start');
  for(const [dir,entrance,feet] of [['e','w',[61,185]],['se','nw',[78,165]]]){
    await load(approach);assert.equal(await page.locator('.compass').getAttribute('aria-label'),'北在下方');
    await walk(dir,ridge,entrance);assert.deepEqual(records.at(-2).feet,feet);
    const arrival=await saveReload('northwest-ridge-from-'+dir);
    assert.equal(JSON.parse(await readFile(arrival)).engine.state.counters.ranch_foothills_origin,5);
    await map(await known(arrival),'map-western-ridge-'+dir,null,[[tower,ridge]]);
    for(const [back,returnEntrance,foot] of [['w','e',[58,201]],['nw','se',[109,181]]]){
      await load(arrival);await walk(back,tower,returnEntrance,{moves:30});
      assert.deepEqual(records.at(-2).feet,foot);
    }
  }
  await load(source);await walk('se',crater,'nw');await walk('ne',ridge,'sw');
  const start=await saveReload('northwest-from-crater'),targets=[east,tower],seen=new Set();
  for(let attempt=0;attempt<20&&seen.size<2;attempt++){
    await load(start);
    const before=await state();
    assert.deepEqual(new Set(before.exits.find(e=>e.dir==='nw').possibleTargets),new Set(targets));
    assert.ok(!before.exits.find(e=>e.dir==='n').possibleTargets?.length);
    await walk('nw',targets,{[east]:'s',[tower]:'se'},{moves:30});
    const dest=(await state()).room;
    assert.deepEqual(records.at(-2).feet,dest===east?[335,247]:[109,181]);
    if(!seen.has(dest))await saveReload('northwest-mixed-'+dest);
    seen.add(dest);
  }
  assert.deepEqual(seen,new Set(targets));
  await load(start);await walk('n',east,'s',{moves:30});
  assert.deepEqual(records.at(-2).feet,[235,237]);
}
