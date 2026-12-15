import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const foothills='southern_foothills',flat='highway_eastern_desert',dirt='southern_dirt_road';
const south='south_of_tower',fork='tower_far_south_highway';

export async function playSouthFoothills({load,walk,saveReload,state,map,inspect,approaches,source,records,evidence,device,page,click,point,until,drain,shot}){
  const real=name=>join(evidence,'t143-southern-dirt-played',device+'-'+name+'.json');
  const saved=async file=>JSON.parse(await readFile(file)).engine.state;
  approaches[south]={se:[[330,226],[350,242],[362,252],[373,263]]};
  approaches[flat]={se:[[351,240],[376,253],[396,268]]};
  approaches[dirt]={
    nw:[[86,150],[74,136],[62,127],[48,121]],
    e:[[417,171],[436,171],[459,171]],ne:[[350,149],[370,134],[391,118]],
  };
  approaches[foothills]={
    ne:[[191,194],[207,185],[219,176],[225,168]],e:[[292,222],[307,210],[322,201],[329,194]],
    se:[[351,242],[365,235],[379,227],[389,222]],
    s:[[247,235],[241,251],[237,273]],sw:[[143,226],[127,245],[104,262]],
    w:[[63,198],[50,201],[38,204],[18,205]],
  };
  async function reached(name,from,origin){
    const file=await saveReload(name),data=await saved(file);
    assert.equal(data.counters.southern_foothills_origin,origin);
    const marker=(await state()).routeMarker;
    if(marker){
      assert.ok(!marker.exit.label.includes('制作'),'来向落点不应提示未完成的另一条路');
      const canvas=await page.locator('canvas').boundingBox(),title=await page.locator('.location').boundingBox();
      const left=canvas.x+marker.left*canvas.width/480,top=canvas.y+marker.top*canvas.height/288;
      assert.ok(left>title.x+title.width||top>title.y+title.height,'山脚路标无遮挡');
    }
    await map(new Set(data.visited),name+'-map',null,[[from,foothills]]);
    return file;
  }
  await load(source);
  const initial=await state();
  await walk('se',flat,'nw');
  await walk('se',foothills,'nw',{moves:30});
  assert.deepEqual(records.at(-2).feet,[103,184]);
  const viaFlat=await reached('foothills-from-eastern-desert',flat,2);
  await walk('s',dirt,'ne',{moves:30});
  await walk('nw',fork,'se',{moves:1});
  const end=await state();
  assert.equal(end.turns-initial.turns,81);
  assert.equal(end.desertClock.seconds-initial.desertClock.seconds,1215);
  await saveReload('junction-after-foothills-loop');
  await load(viaFlat);
  for(const dir of ['ne','e','se'])await walk(dir,foothills,null,{moves:0,refused:true,refusalText:/陡.*崎岖/});
  await inspect('mountains',/东方/,[418,56]);
  await inspect('tower',/灰色的手指/,[24,141]);
  const before=await state();
  if(device==='touch')await point(373,142);
  else{
    await point(296,208);await until(s=>!s.navigation.path.length&&s.nearby==='山麓','在山脚站定');await page.keyboard.press('f');
  }
  const observed=await until(s=>s.mode==='dialogue'&&s.lastCommand==='examine foothills','查看山麓');
  assert.match(observed.dialogue.text,/崎岖险峻/);
  assert.equal(observed.turns,before.turns+1);
  if(device==='touch')await click('#foothills-climb');
  else{
    const selected=()=>page.locator('#foothills-climb').evaluate(button=>button===document.activeElement);
    for(let i=0;i<5&&!await selected();i++)await page.keyboard.press('Tab');
    assert.ok(await selected(),'从对白用 Tab 可以选到攀爬');
    await page.keyboard.press('f');
  }
  const climbed=await until(s=>s.lastCommand==='climb foothills'&&s.mode==='dialogue','试爬山麓');
  assert.equal(climbed.turns,observed.turns+1);
  assert.equal(climbed.room,foothills);
  await shot('active-climb');assert.match((await drain()).join(' '),/陡.*崎岖/);
  records.push({observation:observed.lastCommand,action:climbed.lastCommand,turns:[before.turns,observed.turns,climbed.turns]});
  await walk('w',[flat,dirt],{[flat]:'se',[dirt]:'e'},{moves:30});
  const destinations=new Set([(await state()).room]);
  await saveReload('destination-west-of-foothills');
  // Replay the actual saved arrival. The game chooses the road on every departure.
  for(let attempt=0;attempt<8&&destinations.size<2;attempt++){
    await load(viaFlat);
    await walk('w',[flat,dirt],{[flat]:'se',[dirt]:'e'},{moves:30});
    destinations.add((await state()).room);
  }
  records.push({from:foothills,direction:'w',observedDestinations:[...destinations]});

  for(const [entry,entrance] of [['e','w'],['ne','sw']]){
    await load(real('dirt-from-eastern-flat'));
    await walk(entry,foothills,entrance,{moves:30});
    await reached('foothills-from-dirt-on-'+entry,dirt,1);
  }
  await load(viaFlat);
  await walk('sw',dirt,'ne',{moves:30});
}
