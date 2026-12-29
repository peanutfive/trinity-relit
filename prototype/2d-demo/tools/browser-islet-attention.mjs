import assert from 'node:assert/strict';

export async function playAttention(ctx,route){
  const {page,touch,touchSession,state,point,until,click,tick,records,load,source,shot,drain,mark,saved}=ctx;
  const key=k=>page.keyboard.press(k);
  const leg=route.split('-').at(-1);
  async function choose(id){
    if(touch)return click('#perch-'+id);
    for(let i=0;i<5;i++){
      await key('ArrowRight');
      if(await page.evaluate(()=>document.activeElement.id)==='perch-'+id)return key('f');
    }
    assert.fail(id);
  }
  async function step(command,input,check){
    const a=await state();
    await input();
    const b=await until(s=>s.lastCommand===command&&(s.turns>a.turns||s.mode==='dialogue'),command);
    assert.equal(b.turns-a.turns,command.startsWith('ask ')?0:1);
    assert.equal(b.score,30);
    if(check)await check(b);
    const lines=await drain();await tick(520);
    records.push({command,from:a.room,to:b.room,turns:b.turns,score:b.score,lines});
    return lines.join(' ');
  }
  const see=async()=>{
    if(!touch)return key('l');
    await ctx.menu();await click('#tab-controls');await click('#menu-look');
  };
  async function bird(id){
    const a=await state();
    await point(373,43);
    await until(s=>s.lastCommand==='examine roadrunner'&&s.turns===a.turns+1,'鸟');
    for(let i=0;i<6&&!(await page.locator('#perch-'+id).isVisible());i++)await click('#next');
    assert.ok(await page.locator('#perch-'+id).isVisible());
    const b=await state();
    assert.ok(b.perch.visible);
    records.push({command:b.lastCommand,from:a.room,to:b.room,turns:b.turns,score:b.score});
    if((leg==='ask'||leg==='cancel')&&b.turns===173)await shot('bird');
  }
  async function aim(){
    await bird('focus');
    await choose('focus');
    const a=await state();assert.equal(a.perch.aim.id,'islet:gate');
    assert.equal(a.mode,'exploring');
    return a;
  }
  async function hold(x,y){
    const b=await page.locator('canvas').boundingBox();
    const finger={x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:2};
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
    await page.waitForTimeout(630);
    await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  async function show(target,word,paid=false){
    const a=await aim();
    const obj=a.objects.find(o=>o.id==='islet:'+target);
    const coords=target==='gate'?[363,135]:target==='crown'?[409,85]:obj.faceAt;
    if(!touch){
      for(let i=0;i<4&&(await state()).perch.aim.id!==obj.id;i++)await key('ArrowLeft');
      assert.equal((await state()).perch.aim.id,obj.id);
      if(paid)await key('Tab');
    }
    if(word==='shadow'||word==='door')await shot('select-'+word);
    const lines=await step((paid?'point at ':'ask roadrunner about ')+word,
      ()=>touch?paid?hold(...coords):point(...coords):key('f'),async b=>{
        assert.equal(b.perch.aim,null);
        assert.ok(b.perch.pose?.gaze);
        assert.ok(b.perch.visible);
        assert.equal(b.perch.pose.bird.carrying,leg!=='stone');
        if(b.turns===183)assert.equal(b.islandLight.turn,0);
        if(word==='door'||word==='shadow'){
          await tick(180);
          await shot('turn-'+word);
        }
        if(b.turns===183){
          const flight=await until(s=>s.narrative.groundActors.some(o=>o.visualOptions?.pose==='flutter'),'起飞');
          assert.equal(flight.islandLight.turn,1);
          assert.equal(flight.narrative.groundActors.find(o=>o.visualOptions?.pose==='flutter').visualOptions.carrying,leg!=='stone');
          await shot('flight');
        }
      });
    assert.match(lines,word==='sun'?/困惑/:/歪了歪/);
    assert.equal((await saved()).itemLoc.ruby,leg==='stone'?'islet_crown':'roadrunner_beak');
    return lines;
  }
  await load(source,{birdVisible:true});
  if(leg==='cancel'){
    const a=await aim();
    if(touch)await point(184,144);else await key('Escape');
    await tick(500);
    const b=await state();
    assert.equal(b.perch.aim,null);assert.equal(b.mode,'exploring');
    assert.deepEqual([b.player.x,b.player.y],[a.player.x,a.player.y]);assert.equal(b.turns,a.turns);
    await aim();
    if(!touch)await key('Escape');
    await mark('cancelled');
    assert.equal((await state()).perch.aim,null);
    await step('examine door',()=>point(363,135));return;
  }
  if(leg==='ask'){
    await show('gate','door');await show('crown','toadstool');await show('sun','sun');
    await mark('asked');
  }
  if(leg==='point'){
    await show('gate','door',true);await show('crown','toadstool',true);await show('sun','sun',true);
  }
  if(leg==='stone'){
    await bird('ask');
    await step('ask roadrunner for ruby',()=>choose('ask'));
    await show('gate','door');await mark('stone');
  }
  while((await state()).turns<181)await step('look',see);
  assert.equal((await state()).turns,181);
  const lines=await show('shadow','shadow',leg!=='ask');
  if(leg==='ask')await step('look',see);
  else assert.match(lines,/歪了歪.*打开了.*穿过/);
  await mark('first');
  const first=await state();
  assert.equal(first.turns,183);assert.equal(first.isletDoor.open,true);
  assert.equal(first.roadrunner.visible,false);
  await step('enter door',()=>point(363,135));
  const through=await state();
  assert.equal(through.room,'shack');assert.equal(through.desertClock.seconds,17925);
}
