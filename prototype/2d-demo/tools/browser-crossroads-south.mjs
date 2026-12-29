import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const flank='sw_of_tower',middle='tower_southern_desert',south='crossroads_southern_desert';
const junction='tower_desert_crossroads',plain='junction_western_desert',bend='tower_crossroads_highway',fork='tower_far_south_highway';
const read=async f=>JSON.parse(await readFile(f)).engine.state;
export async function playCrossroadsSouth({cross,load,walk,state,approaches,map,inspect,saveReload,source,page,click,menu,device,until,records,shot}){
  approaches.base_of_tower.sw=[[148,242],[139,253],[123,260],[101,275]];
  approaches[flank]={w:[[65,167],[43,168],[16,169]]};
  approaches[middle]={s:[[267,210],[264,220],[261,235],[260,253],[260,273]],se:[[378,222],[399,236],[424,255],[444,268]]};
  approaches[south]={n:[[231,151],[231,134],[231,118]],se:[[300,231],[316,246],[330,263]],
    s:[[235,239],[235,255],[235,274]],sw:[[106,248],[88,261],[74,273]],w:[[49,175],[33,175],[16,175]],nw:[[105,141],[92,130],[79,118]]};
  await load(source);await walk('sw',flank,'ne');await walk('w',middle,'e');
  const baseline=await saveReload('south-desert-via-tower-flank'),link=process.argv.includes('--crossroads-south-link');
  const targets=[south,junction],ends={[south]:[231,155],[junction]:[221,142]};
  let atSouth;
  for(const run of link?[true]:[false,true]){
    const seen=new Set();
    for(let i=0;i<24&&(link?!atSouth:seen.size<2);i++){
      await load(baseline);
      assert.deepEqual(new Set((await state()).exits.find(e=>e.dir==='s').possibleTargets),new Set(targets));
      await cross('s',targets,'n',ends,run?20:30,run,[261,241],[[260,257],[260,273]]);
      const room=(await state()).room;
      if(!seen.has(room)){
        const file=await saveReload('to-'+room+(run?'-running':'-walking'));
        if(room===south)atSouth=file;
        if(!link&&room===south){
          await checkMapLabel();
          await cross('n',middle,'s',[261,235],run?20:30,run,[231,149],[[231,134],[231,118]]);
          const back=await saveReload('returned-via-south-'+run);
          const routes=(await state()).exits;
          assert.deepEqual(new Set(routes.find(e=>e.dir==='e').possibleTargets),new Set(['tower_southwest_road',flank]));
          assert.deepEqual(new Set(routes.find(e=>e.dir==='s').possibleTargets),new Set(targets));
          await walk('se',junction,'nw',{moves:1});
          await map(new Set((await read(back)).visited.concat(junction)),'map-after-dirt-shortcut-'+run,null,[[middle,south],[middle,junction]]);
        }
      }
      seen.add(room);
    }
    if(!link)assert.deepEqual(seen,new Set(targets));
  }
  await load(atSouth);
  if(link){
    for(const [dir,entrance,feet,at,steps] of [
      ['e','w',[75,209],[424,173],[[445,173],[463,173]]],['ne','w',[132,246],[351,136],[[364,128],[378,119]]],
    ]){
      await load(atSouth);await cross(dir,plain,entrance,feet,20,true,at,steps);
      // Since the western fork opened, west can return here or reach the
      // blockhouse. Neither arrival should trigger it without another input.
      const landed=await state();
      assert.equal(landed.navigation.arrival.matched,true);
      assert.deepEqual(new Set(landed.exits.find(e=>e.dir==='w').possibleTargets),new Set([south,'desert_blockhouse']));
      assert.ok(landed.exits.find(e=>e.dir==='sw').locked);
      assert.equal(landed.routeMarker,null);
      const file=await saveReload('entered-junction-west-via-'+dir);
      await map(new Set((await read(file)).visited),'map-linked-'+dir,null,[[south,plain]]);
      if(dir==='e')await checkForkTrail();
      for(const [out,candidates,side,landing,ground,remaining] of [
        ['n',[bend,junction],'s',{[bend]:[236,239],[junction]:[245,237]},[224,150],[[224,132],[224,117]]],
        ['ne',[fork,bend],'sw',{[fork]:[124,239],[bend]:[120,237]},[351,142],[[360,130],[377,117]]],
        ['e',[fork,bend],'w',{[fork]:[58,164],[bend]:[56,173]},[423,140],[[447,140],[462,140]]],
      ]){
        const seen=new Set();
        for(let i=0;i<24&&seen.size<2;i++){
          await load(file);const active=await state();
          assert.deepEqual(new Set(active.exits.find(e=>e.dir===out).possibleTargets),new Set(candidates));
          await cross(out,candidates,side,landing,20,true,ground,remaining);
          const destination=(await state()).room;
          if(!seen.has(destination))await saveReload('continued-'+dir+'-'+out+'-'+destination);
          seen.add(destination);
        }
        assert.deepEqual(seen,new Set(candidates));
      }
    }
    return;
  }
  await inspect('tower',/灰色的手指/,[138,103],'examine tower',[148,155]);
  await inspect('mountains',/东方/,[429,97],'examine mountains',[378,155]);
  for(const dir of ['se','s','sw','w','nw'])await walk(dir,south,null,{refused:true,refusalText:/荒[地漠]|沙漠/});

  async function checkForkTrail(){
    const before=await state();
    if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    await until(s=>s.mode==='map','检查来路与岔路');
    const linkTo=id=>page.locator('.chapter-map .map-connection').evaluateAll((paths,[a,b])=>{
      const path=paths.find(p=>[p.dataset.from,p.dataset.to].sort().join('|')===[a,b].sort().join('|'));
      return path&&{active:path.dataset.active,opacity:Number(getComputedStyle(path).opacity)};
    },[south,id]);
    const incoming=await linkTo(plain);
    assert.equal(incoming.active,'true');assert.ok(incoming.opacity>0);
    const onward=await linkTo(middle);
    assert.equal(onward.active,'false');assert.ok(onward.opacity>0);
    const summary=page.locator('.chapter-map .map-route-summary');
    assert.match(await summary.innerText(),/西 · 可能抵达 · 十字路口南部荒地/);
    await click('.chapter-map [data-room-id="'+south+'"] .map-marker');
    const outgoing=await linkTo(plain);
    assert.equal(outgoing.active,'true');assert.ok(outgoing.opacity>0);
    assert.equal((await linkTo(middle)).active,'true');
    assert.match(await summary.innerText(),/东北 \/ 东|东 \/ 东北/);
    assert.doesNotMatch(await summary.innerText(),/可能抵达/);
    await shot('southern-route-selection');await click('.chapter-map-close');
    assert.equal((await state()).turns,before.turns);
    records.push({incoming,outgoing});
  }
  async function checkMapLabel(){
    const before=await state();
    if(device==='touch'){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    await until(s=>s.mode==='map','打开荒地地图');
    const label=page.locator('[data-room-id="'+south+'"] .map-label');
    const rect=await label.boundingBox(),frame=await page.locator('.chapter-map svg').boundingBox();
    const controls=await page.locator('.chapter-map-tools').boundingBox();
    assert.ok(rect&&frame&&controls);
    assert.ok(rect.x>=frame.x&&rect.y>=frame.y&&rect.x+rect.width<=frame.x+frame.width&&rect.y+rect.height<=frame.y+frame.height,'当前荒地地名应完全留在图框内');
    assert.ok(rect.y+rect.height<=controls.y||rect.y>=controls.y+controls.height||rect.x+rect.width<=controls.x||rect.x>=controls.x+controls.width,'地图按钮挡住了地名');
    await shot('current-southern-label');await click('.chapter-map-close');
    assert.equal((await state()).turns,before.turns);records.push({labelBounds:rect,mapBounds:frame,controlsBounds:controls});
  }
}
