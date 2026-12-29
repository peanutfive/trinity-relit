import assert from 'node:assert/strict';
import {towerGroundView} from '../tower-frame-art.js';
import {caseCamera} from '../tower-case-view.js';

const base='base_of_tower',tool='screwdriver';
export async function playTowerTool(ctx,route){
  const {state,act,shot,mark,page,tick,touch,choose,saved,click,menu,point,until,drain}=ctx;
  const start=await state();
  const bag=async()=>{
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  };
  const equip=async()=>{
    await choose(/^螺丝刀/);
    assert.equal((await state()).heldItem,tool);
  };
  const aim=async(focus,x,y)=>{
    const v=caseCamera((await state()).player.x,focus);
    return [v.left+v.scale*(131+(x-v.cx)*v.zoom),v.top+v.scale*(66+(y-v.cy)*v.zoom)];
  };
  const loose=s=>s.objects.find(o=>o.id==='desert:item:screwdriver');
  assert.equal(start.desertClock.seconds,19650);
  assert.ok(start.inventory.includes(tool)&&start.roadrunner.rubyOnBox);
  await equip();
  const last=route==='--track-tool-last';
  if(last){
    await bag();await act('drop screwdriver','#inventory-drop',base);
    await act('look down',[198,181],base,{choice:'#tower-ground-listen'});
    await tick(260);await shot('after-sky');
    const s=await state(),target=loose(s);
    const box=await page.locator('canvas').boundingBox(),pane=await page.locator('#dialogue').boundingBox();
    const free=pane.y>=box.y+box.height?[0,288]:pane.y>=box.y+box.height/2
      ?[0,288*(pane.y-box.y)/box.height-3]:[288*(pane.y+pane.height-box.y)/box.height+3,288];
    const v=towerGroundView(s.objects,free);
    await act('take screwdriver',[v.x+target.x*v.zoom,v.y+(target.y-2)*v.zoom],base);
    await act('examine box',[175,168],base,{choice:'#case-lock'});
    await act('examine padlock',await aim('box',182.7,166),base,{choice:'#case-listen'});
    await act('listen to padlock','#case-listen',base);
    await equip();
  }
  if(route==='--track-tool-ground'){
    await bag();await act('drop screwdriver','#inventory-drop',base,{choice:'#next'});
    const s=await state(),o=loose(s);
    assert.ok(o);
    assert.ok(Math.hypot(o.x-start.player.x,o.y-start.player.y)<=35);
    await tick(320);await shot('drop-visible');
    const area=await page.locator('canvas').boundingBox();
    const exposed=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.tagName,
      [area.x+o.x*area.width/480,area.y+(o.y-2)*area.height/288]);
    assert.equal(exposed,'CANVAS');
    await drain();await tick(540);await mark('foot');
    const restored=loose(await state());
    assert.deepEqual([restored.x,restored.y],[o.x,o.y]);
    await shot('floor');
    if(!touch){
      for(let i=0;i<8&&(await state()).nearby!=='螺丝刀';i++)await page.keyboard.press('Tab');
      assert.equal((await state()).nearby,'螺丝刀');
    }
    await act('take screwdriver',touch?[o.x-5,o.y]:'f',base);
    assert.ok(!loose(await state()));
    await mark('recovered');
  }else if(route==='--track-tool-pocket'){
    const pocket='#inventory-screwdriver-pocket';
    await bag();await act('put screwdriver in pocket',pocket,base);
    await mark('pocket');
    assert.equal((await saved()).itemLoc.screwdriver,'pocket');
    await equip();await bag();await act('take screwdriver from pocket',pocket,base);
    await mark('out');
  }else{
    await act('examine box',[175,168],base,{choice:'#case-lock'});
    await shot('box');
    await act('examine padlock',await aim('box',182.7,166),base,{choice:'#case-try-item'});
    const lock=await state();
    assert.equal(lock.desertClock.seconds,last?19770:19680);
    assert.ok(!lock.desertFlare);
    await shot('lock');
    await point(...await aim('lock',182.7,166.1));
    const attempted=await until(s=>s.mode==='dialogue'&&s.lastCommand==='put screwdriver in padlock','试锁');
    assert.equal(attempted.turns,lock.turns+1);
    assert.equal(attempted.score,start.score);
    await tick(480);await shot('contact');await tick(650);await shot('rest');
    const lines=await drain();await tick(540);
    assert.match(lines.join(''),/螺丝刀.*锁孔/);
    ctx.records.push({command:attempted.lastCommand,turns:attempted.turns,score:attempted.score,lines});
    await mark('refusal');
    if(last){
      const savedTurn=(await state()).turns;
      assert.equal((await state()).desertClock.seconds,19785);
      await point(175,168);
      await until(s=>s.lastCommand==='examine box'&&s.mode==='dialogue','最后一拍');
      await drain();
      const ending=await until(s=>s.ending?.phase==='bank','河岸');
      // The deadline interrupts the command before another turn can be saved.
      assert.equal(ending.turns,savedTurn);
      for(const phase of ['bank','boat','aboard']){
        assert.equal((await state()).ending.phase,phase);
        if(touch)await click('#ending-next');else await page.keyboard.press('f');
      }
      await shot('final-page');await click('#ending-restore');
      await until(s=>!s.ending&&s.room===base&&!s.dead,'返回上一刻');await drain();
      assert.equal((await state()).turns,savedTurn);
      assert.equal((await state()).desertClock.seconds,19785);
      await mark('last-restored');
    }
  }
  const end=await state();
  assert.ok(end.inventory.includes(tool)&&end.roadrunner.rubyOnBox);
  assert.equal(end.score,start.score);
  assert.equal((await saved()).itemLoc.screwdriver,'inventory');
}
