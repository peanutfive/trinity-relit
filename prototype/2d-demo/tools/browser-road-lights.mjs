import assert from 'node:assert/strict';

const base='base_of_tower',bend='nw_of_tower',inner='tower_nw_road',outer='tower_outer_road';
const known='tower_outer_shelters_recognized';

export async function playLights(ctx,route){
  const {act,point,mark,state,sprint,sign,help,shot,load,drain,tick,follow,until,page,click,touch,choose}=ctx;
  const clock=async seconds=>assert.equal((await state()).desertClock.seconds,seconds);
  if(route==='--track-driver'||route==='--track-portrait')return playJeep(ctx,route);
  if(route==='--track-shoulder'){
    await clock(18795);
    await sprint('nw',[18,131],bend);
    await sprint('nw',[32,89],inner);
    await clock(19095);
    await point(148,274);
    await sign('s',/至少跑一程/);
    assert.ok((await state()).player.x<170);
    await sprint('s',null,'tower_southwest_desert');
    await clock(19245);
    await help(/北边.*塔西北公路/,'other-road');
    await mark('from-inner');
    await point(461,174);
    const back=await sign('e',touch?/长按跑 5分/:/7分30秒/);
    assert.doesNotMatch(back.text,/去向不定/);
    await sprint('e',null,inner,20);
    await clock(19545);
    await mark('back-on-pavement');
    return;
  }
  if(route==='--track-dunes'||route==='--track-retreat'){
    const sand='tower_southwest_desert',start=await state();
    if(route==='--track-retreat'){
      await clock(19545);
      assert.ok(start.inventory.includes('snapshot'));
      await choose(/^黑白照片/);
      await point(217,274);
      const marker=await sign('s',touch?/长按跑去.*来不及折返/:/只够跑去.*来不及折返/);
      const box=await page.locator('canvas').boundingBox();
      for(const id of ['#hand-kit','#hint']){
        const b=await page.locator(id).boundingBox();
        if(!b)continue;
        assert.ok(box.x+(marker.left+marker.width)*box.width/480<=b.x || box.x+marker.left*box.width/480>=b.x+b.width ||
          box.y+(marker.top+marker.height)*box.height/288<=b.y || box.y+marker.top*box.height/288>=b.y+b.height,id);
      }
      await shot('no-return');
      await click('#clear-hand');
      assert.equal((await state()).turns,start.turns);
      await point(452,254);await sign('se',touch?/长按跑/:/只够赶路/);
      await sprint('se',null,bend);
      await clock(19695);
      assert.deepEqual((await state()).inventory,start.inventory);
      await mark('retreat');
      return;
    }
    await clock(19245);
    await point(20,176);await sign('sw',touch?/长按跑/:/Shift\+F.*来回/);
    assert.equal((await state()).turns,start.turns);
    await sprint('sw',null,sand);
    await clock(19395);
    await help(/东北.*正北.*灯光公路/,'bearings');
    const checkpoint=await mark('dunes');
    await point(461,174);await sign('e',/去向不定/);
    assert.equal((await state()).turns,start.turns+10);
    await shot('uncertain');
    for(const dir of ['n','ne']){
      if(dir==='ne'){
        await load(checkpoint);
        await tick(550); // let the restored scene's entry safeguard expire
      }else await point(229,115);
      await sign(dir,touch?/长按跑 5分/:/只够赶路/);
      assert.equal((await state()).turns,start.turns+10);
      await sprint(dir,null,outer,20);
      await clock(19695);
      assert.deepEqual((await state()).inventory,start.inventory);
      assert.ok((await state()).roadrunner.visible);
      await mark('return-'+dir);
    }
    return;
  }
  if(route==='--track-lights'){
    await clock(18795);
    await help(/西北/,'trailhead');
    for(const [room,x,y,cue] of [[bend,18,131,/右下/],[inner,32,89,/塔西北/],[outer,40,104,/车门/]]){
      const before=await state();
      await point(x,y);
      await sign('nw',/分/);
      assert.equal((await state()).turns,before.turns);
      await sprint('nw',null,room);
      await help(cue,'hint-'+room);
      await clock(before.desertClock.seconds+150);
    }
    await clock(19245);
    await mark('lights');await shot('approach');
    for(const [room,x,y] of [[inner,449,252],[bend,451,256],[base,461,236]]){
      const before=await state();
      await point(x,y);
      await sign('se',room===base&&!touch?/只够赶路/:/分/);
      assert.equal((await state()).turns,before.turns);
      await sprint('se',null,room);
    }
    await clock(19695);
    await mark('home');
    return;
  }
  const start=await state();
  assert.ok(!start.flags.includes(known));
  await point(115,118);await sign('nw',/房舍/);
  await point(86,106);
  await until(s=>s.mode==='dialogue'&&s.lastCommand==='nw','警告');
  assert.match((await drain()).join(''),/看看远处/);
  await tick(700);
  assert.ok((await state()).flags.includes(known));
  assert.equal((await state()).turns,start.turns);
  await sign('nw',/探照灯/);await shot('warned');
  await mark('warned');await help(/暴露/,'danger');
  await point(115,118);await sign('nw',/探照灯/);
  assert.equal((await state()).turns,start.turns);
  await act('examine shelters',[46,86],outer);
  await act('examine road',[187,153],outer);
  await act('examine shelters',[46,86],outer);
  await mark('closer');
  await load();
  await act('examine shelters',[46,86],outer);
  assert.ok((await state()).flags.includes(known));
  await sign('nw',/探照灯/);
  await point(86,106);
  await until(s=>s.lastCommand==='nw','走入灯下');await drain();
  const end=await until(s=>s.mode==='ending','河岸');
  assert.equal(end.turns,start.turns+1);
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);
    if(touch)await click('#ending-next');else await page.keyboard.press('f');
  }
  await click('#ending-restore');
  await until(s=>s.room===outer&&!s.ending&&!s.dead,'退回路肩');await drain();
  assert.equal((await state()).turns,end.turns);
  await act('run se',follow(449,252),inner,{cost:10});
  await act('run nw',follow(43,104),outer,{cost:10});
  assert.ok((await state()).flags.includes(known));
  await mark('back-in-sight');
}

async function playJeep(ctx,route){
  const {act,mark,state,help,shot,load,drain,follow,page,click,touch,saved,choose,menu}=ctx;
  const cabin='parked_jeep_interior',inside='tower_outer_jeep_door_open';
  const more=selector=>({choice:selector});
  const start=await state();
  assert.equal(start.desertClock.seconds,19245);
  const use=async(selector,offset=1)=>{
    for(let i=0;i<offset;i++)await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(()=>document.activeElement.id),selector);
    await page.keyboard.press('f');
  };
  if(route==='--track-driver'){
    await act('examine jeep',[342,137],outer,more('#jeep-continue'));
    await shot('mud');
    await act('open door',touch?[292,144]:()=>use('jeep-continue'),outer,more('#jeep-continue'));
    assert.equal((await state()).dialogue.total,1);
    await shot('open-door');
    await act('enter jeep',touch?[302,112]:()=>use('jeep-continue'),cabin);
    assert.equal((await state()).roadrunner.visible,false);
    await help(/车门.*皮革/,'seated');
    await mark('aboard');
    await act('examine radio',[309,167],cabin);
    await act('close door',[54,102],cabin);
    await help(/关着/,'closed');
    await act('out',[82,235],cabin,{cost:0});
    await mark('closed');
    assert.ok(!(await state()).flags.includes(inside));
    await act('open door',[42,139],cabin);
    await act('out',[82,235],outer);
    assert.ok((await state()).roadrunner.visible);
    assert.ok((await state()).flags.includes(inside));
    await mark('roadside');
    await load();
    await act('enter jeep',[376,126],cabin);
    assert.equal((await state()).turns,start.turns+1);
    return;
  }
  await act('enter jeep',[376,126],cabin);
  const look=touch?[210,202]:async()=>{
    for(let i=0;i<6 && (await state()).nearby!=='钱包';i++)await page.keyboard.press('ArrowRight');
    assert.equal((await state()).nearby,'钱包');
    await page.keyboard.press('f');
  };
  await act('examine wallet',look,cabin,more('#wallet-fold'));
  assert.equal((await state()).dialogue.total,1);
  await shot('leather');
  await drain();await mark('put-down');
  await act('examine wallet',look,cabin,more('#wallet-pickup'));
  const lines=await act('take wallet',touch?'#wallet-pickup':()=>use('wallet-pickup',2),cabin,more('#wallet-fold'));
  assert.match(lines.join(''),/太重/);
  assert.equal((await saved()).itemLoc.wallet,cabin);
  await shot('weight');
  await act('open wallet',[240,touch?144:84],cabin,more('#wallet-see-photo'));
  await shot('unfold');
  await act('examine snapshot',[touch?322:303,touch?140:81],cabin,more('#wallet-recognize-boy'));
  assert.doesNotMatch((await state()).dialogue.text,/泡泡棒/);
  await shot('picture');
  await act('examine boy in snapshot',touch?[240,130]:()=>use('wallet-recognize-boy'),cabin,more('#wallet-take-photo'));
  assert.match((await state()).dialogue.text,/泡泡棒/);
  await shot('wand');
  await act('take snapshot','#wallet-take-photo',cabin);
  const inventory=await saved();
  assert.equal(inventory.itemLoc.snapshot,'inventory');
  assert.equal(inventory.itemLoc.wallet,cabin);
  assert.equal(inventory.score,start.score);
  await mark('keepsake');
  await act('close wallet',[191,201],cabin);
  await act('out',[82,235],outer);
  await act('run se',follow(449,252),inner,{cost:10});
  assert.ok((await state()).roadrunner.visible);
  assert.equal((await saved()).itemLoc.snapshot,'inventory');
  await mark('departed');
  await choose(/^黑白照片/);
  if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
  await act('examine snapshot',touch?'#inventory-snapshot-look':'f',inner,more('#wallet-recognize-boy'));
  assert.equal(await page.locator('#wallet-take-photo').count(),0);
  const detail=await act('examine boy in snapshot',touch?[240,130]:()=>use('wallet-recognize-boy'),inner);
  assert.match(detail.join(''),/泡泡棒/);
  await mark('remembered');
}
