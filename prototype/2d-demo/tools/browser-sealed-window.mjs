import assert from 'node:assert/strict';

const room='assembly_room',windows=[125,354];
export async function playSealedWindow({start,save,state,page,device,action,point,until,walkWithKeys,click,shot,records,watch}){
  const touch=device==='touch';
  const origin=await start('t256-verified','safe-assembly-after-second-exit',room,'windmill');
  assert.equal(origin.turns,257);assert.equal(origin.score,34);
  records.push({loaded:'t256-verified/'+device+'-safe-assembly-after-second-exit.json',turns:origin.turns});
  const viewport=page.viewportSize();
  for(const size of touch?[viewport,{width:320,height:640}]:[viewport]){
    await page.setViewportSize(size);
    await shot('two-windows-'+size.width);
    const [canvas,label,compass]=await Promise.all(['canvas','.location','.compass'].map(s=>page.locator(s).boundingBox()));
    const covered=windows.filter(x=>[label,compass].some(b=>b&&
      b.x<canvas.x+(x+14)*canvas.width/480&&b.x+b.width>canvas.x+(x-14)*canvas.width/480&&
      b.y<canvas.y+54*canvas.height/288&&b.y+b.height>canvas.y+21*canvas.height/288));
    records.push({size,canvas,label,compass,covered});
    assert.deepEqual(covered,[],'地名和指南针应避开两扇窗');
    for(const b of [label,compass]){
      assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=size.width&&b.y+b.height<=size.height);
      if(touch)assert.ok(b.y+b.height<=canvas.y);
    }
  }
  async function safe(){
    const s=await state();
    assert.ok(s.flags.includes('ranch_snake_gone')&&!s.dead&&s.roadrunner.visible);
    assert.ok(!s.objects.some(o=>o.kind==='ranch_snake'));
    assert.equal(s.score,34);
  }
  const glass=(x,command,caption,next)=>action(command,async()=>{
    if(touch)return point(x,37);
    if(x===354&&command==='look through window'){
      // Walk left across the pane from the front door, facing the tape.
      await point(372,96);await until(s=>!s.navigation.path.length,'走到右窗旁');
      await walkWithKeys(room,[[354,95]]);
      const {player}=await state();
      records.push({sideApproach:[player.x,player.y],facing:player.facing});
      assert.equal(player.facing,'left');assert.ok(Math.hypot(player.x-354,player.y-95)<=3);
      await shot('side-approach-glass');
    }else{
      await point(x,119);await until(s=>!s.navigation.path.length,'走到窗边');
      await walkWithKeys(room,[[x,100]]);
    }
    assert.equal((await state()).nearby,'窗玻璃');await page.keyboard.press('f');
  },{caption,next});
  await safe();await watch();
  await glass(125,'examine window',/封住/,'#sealed-listen');
  await shot('left-window-choices');
  await action('listen to window',()=>click('#sealed-listen'),{caption:/动静/});
  if(touch)await page.setViewportSize(viewport);
  await save('left-window-inspected');
  await glass(125,'look through window',/看不清/,'#sealed-knock');
  await action('knock on glass',()=>click('#sealed-knock'),{caption:/没什么用/});
  await action('open window',()=>point(125,52),{caption:/打不开/});
  await glass(354,'examine window',/封住/,'#sealed-tape');
  await action('examine tape',()=>click('#sealed-tape'),{caption:/没什么特别/,next:'#sealed-touch'});
  await shot('right-seal-choices');
  await action('touch tape',()=>click('#sealed-touch'),{cost:0,caption:/不需要/});
  await save('both-windows-inspected');await safe();
  await action('e',()=>point(453,147),{to:'front_deck'});
  await action('nw',()=>point(101,76),{to:room});await safe();
  await glass(354,'look through window',/看不清/);
  await action('s',()=>point(239,273),{to:'se_room'});
  await action('n',()=>point(228,78),{to:room});await safe();
  await save('assembly-after-windows');await watch();await safe();
}
