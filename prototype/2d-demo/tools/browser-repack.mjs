import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

export async function playRepack(ctx){
  const {state,act,load,saved,point,source,page,menu,touch,click,mark,tick,shot}=ctx;
  const room='tower_roadside_shed',fork='tower_far_south_highway',key='key_padlock';
  const press=k=>page.keyboard.press(k);
  const time=async n=>assert.equal((await state()).desertClock.seconds,19335+15*n);
  async function select(id){
    if(touch)return click('#'+id);
    for(let n=0;n<22;n++){
      if(await page.evaluate(()=>document.activeElement.id)===id)return press('f');
      await press('ArrowRight');
    }
    assert.fail('键盘无法到达 '+id);
  }
  async function pickup(){
    const target=(await state()).objects.find(o=>o.itemId===key);
    if(touch)return point(target.drawAt[0],target.drawAt[1]-3);
    assert.equal((await state()).nearby,target.label,'加载、整理后原地 F 应能拿取脚边的钢钥匙');
    await press('f');
  }
  const {label}=journeyActions(ctx);
  const before=await saved();
  assert.equal(Object.values(before.itemLoc).filter(loc=>loc==='inventory').length,8);
  const book=before.counters.bookmark_printing;
  for(const [option,command,id,place] of [
    ['strap','wear binoculars','binoculars','worn'],
    ['slip','put slip in pocket','slip','pocket'],
    ['insert','put slip in book','slip','paperback'],
    ['book','put book in pocket','paperback','pocket'],
  ]){
    const proactive=option==='book',delay=proactive?0:1;
    if(option!=='strap')await load(source);
    await time(0);
    if(proactive){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await press('i');
      assert.match(await page.locator('#page').innerText(),/已满/);
      await select('inventory-pack');
    }else{
      const lines=await act('take steel key',pickup,room,{choice:'#travel-pack'});
      assert.match(lines.join(' '),/手里已经拿了太多东西/);
      assert.deepEqual((await saved()).itemLoc,before.itemLoc);
      await select('travel-pack');
    }
    await tick(250);
    assert.match(await page.locator('#page').innerText(),/8 件.*已满/);
    if(option==='strap')await shot('organize');
    await time(delay);
    await act(command,()=>select('pack-'+option),room);
    const packed=await saved();
    assert.equal(packed.itemLoc[id],place);assert.equal(packed.itemLoc[key],room);
    assert.equal(packed.score,before.score);
    assert.equal(Object.values(packed.itemLoc).filter(loc=>loc==='inventory').length,7);
    await act('take steel key',pickup,room,{score:1});
    await time(delay+2);
    const got=await saved();
    assert.equal(got.itemLoc[key],'inventory');
    assert.equal(got.counters.bookmark_printing,book);
    assert.equal(got.itemLoc[id],place);
    assert.equal(got.score,before.score+1);
    if(option==='strap'||option==='book'){
      await mark('collected-'+option);
      assert.deepEqual((await saved()).itemLoc,got.itemLoc);
    }
  }
  await act('run n',()=>label('n',[215,151]),fork,{cost:10});
  await time(12);
  await mark('packed-fork');
  const trip=await saved();
  assert.equal(trip.itemLoc[key],'inventory');assert.equal(trip.itemLoc.paperback,'pocket');
  assert.equal(trip.score,before.score+1);
}
