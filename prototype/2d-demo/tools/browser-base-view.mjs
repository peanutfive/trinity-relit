import assert from 'node:assert/strict';

const base='base_of_tower',clock=t=>19245+15*(t-253);
const targets={frame:['tower',90,80],ground:['ground',198,181],ropes:['ropes',57,70],lines:['lines',109,200]};

export async function playBaseView({page,touch,entry,south,load,checkpoint,point,until,state,shot,records,
  perform,tick,watch,menu,click,press,finishEnding}){
  async function save(name,turn,focus){
    const data=await checkpoint(name);
    assert.equal(data.room,base);assert.equal(data.turns,turn);assert.equal(data.score,30);
    assert.equal(data.itemLoc.binoculars,'inventory');assert.equal(data.itemLoc.ruby,'tower_ruby_box');
    assert.equal(data.counters.binoculars_shore_target,focus);assert.equal(data.counters.tower_exposure,3);
    const s=await state();assert.equal(s.desertClock.seconds,clock(turn));assert.ok(s.roadrunner.visible);
    records.push({name,turn,focus,feet:[s.player.x,s.player.y]});
    await shot(name+'-standing');
  }
  async function targetSpot(id){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    const before=await state(),obj=before.objects.find(o=>o.id==='tower:'+id);
    const [target,x,y]=targets[id],command='look at '+target+' through binoculars';
    assert.equal(before.heldItem,'binoculars');assert.ok(obj);
    async function aim(){
      if(touch)await point(x,y);
      else{
        await point(obj.x,obj.y);
        const near=await until(v=>!v.navigation.path.length,'靠近 '+obj.label);
        assert.equal(near.nearby,obj.label);assert.equal(near.turns,before.turns);
        await page.keyboard.press('f');
      }
    }
    return {before,command,aim};
  }
  async function inspect(id,turn,focus,refocus){
    const {before,command,aim}=await targetSpot(id),name=id+'-'+turn;
    const {s,lines}=await perform(command,async()=>{
      await aim();
      if(id==='ground'){
        const v=await until(v=>v.mode==='dialogue'&&v.lastCommand===command,'近距反馈');
        const [canvas,panel]=await Promise.all(['canvas','#dialogue'].map(sel=>page.locator(sel).boundingBox()));
        const top=(panel.y-canvas.y)*288/canvas.height,bottom=top+panel.height*288/canvas.height;
        const bird=v.objects.find(o=>o.kind==='companion_bird');
        records.push({top,bottom,bird:[bird.x,bird.y]});
        assert.ok(top>bird.y||bottom<bird.y-18,'对白遮挡走鹃');
      }
      else{
        await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05,name);
        assert.ok(!await page.locator('.location').isVisible());
        assert.ok(!await page.locator('#hand-kit').isVisible());
      }
      await shot(name);
    },{to:base,delta:1});
    const text=lines.join('');
    assert.deepEqual(s.inventory,before.inventory);
    assert.equal(text.includes('调好焦距'),refocus);
    assert.match(text,{frame:/钢塔.*近/,ground:/这么近.*对焦/,ropes:/绳索和缆线.*近/,lines:/线缆.*近/}[id]);
    assert.equal(text.includes('短促地叫了一声'),turn===265);
    assert.equal(text.includes('盯着你的一举一动'),turn===267);
    assert.doesNotMatch(text,/探照灯仍照在塔身上/);
    assert.equal(text.includes('远处的光照亮'),turn===270);
    await save(name,turn,focus);
  }
  const start=await load(entry);assert.equal(start.turns,263);
  await inspect('frame',264,66,true);
  await inspect('ground',265,66,false);
  await inspect('frame',266,66,false);
  await inspect('ropes',267,67,true);
  await inspect('lines',268,64,true);

  // Seeing the ladder in the lens must not commit the player to climbing it.
  await load(entry);
  const {aim,command}=await targetSpot('frame');
  await aim();
  const choice=await until(v=>v.lastCommand===command&&v.mode==='dialogue'&&!v.narrative.busy,'移向梯子');
  assert.equal(choice.turns,264);assert.match(choice.dialogue.text,/钢塔/);
  const ladder=await perform('look at ladder through binoculars',async()=>{
    await click('#tower-lens-ladder');
    await until(v=>v.lastCommand==='look at ladder through binoculars'&&v.narrative.currentEvent==='ranch_focus'&&
      v.narrative.elapsed>=1,'镜中梯子');
    await shot('ladder-lens');
  },{to:base,delta:1});
  assert.match(ladder.lines.join(''),/调好焦距.*梯子.*短促地叫了一声/);
  await save('ladder-265',265,68);

  const remembered=await load(south);
  assert.equal(remembered.turns,259);assert.equal(remembered.counters.binoculars_shore_target,64);
  const session=touch?await page.context().newCDPSession(page):null;
  if(touch)await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await tick(560);await point(241,151);
  const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='n','塔南公路北口');
  await shot('north-marker');
  await perform('run n',async()=>{
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(!touch){
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
      return;
    }
    assert.match(m.text,/长按赶路/);
    const b=await page.locator('canvas').boundingBox();
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
    await page.waitForTimeout(620);
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  },{to:base,delta:10});
  await session?.detach();
  await save('base-with-lines',269,64);
  await inspect('lines',270,64,false);
  await watch(clock(270));

  if((await state()).heldItem==='binoculars')await click('#clear-hand');
  const last=await state();
  assert.equal(last.heldItem,null);
  assert.equal(last.turns,270);
  const {s,lines}=await perform('u',async()=>{
    if(touch)await point(119,108);
    else{
      await point(125,168);
      const near=await until(v=>!v.navigation.path.length,'上梯口');
      assert.equal(near.nearby,'上梯');await page.keyboard.press('f');
    }
    await until(v=>v.narrative.currentEvent==='tower_climb'&&v.narrative.elapsed>.7,'沿梯上行');
    await shot('ladder');
  },{to:'tower_landing',delta:1});
  assert.match(lines.join(''),/车灯/);assert.ok(s.flags.includes('tower_lights_terminal_river'));
  await finishEnding(s,last,'headlights');
  await save('after-headlights',270,64);
}
