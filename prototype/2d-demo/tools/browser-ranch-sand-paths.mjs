import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='base_of_tower',crater='shallow_crater',ranch='nw_ranch',flat='highway_eastern_desert';
const gateOpen='back_yard_iron_gate_open';

export async function playRanchSandPaths({load,walk,saveReload,state,inspect,approaches,source,records,evidence,device,page,menu,click,point,until,drain,shot}){
  const read=async file=>JSON.parse(await readFile(file)).engine.state;
  async function checkMap(room,chapter,otherRoom,otherChapter,name,route={}){
    const before=await state();
    assert.equal(before.chapter,chapter);assert.equal(before.room,room);
    if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const opened=await until(s=>s.mode==='map'&&s.map.chapter===chapter,'打开所在章节地图');
    assert.equal(opened.map.selected,room);
    const chapterPicker=page.locator('.chapter-map-chapter');
    assert.equal(await chapterPicker.inputValue(),chapter);
    const marker=id=>page.locator('.chapter-map [data-room-id="'+id+'"]');
    assert.equal(await marker(room).count(),1);assert.equal(await marker(otherRoom).count(),0);
    const summary=await page.locator('.chapter-map-detail .map-route-summary').innerText();
    const directions=route.directions??(chapter==='ranch'?['西','西南']:['东','东北']);
    const destination=route.destination??(chapter==='ranch'?'公路东侧荒地（新墨西哥沙漠）':'牧场西北（牧场）');
    const shown=summary.split('\n').filter(line=>line.endsWith(' · '+destination))
      .flatMap(line=>line.split(' · ')[0].split(' / '));
    assert.deepEqual(shown.sort(),[...directions].sort(),summary);
    await shot('map-'+name);
    await chapterPicker.selectOption(otherChapter);
    assert.equal(await marker(otherRoom).count(),1);assert.equal(await marker(room).count(),0);
    await click('.chapter-map-close');
    const after=await state();
    assert.equal(after.turns,before.turns);assert.equal(after.chapter,chapter);
    records.push({map:name,current:chapter,other:otherChapter,room,summary});
  }
  if(process.argv.includes('--ranch-foothills')){
    const {playRanchFoothills}=await import('./browser-ranch-foothills.mjs');
    return playRanchFoothills({checkMap,load,walk,saveReload,state,inspect,approaches,records,evidence,device,page,click,point,until,drain,shot});
  }
  if(process.argv.includes('--southeast-ranch-sand')){
    const {playSoutheastBorder}=await import('./browser-southeast-ranch-sand.mjs');
    return playSoutheastBorder({checkMap,load,walk,saveReload,state,approaches,records,source});
  }
  if(process.argv.includes('--southwest-ranch-sand')){
    const {playSouthwestBorder}=await import('./browser-southwest-ranch-sand.mjs');
    return playSouthwestBorder({checkMap,load,walk,saveReload,state,approaches,records,evidence,device,page,point,until,drain});
  }
  async function toggleGate(open){
    const before=await state();
    assert.equal(before.flags.includes(gateOpen),!open);
    await point(...(open?[229,131]:[253,137]));
    const cmd=(open?'open':'close')+' iron gate';
    const moved=await until(s=>s.lastCommand===cmd&&s.mode==='dialogue','操作铁门 '+cmd);
    assert.equal(moved.turns,before.turns+1);assert.equal(moved.flags.includes(gateOpen),open);
    await drain();records.push({command:cmd,turn:moved.turns});
  }
  approaches[base].se=[[408,256],[423,266],[438,275]];
  approaches[crater]={se:[[381,251],[398,261],[411,267],[422,275]]};
  approaches[ranch]={
    w:[[138,162],[99,160],[54,155],[18,155]],
    sw:[[142,189],[112,194],[84,208],[56,225],[19,242]],
  };
  approaches[flat]={e:[[416,167],[432,175],[446,178],[462,178]],ne:[[350,162],[368,145],[382,133],[392,120]]};
  await load(source);const original=await state();
  await walk('se',crater,'nw');
  await walk('se',ranch,'nw');
  const corner=await saveReload('northwest-corner-from-tower');
  for(const [dir,landed,feet,open] of [['w','e',[425,178],false],['sw','ne',[364,148],true]]){
    await load(corner);
    if(open)await toggleGate(true);
    await walk(dir,flat,landed);
    assert.equal((await state()).chapter,'desert');
    assert.deepEqual(records.at(-2).feet,feet);
    const imported=await saveReload('desert-from-ranch-'+dir,undefined,{binoculars:'windmill'}),arrived=await read(imported);
    assert.equal(arrived.chapter,'desert');assert.equal(arrived.counters.eastern_highway_desert_origin,7);
    assert.equal(arrived.flags.includes(gateOpen),open);
    await checkMap(flat,'desert',ranch,'ranch','desert-via-'+dir);
    for(const [back,entry,returnFeet] of [['e','w',[58,155]],['ne','sw',[56,225]]]){
      await load(imported);
      await walk(back,ranch,entry,{moves:30});
      assert.deepEqual(records.at(-2).feet,returnFeet);
      const atCorner=await saveReload('ranch-returned-'+dir+'-'+back,undefined,{binoculars:'windmill'}),returned=await read(atCorner);
      assert.equal(returned.chapter,'ranch');assert.equal(returned.flags.includes(gateOpen),open);
      assert.equal(returned.turns-original.turns,open?91:90);
      await checkMap(ranch,'ranch',flat,'desert','ranch-'+dir+'-'+back);
      if(open&&back==='ne')await toggleGate(false);
    }
  }
  // This older, genuinely played ranch save has already recovered the binoculars.
  const withOptics=join(evidence,'t115a-road-time',device+'-returned-northwest.json');
  assert.equal((await read(withOptics)).itemLoc.binoculars,'inventory');
  await load(withOptics);const possessions=(await state()).inventory;
  await walk('w',flat,'e');await walk('e',ranch,'w',{moves:30});
  assert.deepEqual((await state()).inventory,possessions);
  records.push({returnWithRecoveredOptics:true,source:withOptics,clock:(await state()).desertClock});
  for(const name of ['east-flat-from-south_of_tower-se','east-flat-from-tower_south_highway-e']){
    const old=join(evidence,'t142-highway-east-label-final',device+'-'+name+'.json');
    await load(old);
    assert.ok(!(await state()).exits.some(e=>['e','ne'].includes(e.dir)&&e.target===ranch&&!e.possibleTargets?.length&&!e.locked));
    records.push({otherSource:name,ranchAccess:false});
  }
}
