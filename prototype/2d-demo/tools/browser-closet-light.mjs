import assert from 'node:assert/strict';

const room='closet',wood='splinter',hand='inventory',closetDoor='closet:door';
const litWood=s=>s.objects.find(o=>o.itemId===wood);
export async function playClosetLight({start,save,load,state,action,shot,page,click,device,point,until,
  walkWithKeys,walk,approaches,menu}){
  const touch=device==='touch';
  async function check(open,held){
    const s=await state();
    assert.equal(s.room,room);assert.equal(s.closet.lit,true);
    assert.equal(s.closet.doorOpen,open);
    assert.equal(s.closet.snake,open?'atDoor':'absent');
    assert.equal(s.objects.some(o=>o.id===closetDoor+':opening'),open);
    assert.equal(s.inventory.includes(wood),held);
    assert.equal(s.objects.filter(o=>o.itemId===wood).length,held?0:1);
    assert.equal(await page.locator('#arbor-dark-routes').isVisible(),false);
  }
  async function checkpoint(name,open=false,held=true){
    await check(open,held);
    const spot=litWood(await state());
    const file=await save(name,{splinter:held?hand:room});
    await check(open,held);
    if(spot){
      const after=litWood(await state());
      assert.deepEqual([after.x,after.y],[spot.x,spot.y]);
    }
    return file;
  }
  async function toggle(open){
    await action((open?'open':'close')+' closet door',async()=>{
      if(touch)return point(...(open?[225,128]:[259,125]));
      await walkWithKeys(room,[open?[237,168]:[258,165]]);
      assert.match(await page.locator('#hint').innerText(),open?/推开门/:/合上门/);
      await page.keyboard.press('f');
    },{caption:open?/响尾蛇/:/关|合/});
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function floor(held){
    const options={caption:held?/地板/:/木片/,next:held?undefined:'#closet-wood'};
    if(touch)await action('examine floor',()=>point(205,189),options);
    else{
      await action('look',()=>page.keyboard.press('l'),{next:'#closet-floor',caption:held?/壁橱/:/木片/});
      await action('examine floor',()=>click('#closet-floor'),options);
    }
    if(!held){
      await shot('lit-closet-floor-actions');
      await action('examine splinter',()=>click('#closet-wood'),{caption:/木片|光/});
    }
  }

  const origin=await start('t214-verified','intact-landing-back-on-south-bank','south_reservoir','windmill');
  assert.equal(origin.itemLoc.splinter,hand);assert.equal(origin.itemLoc.ruby,hand);
  approaches.south_reservoir={...approaches.south_reservoir,nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]]};
  await walk('nw','front_yard','se',{moves:1});
  await action('w',()=>point(142,113),{to:'front_deck'});
  await save('deck-with-splinter');
  await action('open right door',()=>point(101,76));
  await save('deck-open-right-with-splinter');
  await action('nw',()=>point(101,76),{to:'assembly_room',caption:/响尾蛇/});
  await save('right-door-warning-with-splinter');
  await action('n',()=>point(237,58),{to:room,caption:/响尾蛇/});
  await checkpoint('closet-open-with-splinter',true);
  await toggle(false);
  assert.equal((await state()).turns,248);
  const held=await checkpoint('closet-closed-with-splinter');
  await shot('lit-closet-with-splinter');
  if(touch)await action('examine closet door',()=>point(239,104),{next:'#closet-under',caption:/关/});
  else{
    await action('look',()=>page.keyboard.press('l'),{next:'#closet-south',caption:/壁橱/});
    await action('look south',()=>click('#closet-south'),{next:'#closet-under',caption:/门/});
  }
  await shot('lit-closet-door-actions');
  await action('look under door',()=>click('#closet-under'),{caption:/异样|特别|异常/});
  await floor(true);
  await load(held,{birdVisible:false});
  await bag();
  const item=page.getByRole('button',{name:'木片',exact:true});
  if(touch)await item.tap();else await item.click();
  await bag();await action('drop splinter',()=>click('#inventory-drop'),{lost:[wood]});
  await check(false,false);await shot('lit-closet-floor-light');
  await floor(false);
  await checkpoint('closet-splinter-on-floor',false,false);
  await shot('lit-closet-floor-light-restored');
  const piece=litWood(await state());
  await action('take splinter',async()=>{
    if(touch)return point(piece.pointerShape?.x??piece.x,piece.pointerShape?.y??piece.y);
    await walkWithKeys(room,[[piece.x,piece.y]]);
    assert.equal((await state()).nearby,piece.label);await page.keyboard.press('f');
  },{gained:[wood]});
  await checkpoint('closet-splinter-recovered');
  await toggle(true);await check(true,true);await shot('lit-closet-reopened');
  await toggle(false);await checkpoint('closet-lit-again');
}
