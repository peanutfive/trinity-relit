import assert from 'node:assert/strict';
import {checkWaterLeaves,trySingleLeaves} from './browser-leaf-water.mjs';

// This traveller had a luminous splinter, not the cottage lamp or cage.
export async function playPool(ctx,route,offset=0,leaves=null){
  const {state,act,original,shot,mark,touch,point,until,page,saved,tick,records,drain,touchSession}=ctx;
  const mill='windmill',wet='reservoir',bottom='underwater',all=route==='--track-pool-gather';
  const time=async seconds=>assert.equal((await state()).desertClock.seconds,seconds+offset);
  async function depth(command,to,input,score=0){
    const prior=await state();
    await input();
    const s=await until(s=>s.turns>prior.turns,command);
    assert.equal(s.lastCommand,command);
    assert.equal(s.room,to);
    assert.equal(s.turns,prior.turns+1);
    assert.equal(s.desertClock.seconds,prior.desertClock.seconds+15);
    assert.equal(s.score,prior.score+score);
    const lines=await drain();await tick(550);
    records.push({from:prior.room,to,command,turns:s.turns,score:s.score,lines});
  }
  await time(18600);
  assert.equal(original.itemLoc.splinter,'inventory');
  assert.notEqual(original.itemLoc.cage,'inventory');
  await act('u',[272,118],mill);
  await shot('on-deck');
  assert.equal((await state()).roadrunner.visible,false);
  await time(18615);
  const strap=route==='--track-pool-strap';
  if(strap){
    await act('examine binoculars',[185,125],mill,{choice:'#optics-strap'});
    await shot('leather');
    await act('examine strap',[399,147],mill,{choice:'#optics-reach'});
    await shot('buckle');
    await time(18645);
  }
  // A collapse has no return exit to the platform.
  const before=await state();
  if(strap)await point(371,76);
  else await point(176,101);
  const splash=await until(s=>s.room===wet&&s.narrative.currentEvent==='ranch_fall'&&
    s.narrative.elapsed>=1.12,'从目镜伸手');
  assert.equal(splash.lastCommand,'take binoculars');
  assert.equal(splash.turns,before.turns);assert.equal(splash.score,before.score);
  assert.deepEqual([splash.player.x,splash.player.y],[333,141]);
  await shot('tip');
  records.push({from:mill,to:wet,command:splash.lastCommand,turns:splash.turns,
    score:splash.score,lines:await drain()});
  await tick(540);
  if(strap){
    await time(18645);
    await mark('after-strap');
    return;
  }
  await time(18615);
  await shot('splash');
  const submerge=async()=>{
    const {player}=await state();
    if(touch)await point(player.x,player.y);
    else await page.keyboard.press('f');
  };
  await depth('d',bottom,submerge);
  await time(18630);
  await shot('dive');
  assert.equal((await state()).roadrunner.visible,false);
  const down=await saved();
  for(const item of ['splinter','binoculars','paper_bird','bandage','spade'])
    assert.equal(down.itemLoc[item],'underwater');
  assert.equal(down.counters.reservoir_breath,3);
  const checkpoint=await mark('over-silt');
  if(leaves){
    assert.equal(down.score,leaves.tower.score);
    await trySingleLeaves(ctx,leaves,checkpoint,depth);
  }
  const batchTarget=leaves?(await state()).objects.find(o=>o.itemId===(leaves.folded?'paperback':'slip')):null;
  await depth(all?'take all':'take binoculars',bottom,async()=>{
    if(touch){
      if(!all)return point(323,154);
      const b=await page.locator('canvas').boundingBox();
      const x=batchTarget?batchTarget.x:320,y=batchTarget?batchTarget.y-3:158;
      const finger={x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:0};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(620);
      await tick(50);
      assert.match(await page.locator('#hint').innerText(),/松开.*打捞/);
      await shot('gather');
      return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    if(batchTarget){
      const side=leaves.folded?-1:1;
      await point(batchTarget.x+side*30,batchTarget.y);
      await until(s=>!s.navigation.path.length,'游到纸张侧边');
      const key=side>0?'a':'d';
      await page.keyboard.down(key);
      try{await until(s=>s.nearby===batchTarget.label,'游到'+batchTarget.label+'旁');}
      finally{await page.keyboard.up(key);}
    }else{
      await page.keyboard.down('s');
      try{await until(s=>s.nearby==='望远镜','游到镜筒旁');}
      finally{await page.keyboard.up('s');}
    }
    if(all){
      await page.keyboard.press('Tab');
      assert.match(await page.locator('#hint').innerText(),/打捞散物/);
      await shot('gather');
    }
    await page.keyboard.press('f');
  },1);
  await time(18645);
  const got=await saved();
  if(leaves)checkWaterLeaves(got,leaves,'inventory','inventory');
  assert.equal(got.itemLoc.binoculars,'inventory');
  assert.equal(got.counters.reservoir_breath,2);
  for(const item of ['splinter','paper_bird','bandage','spade'])
    assert.equal(got.itemLoc[item],all?'inventory':bottom);
  assert.match(await page.locator('#hint').innerText(),/浮上水面/);
  await shot('breath');
  await depth('u',wet,submerge);
  await act('s',[236,220],'edge_reservoir');
  await act('d',[235,223],'south_reservoir');
  await time(18690);
  const shoreSave=await mark('ashore');
  if(leaves){
    const bank=await saved();
    checkWaterLeaves(bank,leaves,'inventory','inventory');
    assert.equal(bank.score,leaves.tower.score+1,'唯一新得分来自望远镜');
    await shot('ashore');
    if(!leaves.folded){
      await ctx.choose(/^硬纸书签$/);
      await act('examine bookmark','#held-item',bank.room,{choice:'#leaf-diagram'});
      const lines=await act('examine diagram','#leaf-diagram',bank.room,{choice:'#leaf-poem'});
      assert.ok(lines.some(line=>line.includes(leaves.legend)),'上岸后实际印字应与棚屋里相同');
      await shot('ashore-diagram');await drain();
      await ctx.load(shoreSave,{birdVisible:true});
      await time(18690);
    }
  }
  assert.ok((await state()).roadrunner.visible);
}
