import assert from 'node:assert/strict';

const room='base_of_tower',beak='roadrunner_beak';
export async function playTowerOffer(ctx,route){
  const {act,state,page,point,shot,tick,choose,load,saved,mark,touch,touchSession,until}=ctx;
  const early=route==='--track-offer-early';
  const id=route.endsWith('-ruby')?'ruby':'bandage';
  const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
  const hint=()=>page.locator('#hint').innerText();
  const initial=await state();
  async function spot(){
    const v=await state(),target=bird(v);
    assert.ok(target && v.roadrunner.visible);
    return target.pointerShape;
  }
  async function focus(label){
    const before=await state();
    for(let step=0;step<35;step++){
      const s=await state(),b=bird(s);
      const dx=b.x-s.player.x,dy=b.y-s.player.y;
      if(Math.hypot(dx,dy)<b.radius-1)break;
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await tick(32);}finally{await page.keyboard.up(key);}
    }
    for(let i=0;i<10;i++){
      if((await state()).nearby===label)break;
      await page.keyboard.press('Tab');
    }
    const after=await state();
    assert.equal(after.nearby,label);
    assert.equal(after.turns,before.turns);
  }
  async function beside(){
    const b=bird(await state());
    // Walk to bare earth beside the bird, outside the painted silhouette.
    await point(b.x,b.y+11);
    await until(s=>!s.navigation.path.length,'走到走鹃身旁');
    assert.equal((await state()).turns,initial.turns);
  }
  async function gesture(label){
    const {x,y}=await spot();
    if(!touch){
      await focus('走鹃');
      await page.keyboard.press('Tab');
      assert.equal((await state()).nearby,label);
      await page.keyboard.press('Shift+Tab');
      assert.equal((await state()).nearby,'走鹃');
      await page.keyboard.press('Tab');
      assert.ok((await hint()).includes(label));
      await shot('tab-'+id);await page.keyboard.press('f');
      return;
    }
    const stage=await page.locator('canvas').boundingBox();
    const fingers=[{x:stage.x+stage.width*x/480,y:stage.y+stage.height*y/288,id:1}];
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
    await page.waitForTimeout(630);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function direct(){
    if(!touch){
      await focus('走鹃');
      await page.keyboard.press('f');
      return;
    }
    const {x,y}=await spot();await point(x,y);
  }
  async function check(where,name){
    const s=await state();
    assert.equal(s.score,initial.score);
    assert.equal(s.inventory.includes(id),where==='inventory');
    assert.equal(bird(s).visualOptions.beakItem===id,where===beak);
    assert.equal(s.objects.filter(o=>o.itemId===id).length,Number(where===room));
    await mark(name);
    assert.equal((await saved()).itemLoc[id],where);
    await shot(name);
  }
  if(early){
    assert.equal(initial.desertClock.seconds,18690);
    if(!touch)await beside();
    await choose(/^绷带$/);
    await act('show bandage to roadrunner',()=>gesture('亮出绷带'),room);
    assert.equal((await state()).heldItem,id);
    await check('inventory','shown');
    await choose(/^绷带$/);
    await act('give bandage to roadrunner',direct,room);
    await check(beak,'in-beak');
  }
  const before=await state();
  if(!touch){
    await focus('走鹃');assert.match(await hint(),/从喙中取回/);
  }
  await act('ask roadrunner for '+id,()=>gesture(id==='ruby'?'开口索回红宝石':'开口索回绷带'),room,{cost:0});
  assert.equal((await state()).turns,before.turns);
  await check(room,'at-feet');
  if(!early){
    await load();await tick(560);
    await act('take '+id+' from roadrunner',direct,room);
    await check('inventory','reclaimed');
  }
}
