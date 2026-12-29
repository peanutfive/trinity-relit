import assert from 'node:assert/strict';
import {liftLeaf} from './browser-leaves.mjs';

export async function playPaperDoor(ctx,route){
  const {page,touch,load,source,act,choose,point,until,state,saved,shot,mark,drain,tick,click,records}=ctx;
  const book=route.endsWith('book')||route.endsWith('open');
  const shut=route.endsWith('book')||route.endsWith('shut');
  const id=book?'paperback':'slip';
  const input=book?'throw book through door':'throw bookmark through door';
  const time=async beat=>assert.equal((await state()).desertClock.seconds,17925+15*beat);
  const key=k=>page.keyboard.press(k);
  const target=[432,135],room='shack';
  await load(source,{birdVisible:false});
  await time(0);
  const init=await saved();
  await act('take book',()=>liftLeaf(ctx,'paperback'),room,book?{}:{choice:'#leaf-open'});
  if(!book){
    await act('open book','#leaf-open',room);
    await tick(800);
    await act('take slip',()=>liftLeaf(ctx,'slip'),room,{score:1});
  }
  const taken=book?1:3;
  if(shut){
    await act('e',target,room,{cost:0});await tick(900);
    assert.equal((await state()).shackDoor.open,false);
  }
  await time(taken);
  await choose(book?/^平装书/:/^硬纸书签/);
  const before=await state();
  assert.equal(before.heldItem,id);
  async function aim(again){
    if(!touch&&again)await key('f');
    else await point(...target);
    const raised=await until(s=>s.shackPaper?.aimed,'举到手边');
    assert.ok(await page.locator('#east-throw').isVisible());
    assert.equal(raised.shackDoor.open,!shut);
    assert.equal(raised.turns,before.turns);
    assert.equal(raised.heldItem,id);
    assert.equal((await saved()).itemLoc[id],'inventory');
  }
  await aim(false);await shot('aim');
  if(touch)await click('#next');else await key('f');
  await until(s=>s.mode==='exploring'&&!s.shackPaper,'收回手');
  await aim(true);
  if(touch)await click('#east-throw');
  else {await key('ArrowLeft');await key('f');}
  const release=await until(s=>s.lastCommand===input&&s.turns>before.turns,'放手');
  assert.equal(release.shackDoor.open,!shut);
  assert.equal(release.score,before.score);
  assert.equal(release.heldItem,null);
  assert.equal(release.shackPaper.id,id);
  await tick(350);await shot('air');
  await tick(1040);
  const lines=await drain();
  assert.match(lines.join(''),shut?/落在你脚边/:/消失/);
  records.push({room,command:input,turns:release.turns,score:release.score,lines});
  const after=await saved();
  assert.equal(after.itemLoc[id],shut?'shack':'beyond_shack_door');
  if(book)assert.equal(after.itemLoc.slip,'paperback');
  else assert.equal(after.itemLoc.paperback,'inventory');
  await time(taken+1);
  const thrown=await mark('thrown');
  if(shut&&!book){
    await act('examine slip',()=>liftLeaf(ctx,'slip',true),room,{choice:'#leaf-poem'});
    await act('read poem','#leaf-poem',room,{cost:0,choice:'#leaf-diagram'});
    await act('examine diagram','#leaf-diagram',room,{score:3,choice:'#leaf-take'});
    await shot('diagram');
    await act('take slip','#leaf-take',room);
    assert.equal((await saved()).itemLoc.slip,'inventory');
    await time(7);
    await load(thrown,{birdVisible:false});
    await time(4);
    records.push({save:'thrown',room,turns:(await state()).turns,score:(await state()).score});
  }
  const fresh=await state(),ground=fresh.objects.find(o=>o.itemId===id);
  assert.equal(fresh.shackPaper,undefined);
  assert.equal(fresh.shackDoor.open,!shut);
  assert.equal(!!ground,shut);
  if(shut){
    await shot('feet');
    const [x,y]=ground.drawAt;
    if(!touch)assert.equal(fresh.nearby,ground.label);
    await act(book?'take book':'take slip',touch?[x,y-3]:'f',room);
    assert.equal((await saved()).itemLoc[id],'inventory');
  }else{
    await act('e',target,room,{cost:0});
    assert.ok(!(await state()).objects.some(o=>o.itemId===id));
  }
  if(book){
    await act('examine sphere',[218,174],room,{cost:0});
    await act('examine cables',[260,199],room);
    if(!shut)await act('examine sphere',[218,174],room);
  }
  if(!shut||book)await act('open door',target,room);
  await time(5);
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  const base=await saved();
  assert.equal(base.score,init.score+(book?0:1));
  assert.equal(base.itemLoc[id],shut?'inventory':'beyond_shack_door');
  await time(8);await mark('tower');
}
