import assert from 'node:assert/strict';

export async function bringGem(ctx,route){
  const {act,page,state,saved,touch,point,shot,touchSession,tick,until,choose}=ctx;
  const base='base_of_tower';
  const grip=async()=>{
    if(touch){
      const box=await page.locator('canvas').boundingBox();
      const finger={id:0,x:box.x+190*box.width/480,y:box.y+159*box.height/288};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(625);
      await tick(40);await shot('hold');
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      await point(214,180);
      await until(s=>!s.navigation.path.length,'靠近箱盖');
      for(let i=0;i<10&&(await state()).nearby!=='红宝石';i++)await page.keyboard.press('Tab');
      await shot('near');
      await page.keyboard.press('Tab');
      await until(s=>s.nearby==='拿起红宝石','伸手');
      assert.match(await page.locator('#hint').innerText(),/拿起红宝石/);
      await page.keyboard.press('f');
    }
  };
  if(route==='--track-vault-call'||route==='--track-vault-pair'){
    const {callForGem}=await import('./browser-box-fetch.mjs');
    await callForGem(ctx,route==='--track-vault-pair');
  }else if(route==='--track-vault-close'){
    await act('examine ruby',[190,159],base,{choice:'#case-take'});
    await shot('close');
    await act('take ruby','#case-take',base,{score:1});
  }else await act('take ruby',grip,base,{score:1});
  assert.equal((await saved()).itemLoc.ruby,'inventory');
  await choose(/^红宝石/);
  const [x,y]=(await state()).objects.find(o=>o.kind==='companion_bird').drawAt;
  await act('give ruby to roadrunner',[x,y-9],base);
  assert.equal((await saved()).itemLoc.ruby,'roadrunner_beak');
  await shot('ruby-in-bill');
}
