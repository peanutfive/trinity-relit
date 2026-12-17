import assert from 'node:assert/strict';

const base='base_of_tower',lid='tower_ruby_box',hand='inventory';
const feet=o=>[o.x,o.y];
export async function playTowerMinute({page,touch,entry,load,point,until,state,tick,shot,records,
  checkpoint,perform,watch,menu,click,press,finishEnding}){
  async function check(turns,where=hand){
    const s=await state();
    assert.equal(s.room,base);assert.equal(s.turns,turns);assert.equal(s.score,30);
    assert.equal(s.desertClock.seconds,19740+15*(turns-286));
    assert.ok(s.roadrunner.visible&&!s.roadrunner.rubyInBeak);
    assert.equal(s.inventory.includes('ruby'),where===hand);
    assert.equal(s.roadrunner.rubyOnBox,where===lid);
    const gems=s.objects.filter(o=>o.itemId==='ruby');
    assert.equal(gems.length,Number(where!==hand));
    if(gems.length){
      const at=gems[0].drawAt??feet(gems[0]);
      records.push({turns,where,gem:at,player:feet(s.player)});
      if(where===lid)assert.deepEqual(at,[190,161]);else assert.notDeepEqual(at,[190,161]);
    }
    return s;
  }
  async function save(name,turns,where=hand){
    const before=await check(turns,where);
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.ruby,where);assert.equal(saved.counters.desert_flare_count,3);
    const s=await check(turns,where);
    assert.deepEqual(feet(s.player),feet(before.player));
    assert.deepEqual(s.roadrunner,before.roadrunner);
    await shot(name);
  }
  async function target(up=false){
    if(touch)return up?point(88,78):point(198,181);
    const label=up?'钢塔':'箱前地面';
    if((await state()).nearby!==label)await point(...(up?[146,155]:[222,199]));
    const near=await until(s=>!s.navigation.path.length,label);
    records.push({turns:near.turns,player:feet(near.player),nearby:near.nearby});
    assert.equal(near.mode,'exploring');assert.equal(near.nearby,label);
    await shot('near-'+(up?'tower':'ground')+'-'+near.turns);
    await page.keyboard.press('f');
  }
  function verifyList(text,where){
    assert.match(text,/走鹃/);assert.match(text,/木箱/);
    assert.equal(text.includes('红宝石'),where===base);
  }
  async function groundView(where){
    await tick(800);
    const red=await page.locator('canvas').evaluate(canvas=>{
      const scale=canvas.width/480,ctx=canvas.getContext('2d');
      function count(x,y,w,h){
        const data=ctx.getImageData(x*scale,y*scale,w*scale,h*scale).data;
        let n=0;
        for(let i=0;i<data.length;i+=4)
          if(data[i]>100&&data[i]>3*data[i+1]&&data[i]>1.5*data[i+2])n++;
        return n;
      }
      return {floor:count(45,136,36,27),lid:count(393,108,35,24)};
    });
    records.push({groundView:where,red});
    assert.equal(red.floor>0,where===base,'走鹃脚边宝石');
    assert.equal(red.lid>0,where===lid,'木箱盖上宝石');
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function place(where,name){
    await load(entry);await check(286);
    await bag();await press(page.getByRole('button',{name:'红宝石',exact:true}));
    assert.equal((await state()).heldItem,'ruby');
    if(where===base){
      await bag();await perform('drop ruby',()=>click('#inventory-drop'),{delta:1});
    }else await perform('put ruby on box',()=>point(185,161),{delta:1});
    await save(name,287,where);
    const result=await perform('look down',async()=>{
      await target();await until(s=>s.mode==='dialogue',name);await groundView(where);
    },{to:base,delta:1,screenshot:name+'-view'});
    verifyList(result.lines.join(''),where);await check(288,where);
  }
  await load(entry);await check(286);
  const view=await perform('examine tower',()=>target(true),{to:base,delta:1,screenshot:'look-up'});
  assert.match(view.lines.join(''),/钢塔/);await check(287);
  await target();
  const down=await until(s=>s.mode==='dialogue','低头看');
  assert.equal(down.lastCommand,'look down');await check(288);
  verifyList(down.dialogue.text,hand);
  records.push({command:down.lastCommand,turns:down.turns,text:down.dialogue.text});
  await groundView(hand);await shot('ground-without-gem');
  const listen='#tower-ground-listen';
  assert.ok(await page.locator(listen).isVisible());
  const quiet=await perform('listen',async()=>{
    if(touch)return click(listen);
    await page.keyboard.press('Tab');
    assert.ok(await page.locator(listen+':focus').isVisible());
    await page.keyboard.press('f');
  },{delta:1,to:base,screenshot:'listen'});
  assert.match(quiet.lines.join(''),/没听到什么异常/);await watch(19785,'last-watch');
  assert.ok(quiet.s.player.x>=215,'倾听时应在箱子右侧');
  await save('last-tower-minute',289);
  const before=await state();
  const end=await perform('look down',()=>target(),{to:base,delta:0});
  assert.equal(end.s.mode,'ending');assert.ok(end.s.flags.includes('desert_time_terminal_river'));
  assert.match(end.lines.join(''),/高塔消失/);
  await finishEnding(end.s,before,'tower-minute');
  await save('last-tower-restored',289);
  await place(base,'ruby-on-ground');
  await place(lid,'ruby-on-lid');
}
