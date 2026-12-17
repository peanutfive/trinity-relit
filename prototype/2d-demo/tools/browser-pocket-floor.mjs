import assert from 'node:assert/strict';

const room='bathroom',hand='inventory',sink='ranch_basin',cloth='bandage',pocket='#inventory-bandage-pocket';
const selection='#held-item';
const floor=[[314,201],[317,220]];
const bird=s=>s.objects.find(o=>o.id==='companion:roadrunner');

export async function playPocketFloor({start,save,load,state,action,inspect,clear,click,shot,page,device,menu,until}){
  const touch=device==='touch';
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function selectCloth(){
    await bag();
    const item=page.getByRole('button',{name:'绷带',exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,cloth);
  }
  async function toggle(put){
    await selectCloth();
    assert.match(await page.locator(selection).innerText(),put?/手中.*绷带/:/口袋.*绷带/);
    await bag();
    assert.match(await page.locator(pocket).innerText(),put?/收|放/:/取|拿/);
    await shot(put?'bandage-to-pocket':'bandage-from-pocket');
    await action(put?'put bandage in pocket':'take bandage from pocket',()=>click(pocket),{caption:/口袋/});
    assert.match(await page.locator(selection).innerText(),put?/口袋.*绷带/:/手中.*绷带/);
    assert.equal((await state()).inventory.filter(id=>id===cloth).length,1);
  }
  async function gather(folder,name,glasses,order){
    const original=await start(folder,name,room,glasses);
    assert.equal(original.itemLoc.bandage,room);assert.equal(original.itemLoc.ruby,room);
    const mixed=glasses===sink,label=mixed?'floor-and-basin':'floor-only';
    const s=await state();
    assert.equal(s.objects.filter(o=>[cloth,'ruby'].includes(o.itemId)).length,2);
    await clear();await inspect('examine floor',...floor,{next:'#bathroom-gather',
      caption:mixed?/红宝石.*绷带/:/绷带.*红宝石/});
    await shot(label+'-before-gather');
    const [canvas,panel]=await Promise.all([page.locator('canvas').boundingBox(),page.locator('#dialogue').boundingBox()]);
    const targets=s.objects.filter(o=>[cloth,'ruby'].includes(o.itemId)).map(o=>[o.label,o.x,o.y-2]);
    targets.push(['走鹃',bird(s).x,bird(s).y-7]);
    if(mixed)targets.push(['池中望远镜',199,81]);
    for(const [name,x,y] of targets){
      const px=canvas.x+x*canvas.width/480,py=canvas.y+y*canvas.height/288;
      assert.ok(px<panel.x||px>panel.x+panel.width||py<panel.y||py>panel.y+panel.height,
        '查看地板时对白框不应遮挡'+name);
    }
    await action('take all',()=>click('#bathroom-gather'),{gained:mixed?[cloth,'ruby','binoculars']:[cloth,'ruby'],caption:order});
    await shot(label+'-after-gather');
    await save(label+'-collected',{ruby:hand,bandage:hand,binoculars:hand});
    const after=await state();
    for(const id of [cloth,'ruby','binoculars']){
      assert.equal(after.inventory.filter(item=>id===item).length,1);
      assert.ok(!after.objects.some(o=>o.itemId===id));
    }
    assert.ok(bird(after));assert.equal(after.heldItem,null);
    await inspect('examine floor',...floor,{caption:/走鹃/});
  }

  await start('t240-polish','bathroom-before-porcelain',room);
  await toggle(true);
  const stored=await save('cloth-in-pocket',{bandage:'pocket'});
  await toggle(false);await save('cloth-unpocketed',{bandage:hand});
  await load(stored);await clear();
  const b=bird(await state());
  await inspect('examine roadrunner',[b.x,b.y],[b.pointerShape.x,b.pointerShape.y],{next:'#bird-show-bandage'},[b.x,b.y+10]);
  await action('show bandage to roadrunner',()=>click('#bird-show-bandage'),{caption:/口袋.*绷带[\s\S]*歪/,
    animation:async()=>{
      const s=await until(s=>s.narrative.currentEvent==='companion_exchange'&&
        s.narrative.groundActors.some(o=>o.id==='companion:exchange-bandage')&&
        s.narrative.groundActors.some(o=>o.id==='companion:arrival'&&o.visualOptions?.headTilt<-.24),'展示取出的绷带');
      assert.equal(s.dialogue,null);await shot('showing-pocketed-bandage');
    }});
  await save('cloth-shown-from-pocket',{bandage:hand});
  assert.equal(bird(await state()).visualOptions.beakItem,'ruby');
  await gather('t234-final','both-gifts-on-bathroom-floor',sink,/望远镜[\s\S]*红宝石[\s\S]*绷带/);
  await gather('t242-verified','cloth-and-ruby-dropped',hand,/绷带[\s\S]*红宝石/);
}
