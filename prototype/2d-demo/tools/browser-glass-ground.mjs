import assert from 'node:assert/strict';
import {towerGroundView} from '../tower-frame-art.js';

const base='base_of_tower',id='binoculars';
const loose=s=>s.objects.find(o=>o.itemId===id);
export async function playGlassGround(ctx,route){
  const {state,act,shot,mark,page,tick,touch,choose,saved,click,menu,drain}=ctx;
  const start=await state();
  assert.ok(start.inventory.includes(id)&&!loose(start));
  assert.equal(start.desertClock.seconds,19695);
  const last=route.endsWith('-se'),down=route.endsWith('-s');
  if(last){
    await act('examine box',[175,168],base,{choice:'#case-lock'});
    await act('examine padlock','#case-lock',base,{choice:'#case-listen'});
    await act('listen to padlock','#case-listen',base);
    await act('examine box',[175,168],base);
  }
  if(route.endsWith('-slope')){
    await tick(650);
    const sign=(await state()).routeMarker;
    assert.equal(sign?.exit?.dir,'w');
    assert.ok(sign.left>=159&&sign.top+sign.height<110,'塔西路牌应在塔旁天空中');
    await shot('approach');
    await ctx.point(128,224);
    const stepped=await ctx.until(s=>s.turns!==start.turns||Math.hypot(s.player.x-128,s.player.y-224)<5,'西口走向斜坡');
    assert.equal(stepped.turns,start.turns);
    await tick(440);
  }
  await choose(/^望远镜/);
  assert.equal((await state()).heldItem,id);
  if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
  else await page.keyboard.press('i');
  const here=(await state()).player;
  await act('drop binoculars','#inventory-drop',base,{choice:'#next'});
  const o=loose(await state());
  assert.ok(o&&Math.hypot(o.x-here.x,o.y-here.y)<36,JSON.stringify({o,here}));
  const box=await page.locator('canvas').boundingBox();
  const exposed=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,
    [box.x+o.x*box.width/480,box.y+(o.y-4)*box.height/288]);
  assert.equal(exposed,'CANVAS');
  await shot('drop');
  await drain();await tick(540);await mark('floor');
  const piece=loose(await state());
  assert.deepEqual([piece.x,piece.y],[o.x,o.y]);
  await shot('floor');
  let aim=[o.x+3,o.y-4];
  if(down){
    await act('look down',[198,181],base,{choice:'#tower-ground-listen'});
    const pane=await page.locator('#dialogue').boundingBox();
    const free=pane.y>=box.y+box.height?[0,288]:pane.y>=box.y+box.height/2
      ?[0,288*(pane.y-box.y)/box.height-3]:[288*(pane.y+pane.height-box.y)/box.height+3,288];
    const v=towerGroundView((await state()).objects,free);
    aim=[v.x+(o.x-3)*v.zoom,v.y+(o.y-4)*v.zoom];
    await shot('low');
  }else if(!touch){
    for(let i=0;i<8&&(await state()).nearby!=='望远镜';i++)await page.keyboard.press('Tab');
    assert.equal((await state()).nearby,'望远镜');
    aim='f';
  }
  await act('take binoculars',aim,base);
  await mark('back');
  const end=await state();
  assert.ok(end.inventory.includes(id)&&!loose(end)&&!end.dead);
  assert.equal((await saved()).itemLoc[id],'inventory');
  assert.equal(end.score,start.score);
  assert.equal(end.desertClock.seconds,last?19785:down?19740:19725);
}
