import assert from 'node:assert/strict';

export async function playLeaves(ctx,route){
  const {point,page,state,touch,click,touchSession,tick,load,source,saved,mark,shot,records,until,drain,original,act}=ctx;
  const cross=route.endsWith('cross'),floor=route.endsWith('floor');
  const folded=route==='--track-leaf-fold',water=folded||route==='--track-leaf-dive';
  await load(source,{birdVisible:false});
  const key=k=>page.keyboard.press(k);
  const time=async n=>assert.equal((await state()).desertClock.seconds,17925+n*15);
  const watch=async command=>until(s=>s.lastCommand===command&&s.mode==='dialogue'&&s.dialogue.page===1&&!s.processing&&!s.narrative.busy,command);
  const choose=async id=>{
    if(touch)return click('#leaf-'+id);
    for(let i=0;i<6;i++){
      await key('ArrowRight');
      if(await page.evaluate(()=>document.activeElement.id)==='leaf-'+id)return key('f');
    }
    assert.fail(id);
  };
  if(cross){
    for(const command of ['examine door','enter door']){
      await point(363,135);
      await watch(command);await drain();await tick(600);
      const b=await state();
      records.push({command,room:b.room,turns:b.turns,score:b.score});
    }
    const n=(await saved()).counters.bookmark_printing;
    assert.ok(n>=1&&n<=24);
    await mark('shack');
    assert.equal((await saved()).counters.bookmark_printing,n);
  }
  await time(0);
  const near=id=>liftLeaf(ctx,id);
  const leaf=async(cmd,input,id,props={})=>act(cmd,input,'shack',{...props,choice:'#leaf-'+id});
  const read=async(fromFloor=false)=>{
    await leaf('read bookmark',()=>choose('look'),'poem');
    await tick(670);await shot('card');
    const count=(await state()).turns;
    if(!fromFloor){
      const poem=await leaf('read poem',async()=>{
        if(touch)await point(217,73);else await choose('poem');
        const first=await watch('read poem');
        assert.match(first.dialogue.text,/哑弹[\s\S]*洛斯阿拉莫斯/);
        await shot('stanza');
      },'diagram',{cost:0});
      assert.equal(poem.length,2);
      await shot('poem');assert.equal((await state()).turns,count);
    }
    const lines=await leaf('examine diagram',async()=>{
      if(touch)await point(297,81);else await choose('diagram');
      await watch('examine diagram');await tick(530);await shot('legend');
    },'poem',{score:3});
    await tick(620);await shot('diagram');
    const legend=lines.join(' ').match(/RD=\w+ BL=\w+ ST=\w+ WH=\w+/)?.[0];
    assert.ok(legend,JSON.stringify(lines));
    assert.equal(new Set(legend.split(' ').map(pair=>pair.split('=')[1])).size,4);
    await drain();await tick(510);
    return legend;
  };
  if(floor){
    await act('examine book',[355,142],'shack',{choice:'#leaf-edge'});
    await click('#choices button:not(#leaf-edge)');await watch('open book');await drain();await tick(900);
    const card=(await state()).objects.find(o=>o.itemId==='slip');
    await leaf('examine slip',[card.x,card.y-3],'take');
    assert.equal(await page.locator('#leaf-diagram').count(),0);
    await shot('ground');
    await leaf('take slip',()=>choose('take'),'look',{score:1});
    await read(true);
    await time(6);await mark('ground');
    return;
  }
  async function findSlip(){
    await leaf('take book',()=>near('paperback'),'open');
    await act('open book',()=>choose('open'),'shack');
    await tick(890);await shot('fallen');await time(2);
    await leaf('take slip',()=>near('slip'),'look',{score:1});
    await time(3);
    const legend=await read();await time(5);
    assert.equal((await saved()).score,original.score+4);
    return legend;
  }
  let legend;
  if(folded){
    await act('take book',()=>near('paperback'),'shack');
    const look=async()=>{
      if(!touch)return key('l');
      await ctx.menu();await click('#tab-controls');await click('#menu-look');
    };
    for(let i=0;i<4;i++)await act('look',look,'shack');
    await time(5);
  }else{
    legend=await findSlip();
    const seen=await mark('seen');
    if(!cross&&!water){
      await load(source,{birdVisible:false});
      assert.equal(await findSlip(),legend);
      await load(seen,{birdVisible:false});
    }
  }
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  await time(8);
  const s=await saved();
  assert.equal(s.score,original.score+(folded?0:4));
  assert.equal(s.itemLoc.paperback,'inventory');
  assert.equal(s.itemLoc.slip,folded?'paperback':'inventory');
  for(const flag of ['paperback_open','bookmark_poem_read','bookmark_diagram_read'])
    assert.equal(s.flags.includes(flag),!folded,flag);
  await mark('tower');
  if(water){
    await shot('tower');
    const {playVault}=await import('./browser-vault.mjs');
    const {playPool}=await import('./browser-pool.mjs');
    await playVault(ctx,'--track-vault-direct');
    await playPool(ctx,'--track-pool-gather',0,{folded,tower:s,legend});
  }
}

export async function liftLeaf({state,page,touch,touchSession,point,until,tick,shot},id,study=false){
  const key=k=>page.keyboard.press(k);
  const object=(await state()).objects.find(o=>o.itemId===id);
  assert.ok(object,id);
  const [x,y]=object.drawAt;
  if(touch){
    const rect=await page.locator('canvas').boundingBox();
    const finger={x:rect.x+x*rect.width/480,y:rect.y+(y-3)*rect.height/288,id:0};
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
    await page.waitForTimeout(650);await tick(40);
    await shot((study?'study-':'hold-')+id);
    return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  const label=study?'细看书签':id==='slip'?'拾起纸片':'拿起书';
  if(Math.hypot((await state()).player.x-object.x,(await state()).player.y-object.y)>object.radius-1){
    await point(object.x,object.y);
    await until(s=>!s.navigation.path.length,'靠近 '+id);
  }
  for(let i=0;i<10&&(await state()).nearby!==label;i++)await key('Tab');
  assert.equal((await state()).nearby,label);
  await shot((study?'study-':'hold-')+id);await key('f');
}
