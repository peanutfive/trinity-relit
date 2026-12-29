import assert from 'node:assert/strict';

export async function collectPair(ctx,route,bird,cargo,atLens){
  const {page,touch,touchSession,state,saved,act,until,tick,shot,mark,original}=ctx;
  const both=route!=='--track-shore-split';
  const shed='tower_roadside_shed',key='key_padlock';
  const at=async id=>(await state()).objects.find(o=>o.itemId===id)?.drawAt;
  const [x,y]=bird.drawAt;
  assert.equal((await saved()).itemLoc[cargo],'roadrunner_beak');
  assert.equal((await state()).desertClock.seconds,atLens);
  const lines=await act(both?'ask roadrunner for key':'point at key',both?[x,y-9]:'#shed-key-point',
    shed,{score:3,cost:both?0:1,frame:['companion_steel',.48,'first-drop']});
  assert.match(lines.join(''),cargo==='ruby'?/放下红宝石.*把钥匙放在你脚边/:/放下绷带.*把钥匙放在你脚边/);
  const a=await at(key),b=await at(cargo);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>20);
  await shot('ground');
  assert.equal((await saved()).itemLoc[cargo],shed);
  assert.equal((await saved()).itemLoc[key],shed);
  const pickBoth=async()=>{
    if(!touch){
      assert.equal((await state()).nearby,'钢钥匙');
      await page.keyboard.press('Tab');
      await until(s=>s.nearby==='一起拾起','选择地上两件');
      await shot('together');
      await page.keyboard.press('f');
    }else{
      const box=await page.locator('canvas').boundingBox();
      const finger={id:0,x:box.x+b[0]*box.width/480,y:box.y+(b[1]-3)*box.height/288};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(630);
      await tick(30);await shot('together');
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
  };
  if(both){
    await act('take all',pickBoth,shed,{score:1});
  }else{
    await mark('two-items');
    assert.equal((await state()).nearby,'钢钥匙');
    assert.deepEqual(await at('bandage'),b);assert.deepEqual(await at(key),a);
    await act('take bandage',b,shed);
    assert.ok(!await at('bandage'));assert.deepEqual(await at(key),a);
    await shot('key-only');
    await act('take steel key',a,shed,{score:1});
  }
  assert.equal((await state()).desertClock.seconds,atLens+(both?15:45));
  assert.equal((await state()).score,original.score+7);
  await mark('recovered');
  for(const id of [key,cargo,'binoculars']){
    assert.equal((await saved()).itemLoc[id],'inventory');
    assert.ok(!await at(id));
  }
  await shot('recovered');
}
