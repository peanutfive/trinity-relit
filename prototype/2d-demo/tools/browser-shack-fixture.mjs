import assert from 'node:assert/strict';

export async function playFixture(ctx,route){
  const {point,page,state,touch,tick,load,source,saved,mark,shot,records,until,drain,act}=ctx;
  const lamp=route.endsWith('lamp'),cross=route.endsWith('cross');
  await load(source,{birdVisible:false});
  if(cross){
    for(const command of ['examine door','enter door']){
      await point(363,135);
      await until(s=>s.lastCommand===command&&s.mode==='dialogue'&&!s.processing&&!s.narrative.busy,command);
      await drain();await tick(600);
      const b=await state();
      records.push({command,room:b.room,turns:b.turns,score:b.score});
    }
  }
  const initial=await saved();
  const time=async n=>assert.equal((await state()).desertClock.seconds,17925+15*n);
  await time(0);await shot('shack');
  const room='shack';
  if(lamp)await act('pull chain',[251,87],room);
  const pages=await act('examine sphere',[218,174],room,{cost:0,choice:'#fixture-bolts'});
  assert.match(pages.join(''),/梅尔维尔/);
  await shot('sphere');
  const detail=async(id,x,y)=>{
    if(touch)return point(x,y);
    for(let i=0;i<4;i++){
      await page.keyboard.press('ArrowRight');
      if(await page.evaluate(()=>document.activeElement.id)==='fixture-'+id)return page.keyboard.press('f');
    }
    assert.fail(id);
  };
  if(cross)await act('examine bolts',()=>detail('bolts',309,135),room);
  else {
    await drain();await tick(500);await mark('seen');
    if(!lamp){
      const second=await act('examine sphere',[218,174],room);
      assert.doesNotMatch(second.join(''),/梅尔维尔/);
    }
  }
  await time(1);
  await act('examine cables',[260,201],room);
  await act('examine box',[297,185],room,{choice:'#fixture-panel'});
  await shot('box');
  await act('examine panel',()=>detail('panel',174,135),room,{choice:'#fixture-pry'});
  await shot('panel');
  const input=lamp?'turn screws':'open panel';
  await act(input,()=>detail(lamp?'screws':'pry',lamp?120:161,lamp?101:135),room);
  await time(5);
  const after=await saved();
  assert.deepEqual(after.itemLoc,initial.itemLoc);
  assert.equal(after.score,initial.score);
  await mark('closed');
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  await time(8);await mark('tower');
}
