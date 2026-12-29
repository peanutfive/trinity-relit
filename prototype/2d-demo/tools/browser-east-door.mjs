import assert from 'node:assert/strict';

export async function playEastDoor(ctx,route){
  const {point,page,state,touch,tick,load,source,saved,mark,shot,records,until,drain,act,touchSession}=ctx;
  const openFirst=route.endsWith('open');
  await load(source,{birdVisible:false});
  const initial=await saved(),room='shack';
  const key=k=>page.keyboard.press(k);
  const tap=[436,140];
  const time=async n=>assert.equal((await state()).desertClock.seconds,17925+15*n);
  const inspect=async()=>{
    if(!touch){
      for(let step=0;step<5;step++){
        if((await state()).nearby==='细看白门')return key('f');
        await key('Tab');
      }
      assert.fail('白门不可选');
    }
    const rect=await page.locator('canvas').boundingBox();
    const p={x:rect.x+tap[0]*rect.width/480,y:rect.y+tap[1]*rect.height/288,id:0};
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
    await page.waitForTimeout(605);await tick(40);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  async function view(open){
    const lines=await act('examine door',inspect,room,{choice:'#east-sill'});
    assert.match(lines.join(''),open?/敞开/:/关着/);
    await shot(open?'open':'shut');
    const sight=touch?async()=>point(224,open?135:174):'#east-sill';
    const scene=await act(open?'look through door':'look under door',sight,room);
    assert.match(scene.join(''),open?/看不清/:/白门底下/);
    assert.equal((await state()).shackDoor.open,open);
  }
  await time(0);
  if(openFirst)await view(true);
  const before=await state();
  if(touch)await point(...tap);
  else {
    if(before.nearby==='细看白门')await key('Tab');
    assert.equal((await state()).nearby,'白门');
    await key('f');
  }
  const slam=await until(s=>s.lastCommand==='e'&&!s.shackDoor.open,'接近东门');
  assert.equal(slam.turns,before.turns);assert.equal(slam.score,before.score);
  assert.equal(slam.room,room);
  await tick(302);
  const middle=(await state()).shackDoor;
  assert.ok(middle.closing!==null&&middle.closing>0&&middle.closing<1);
  await shot('turning');await tick(1200);
  assert.equal((await state()).shackDoor.closing,null);
  const lines=await drain();
  assert.match(lines.join(''),/关上/);
  records.push({command:'e',room,turns:slam.turns,score:slam.score,lines});
  await mark('slammed');
  assert.deepEqual((await state()).shackDoor,{open:false,closing:null});
  await time(openFirst?2:0);
  if(!openFirst)await view(false);
  await time(2);
  const closed=await act('open door',tap,room);
  assert.match(closed.join(''),/纹丝不动/);
  assert.equal((await state()).shackDoor.closing,null);
  await act('examine door',inspect,room,{choice:'#east-listen'});
  const heard=await act('listen to door',touch?[248,131]:'#east-listen',room);
  assert.match(heard.join(''),/声响/);
  const quote=await act('examine sphere',[218,177],room,{cost:0});
  assert.match(quote.join(''),/梅尔维尔/);
  await time(5);
  assert.deepEqual((await saved()).itemLoc,initial.itemLoc);
  await act('w',[45,138],'tower_platform');
  await act('d',[164,194],'tower_landing');
  await act('d',[151,241],'base_of_tower');
  await time(8);await mark('tower');
}
