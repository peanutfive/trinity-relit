import assert from 'node:assert/strict';

export async function callForGem(ctx,pair){
  const {act,state,saved,mark,page,touch,touchSession,point,shot,tick,until,click,choose}=ctx;
  const base='base_of_tower',order='roadrunner, take ruby';
  const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
  const useOther=async(target,label)=>{
    if(touch){
      const box=await page.locator('canvas').boundingBox();
      const {x,y}=target.pointerShape;
      const finger={id:0,x:box.x+x*box.width/480,y:box.y+y*box.height/288};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(640);
      await tick(24);
      assert.match(await page.locator('#hint').innerText(),new RegExp(label));
      await shot(target.itemId?'join':'order');
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else{
      if(target.itemId){
        assert.equal((await state()).nearby,'红宝石');
        await page.keyboard.press('Tab');
      }else{
        await point(target.x,target.y+4);
        await until(s=>!s.navigation.path.length,'走近'+target.label);
        for(let i=0;i<12&&(await state()).nearby!==label;i++)await page.keyboard.press('Tab');
      }
      assert.equal((await state()).nearby,label);
      await shot(target.itemId?'join':'order');
      await page.keyboard.press('f');
    }
  };
  if(pair){
    await choose(/^绷带/);
    const b=bird(await state());
    await act('give bandage to roadrunner',[b.x,b.y-9],base);
    await act('examine ruby',[190,159],base,{choice:'#case-point'});
    await shot('gem-detail');
    await act('point at ruby','#case-point',base,{choice:'#case-fetch',frame:['companion_exchange',.4,'point']});
    const before=await saved();
    assert.equal(before.itemLoc.bandage,'roadrunner_beak');
    assert.equal(before.itemLoc.ruby,'tower_ruby_box');
  }
  await act(order,async()=>{
    if(pair)await click('#case-fetch');
    else await useOther(bird(await state()),'叫它去叼红宝石');
    const pose=s=>s.narrative.groundActors.find(o=>o.kind==='companion_bird')?.visualOptions;
    const onBox=s=>pose(s)?.pose==='offer'&&pose(s).y<=165;
    const at=await until(s=>onBox(s)&&!pose(s).beakItem,'盖上俯身');
    assert.ok(at.narrative.hiddenKinds.includes('ruby'));
    const heroX=at.player.x+(at.narrative.actorVisuals.exchangeHero?.offsetX??0);
    assert.ok(Math.abs(heroX-pose(at).x)>23&&Math.abs(heroX-190)>19,'披肩不能挡住走鹃或盖上的宝石');
    await shot('perch');
    await until(s=>onBox(s)&&pose(s).beakItem==='ruby','盖上拾起');
    await shot('in-bill');
    await until(s=>pose(s)?.pose==='basin_leap'&&pose(s).beakItem==='ruby','叼住跃下');
    await shot('descent');
  },base,{cost:0});
  await mark('tower-delivery');
  const now=await state();
  const gem=now.objects.find(o=>o.itemId==='ruby'),cloth=now.objects.find(o=>o.itemId==='bandage');
  assert.ok(gem&&gem.kind==='ruby');
  assert.equal((await saved()).itemLoc.ruby,base);
  assert.ok(!bird(now).visualOptions.beakItem);
  if(pair){
    assert.ok(cloth&&Math.hypot(gem.x-cloth.x,gem.y-cloth.y)>=16);
    await act('take all',()=>useOther(gem,'一起拾起'),base,{score:1});
    assert.equal((await saved()).itemLoc.bandage,'inventory');
  }else await act('take ruby',touch?[gem.x,gem.y-2]:'f',base,{score:1});
}
