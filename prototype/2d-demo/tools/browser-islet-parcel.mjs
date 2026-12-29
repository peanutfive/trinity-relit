// Both inputs come from the normal ferry round trip in browser-islet.mjs.
import assert from 'node:assert/strict';

export async function playParcel(ctx,route){
  const {load,source,act,mark,choose,saved,point,until,drain,state,tick,click,shot,records,page,touch,touchSession}=ctx;
  const pocket=route.endsWith('pocket');
  const open=pocket||route.endsWith('open')||route.endsWith('all');
  const group=route.endsWith('all')||route.endsWith('return');
  const names={bandage:/^绷带/,spade:/^铲子/,splinter:/^木片/};
  const key=k=>page.keyboard.press(k);
  const door=()=>point(363,135);
  await load(source,{birdVisible:!open});
  const start=await state();
  assert.equal(start.isletDoor.open,open);
  assert.equal(start.desertClock,null);
  const record=s=>records.push({room:s.room,command:s.lastCommand,turns:s.turns,score:s.score});
  async function toss(id,undo){
    assert.equal((await saved()).itemLoc[id],'inventory');
    await choose(names[id]);
    const before=await state();
    assert.equal(before.heldItem,id);
    const raised=async()=>{
      const s=await until(s=>s.shackPaper?.aimed,'举起 '+id);
      assert.equal(s.shackPaper.id,id);
      assert.equal(s.turns,before.turns);assert.equal(s.score,before.score);
      assert.equal((await saved()).itemLoc[id],'inventory');
      assert.equal(await page.locator('#east-throw').isVisible(),true);
    };
    await door();await raised();
    if(undo){
      await shot('offer');
      if(touch)await click('#next');else await key('f');
      const b=await until(s=>!s.shackPaper&&s.mode==='exploring','收回手');
      assert.equal(b.turns,before.turns);assert.equal(b.heldItem,id);
      assert.match(await page.locator('#hint').innerText(),touch?/^轻触 · 举起绷带/:/^F · 举起绷带/);
      if(touch)await door();else await key('f');
      await raised();
    }
    if(touch)await click('#east-throw');else{await key('ArrowLeft');await key('f');}
    const b=await until(s=>s.turns!==before.turns,'投出 '+id);
    assert.equal(b.lastCommand,'throw '+id+' through door');
    assert.equal(b.turns,before.turns+1);assert.equal(b.score,before.score);
    assert.equal(b.heldItem,null);assert.equal(b.desertClock,null);
    assert.equal(b.shackPaper.id,id);
    if(!group||id!=='splinter'){
      await tick(390);
      if(id==='spade'&&!group)await shot('spade');
      await tick(1060);
    }
    await drain();
    assert.equal((await state()).shackPaper,undefined);
    assert.equal((await saved()).itemLoc[id],open?'shack':'islet');
    assert.equal((await state()).objects.some(o=>o.itemId===id),!open);
    record(b);
  }
  async function cloth(action,where){
    await choose(names.bandage);
    if(touch){await ctx.menu();await click('#tab-controls');await click('#menu-bag');}
    else await key('i');
    const before=await state();
    await click(where==='worn'?'#inventory-wear-bandage':'#inventory-bandage-pocket');
    const b=await until(s=>s.turns!==before.turns,action);
    assert.equal(b.lastCommand,action);
    assert.equal(b.turns,before.turns+1);assert.equal(b.score,before.score);
    await drain();await tick(540);
    assert.equal((await saved()).itemLoc.bandage,where);record(b);
  }
  if(pocket)await cloth('put bandage in pocket','pocket');
  else for(const id of Object.keys(names))await toss(id,id==='bandage');
  await mark('thrown');
  if(open){
    for(let i=0;i<2&&(await state()).room==='islet';i++){
      const before=await state();
      await door();
      const step=await until(s=>s.mode==='dialogue'||s.room==='shack'||s.turns!==before.turns,'穿门');
      assert.ok(['examine door','enter door'].includes(step.lastCommand));
      record(step);await drain();await tick(680);
    }
    const b=await state();
    assert.equal(b.room,'shack');assert.equal(b.desertClock.seconds,17925);
    await mark('arrival');
  }
  if(pocket){
    assert.equal((await saved()).itemLoc.bandage,'pocket');
    await cloth('take bandage from pocket','inventory');
    assert.equal((await state()).desertClock.seconds,17940);
    await mark('unpacked');
    await cloth('put bandage in pocket','pocket');
    await mark('repacked');
    await cloth('wear bandage','worn');
    await cloth('put bandage in pocket','pocket');
    await cloth('take bandage from pocket','inventory');
    assert.equal((await state()).desertClock.seconds,18000);
    await mark('recovered');
    return;
  }
  const ground=await state(),room=ground.room;
  if(!group)await shot('landed');
  const cargo=Object.keys(names).map(id=>ground.objects.find(o=>o.itemId===id));
  for(const o of cargo){
    assert.ok(o?.parcel&&o.alternate);
    assert.deepEqual(o.drawAt,[o.x,o.y]);
    for(const other of cargo)if(other!==o)assert.ok(Math.hypot(o.x-other.x,o.y-other.y)>16);
  }
  async function lift(o){
    if(!group)return point(o.x,o.y-4);
    if(touch){
      const b=await page.locator('canvas').boundingBox();
      const finger={x:b.x+o.x*b.width/480,y:b.y+(o.y-4)*b.height/288,id:0};
      await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
      await page.waitForTimeout(660);await tick(48);
      return touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    for(let i=0;i<14&&(await state()).nearby!=='一起拾起';i++)await key('Tab');
    assert.equal((await state()).nearby,'一起拾起');await key('f');
  }
  for(const o of group?cargo.slice(0,1):cargo){
    const before=await state();
    await lift(o);
    const b=await until(s=>s.turns!==before.turns,'从地上拾起 '+o.itemId);
    assert.equal(b.lastCommand,group?'take all':'take '+o.itemId);
    assert.equal(b.turns,before.turns+1);assert.equal(b.score,before.score);
    assert.equal(b.room,room);
    await drain();await tick(670);record(b);
    assert.equal((await saved()).itemLoc[o.itemId],'inventory');
  }
  const end=await saved();
  for(const id of Object.keys(names))assert.equal(end.itemLoc[id],'inventory');
  await mark('recovered');
  if(!open)return;
  assert.equal(end.itemLoc.paperback,group?'inventory':'shack');
  assert.equal((await state()).desertClock.seconds,17925+(group?1:3)*15);
  for(let i=0;i<(group?4:2);i++)await act('wait','r','shack');
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  assert.equal((await state()).desertClock.seconds,18045);
  await mark('tower');
}

export async function playOutbound(ctx,route){
  const {load,source,act,mark,choose,saved,point,until,drain,state,tick,click,shot,records,page,touch,touchSession}=ctx;
  const open=route.endsWith('open'),single=route.endsWith('one');
  const names={bandage:/^绷带/,spade:/^铲子/,splinter:/^木片/};
  const goods=single?['bandage']:Object.keys(names);
  const key=k=>page.keyboard.press(k);
  const door=[432,135];
  await load(source,{birdVisible:false});
  const start=await state();
  assert.equal(start.desertClock.seconds,17940);
  if(!open)await act('e',door,'shack',{cost:0});
  for(const id of goods){
    const before=await state(),cmd='throw '+id+' through door';
    await choose(names[id]);
    await point(...door);
    const aim=await until(s=>s.shackPaper?.aimed,'棚内举起 '+id);
    assert.equal(aim.shackPaper.id,id);
    assert.equal(aim.turns,before.turns);
    assert.equal(aim.shackDoor.open,open);
    const labels=await page.locator('#east-throw,#next').allTextContents();
    assert.equal(labels[1],touch?'收回手':'收回手 F');
    if(id==='bandage'){
      if(touch)await click('#next');else await key('f');
      const withdrawn=await until(s=>s.mode==='exploring'&&!s.shackPaper,'棚内收回');
      assert.equal(withdrawn.heldItem,id);assert.equal(withdrawn.turns,before.turns);
      assert.match(await page.locator('#hint').innerText(),touch?/^轻触 · 举起绷带.*长按 · 细看白门/:/^F · 举起绷带/);
      if(touch)await point(...door);else await key('f');
      await until(s=>s.shackPaper?.aimed,'再次举起');
    }
    if(touch)await click('#east-throw');
    else {await key('ArrowLeft');await key('f');}
    const b=await until(s=>s.turns!==before.turns,cmd);
    assert.equal(b.shackPaper.id,id);
    assert.equal(b.lastCommand,cmd);assert.equal(b.score,start.score);
    assert.equal(b.desertClock.seconds,before.desertClock.seconds+15);
    if(id==='spade'){await tick(408);await shot('flight');await tick(790);}
    await drain();
    assert.equal((await state()).shackPaper,undefined);
    assert.equal((await saved()).itemLoc[id],open?'beyond_shack_door':'shack');
    records.push({command:cmd,room:b.room,turns:b.turns,score:b.score});
  }
  await mark('floor');
  const floor=await state();
  const spots=floor.objects.filter(o=>goods.includes(o.itemId));
  assert.equal(spots.length,open?0:goods.length);
  if(!open){
    await shot('sill');
    const nearest=spots.find(o=>o.label===floor.nearby);
    assert.ok(nearest?.parcel);
    const [x,y]=nearest.drawAt;
    if(single){
      await act('take bandage',touch?[x,y-4]:'f','shack');
      for(let i=0;i<2;i++)await act('wait','r','shack');
    }else{
      await act('take all',async()=>{
        if(!touch){
          await key('Tab');
          assert.equal((await state()).nearby,'一起拾起');
          return key('f');
        }
        const b=await page.locator('canvas').boundingBox();
        const finger={x:b.x+x*b.width/480,y:b.y+(y-4)*b.height/288,id:0};
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
        await page.waitForTimeout(650);await tick(65);
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      },'shack');
    }
  }else await act('wait','r','shack');
  assert.equal((await state()).desertClock.seconds,18000);
  await act('w',[45,138],'tower_platform');
  if(open){
    await act('e',[399,109],'shack');
    assert.ok(!(await state()).objects.some(o=>goods.includes(o.itemId)));
    await mark('returned');
    return;
  }
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  for(const id of goods)assert.equal((await saved()).itemLoc[id],'inventory');
  assert.equal((await state()).desertClock.seconds,18045);
  await mark('tower');
}
