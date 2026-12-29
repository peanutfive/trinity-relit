import assert from 'node:assert/strict';

export async function playSpit(ctx,route,{step,road,wait,watch}){
  const {state,page,click,tick,until,records,drain,saved,shot,mark,point,touch,touchSession}=ctx;
  const leg=route.split('-').at(-1),shoal='sand_bar',isle='islet';
  const key=k=>page.keyboard.press(k);
  const read=async()=>{
    for(let i=0;i<8;i++){
      if(await page.locator('#follow-shade').isVisible())return;
      assert.equal((await state()).mode,'dialogue');
      await click('#next');
    }
    assert.fail('查看影尖后应可追随');
  };
  async function shade(){
    const s=await state();
    const o=s.objects.find(o=>o.id===s.room+':shadow');
    assert.ok(o);
    return [o.faceAt[0]-4,o.faceAt[1]+1];
  }
  async function see(){
    const s=await state();
    await point(...await shade());
    const b=await until(t=>t.turns===s.turns+1,'察看影子');
    assert.equal(b.lastCommand,'examine shadow');
    await read();
    records.push({command:b.lastCommand,from:s.room,to:b.room,score:b.score,turns:b.turns});
  }
  async function gesture(){
    if(!touch){
      await page.keyboard.down('ArrowDown');await tick(154);await page.keyboard.up('ArrowDown');
      for(let i=0;i<10;i++){
        await key('Tab');
        if((await state()).nearby==='指向影子')return key('f');
      }
      assert.fail('指影未选中');
    }
    const [x,y]=await shade(),b=await page.locator('canvas').boundingBox();
    const p={x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:3};
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
    await page.waitForTimeout(630);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function follow(){
    if(touch)return click('#follow-shade');
    await key('ArrowRight');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'follow-shade');
    await key('f');
  }
  const look=()=>step('look',watch,shoal);
  if(leg==='bank'){
    assert.equal((await saved()).counters.vertex_shadow_tick,149);
    await mark('shore');await shot('shore');
    await see();await shot('read');
    assert.equal((await state()).turns,172);
    await drain();await tick(450);
    assert.match(await step('point at shadow',gesture,shoal),/指向影尖/);
    await see();
    await follow();
    let s=await state();
    assert.equal(s.navigation.target,'sand_bar:follow');
    if(touch)await point(198,162);else await key('ArrowLeft');
    await tick(1600);
    s=await state();assert.equal(s.room,shoal);assert.equal(s.turns,174);
    assert.equal(s.navigation.target,null);
  }else{
    assert.match(await step('n',()=>road('n'),shoal),/三角形/);
    if(leg==='stay'){
      while((await state()).turns<178)await step('wait',wait,shoal);
      const lines=records.at(-1).lines.join('');
      assert.match(lines,/影子的边缘消失/);
      assert.equal((await state()).ferry.visible,false);
      assert.equal((await state()).shoalLight,undefined);
      assert.ok(!(await state()).objects.some(o=>o.id==='sand_bar:shadow'));
      await mark('gone');await step('s',()=>road('s'),isle);return;
    }
    if(leg==='back'){
      await see();
      const lines=await step('follow shadow',follow,isle);
      assert.match(lines,/跟着影子向南走去/);
      await step('n',()=>road('n'),shoal);
    }
  }
  while((await state()).turns<176)await look();
  await mark('far');
  await see();assert.equal((await state()).turns,177);
  const clear=await page.locator('canvas').evaluate(canvas=>{
    const a=canvas.getBoundingClientRect(),b=document.getElementById('dialogue').getBoundingClientRect();
    const ys=[245,JSON.parse(window.render_game_to_text()).player.y].map(y=>a.top+y*a.height/288);
    return ys.every(y=>y<b.top||y>b.bottom);
  });
  assert.ok(clear,'对话挡住影尖或脚下');
  await shot('edge');
  const lines=await step('follow shadow',follow,isle);
  assert.match(lines,/向南.*移入视野/);assert.doesNotMatch(lines,/边缘消失/);
  const b=await state();assert.equal(b.turns,178);assert.equal(b.score,30);
  assert.ok(b.islandLight);assert.equal(b.shoalLight,null);
  assert.equal(b.navigation.arrival?.entrance,'n');
  assert.equal(b.navigation.arrival.fromRoom,'sand_bar');
  assert.ok(b.player.y<60&&b.player.facing==='down');
  await mark('island');await shot('island');
  await see();
  assert.match(await step('follow shadow',follow,isle),/向南.*河水挡住/);
  assert.ok((await state()).player.y>205);
  await step('wait',wait,isle);
  assert.equal((await state()).turns,183);assert.ok((await state()).isletDoor.open);
  await step('enter door',[363,135],'shack');
  assert.equal((await state()).desertClock.seconds,17925);
}
