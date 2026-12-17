import assert from 'node:assert/strict';

const room='closet',door='closet:door',hiddenBird={birdVisible:false};
const listen='#closet-listen',snake='#closet-snake',quiet='#closet-quiet';
export async function playClosetListen({start,save,load,state,action,shot,page,click,device,point,until,walkWithKeys}){
  async function check(open){
    const s=await state();
    assert.equal(s.room,room);
    assert.equal(s.closet.doorOpen,open);assert.equal(s.closet.lit,open);
    assert.equal(s.closet.snake,open?'atDoor':'absent');
    assert.ok(s.objects.some(o=>o.id===door));
    assert.equal(s.objects.some(o=>o.id===door+':opening'),open);
    assert.equal(s.roadrunner.visible,false);assert.ok(s.roadrunner.rubyInBeak);
    assert.ok(!s.flags.includes('ranch_snake_bitten'));
  }
  async function restore(file,open){
    await load(file,hiddenBird);await check(open);
  }
  async function checkpoint(name,open){
    await check(open);
    const path=await save(name);
    await check(open);return path;
  }
  async function toggle(open,next,direct=false){
    await check(!open);
    const handle=(await state()).objects.find(o=>o.id===door);
    const cmd=(open?'open':'close')+' closet door';
    assert.equal(handle.actions[0].command,cmd);
    await action(cmd,async()=>{
      if(direct&&device==='touch')return click('#arbor-dark-routes [data-dir="open closet door"]');
      if(device==='touch')return point(...(open?[225,128]:[259,125]));
      if(!direct)await walkWithKeys(room,[open?[237,168]:[258,165]]);
      assert.match(await page.locator('#hint').innerText(),open?/推开门/:/合上门/);
      await page.keyboard.press('f');
    },{caption:open?/响尾蛇/:/黑|暗/,next});
    await check(open);
  }
  async function choose(button,command,caption,{cost=1,next}={}){
    await action(command,()=>click(button),{caption,cost,next});
    await check(false);
  }

  await start('t246-first','west-door-after-standoff','assembly_room','inventory',hiddenBird);
  const warning=await state();
  assert.equal(warning.closet.snake,'warning');
  await action('n',async()=>{
    if(device==='touch')return point(237,58);
    await point(239,110);await until(s=>!s.navigation.path.length,'走近壁橱');
    await walkWithKeys('assembly_room',[[238,83]]);
    if((await state()).room==='assembly_room')await page.keyboard.press('f');
  },{to:room,caption:/响尾蛇/});
  await shot('closet-from-west-warning');
  const entered=await checkpoint('closet-open-before-listening',true);
  await toggle(false,listen);await shot('closet-dark-actions');
  await choose(listen,'listen to door',/静|声音/,{next:snake});
  await shot('closet-listening-at-door');
  await choose(snake,'listen to snake',/响尾蛇/,{cost:0});
  const shut=await checkpoint('closet-after-hearing-snake',false);
  await shot('closet-dark-after-reload');
  await toggle(true,null,true);await shot('closet-reopened-with-warning');
  await toggle(false);await checkpoint('closet-shut-again',false);
  for(const [id,cmd,answer] of [
    ['#closet-touch','touch door',/用|帮助|意义|益处/],
    ['#closet-knock','knock on door',/应|回答/],
  ]){
    await restore(entered,true);await toggle(false,id);await choose(id,cmd,answer);
    await checkpoint('closet-after-'+id.slice(8),false);
  }
  await restore(entered,true);await toggle(false,listen);
  await choose(listen,'listen to door',/静|声音/,{next:quiet});
  await choose(quiet,'listen',/异|特别|奇怪|异常/);
  await checkpoint('closet-after-listening',false);
  await restore(shut,false);
  await action('look',()=>device==='touch'?click('#arbor-dark-routes [data-dir="look"]'):page.keyboard.press('l'),
    {cost:0,next:listen,caption:/暗|黑/});
  await shot('closet-dark-look-actions');
  await choose(listen,'listen to door',/静|声音/);
  await checkpoint('closet-listening-after-look',false);
  await restore(shut,false);await toggle(true);
  await checkpoint('closet-open-after-listening',true);
}
