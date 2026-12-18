import assert from 'node:assert/strict';

const south='south_of_tower',highway='tower_south_highway';
const clock=turn=>19245+15*(turn-253);

export async function playSouthView({page,touch,entry,load,checkpoint,point,until,state,shot,records,
  perform,tick,watch,menu,click,press}){
  const start=await load(entry);
  assert.equal(start.turns,253);assert.equal(start.room,south);assert.equal(start.itemLoc.binoculars,'inventory');
  async function save(name,turn,focus){
    const data=await checkpoint(name);
    assert.equal(data.turns,turn);assert.equal(data.score,30);
    assert.equal(data.itemLoc.binoculars,'inventory');
    assert.equal(data.counters.binoculars_shore_target,focus);
    const s=await state();assert.equal(s.desertClock.seconds,clock(turn));
    records.push({room:s.room,turn,focus,feet:[s.player.x,s.player.y]});
  }
  async function aim(target,hit,turn,focus,refocus,caption){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    const command='look at '+target+' through binoculars';
    const before=await state(),obj=before.objects.find(o=>o.actions?.[0]?.command===command);
    assert.ok(obj,command);assert.equal(before.heldItem,'binoculars');
    const name=target.replaceAll(' ','-')+'-'+turn;
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        if(before.nearby!==obj.label){
          const ground=target==='ground',road=target==='road'&&before.room===south;
          await point(obj.x-(road?25:0),obj.y-(ground?22:0));
          await until(v=>!v.navigation.path.length,'靠近 '+obj.label);
          if(ground||road){
            const key=ground?'ArrowDown':'ArrowRight';
            await page.keyboard.down(key);
            try{await until(v=>v.nearby===obj.label,'走到 '+obj.label);}finally{await page.keyboard.up(key);}
          }
        }
        const near=await state();
        assert.equal(near.turns,before.turns);assert.equal(near.nearby,obj.label);
        await page.keyboard.press('f');
      }
      if(target==='ground')await until(v=>v.lastCommand===command&&v.mode==='dialogue','近距对焦失败');
      else{
        await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&v.narrative.elapsed>1.05,name);
        for(const selector of ['.location','#hand-kit'])assert.equal(await page.locator(selector).isVisible(),false);
      }
      await shot(name);
    },{to:before.room,delta:1});
    assert.deepEqual(s.inventory,before.inventory);
    assert.equal(lines.join('').includes('调好焦距'),refocus);assert.match(lines.join(''),caption);
    if(turn===270)assert.equal(lines.join('').match(/远处的光照亮/g)?.length,1);
    if(turn===282)assert.equal(lines.join('').match(/提前熄灭/g)?.length,1);
    if(target==='lines')await shot(name+'-returned');
    await save(name,turn,focus);
  }
  await aim('tower',[240,97],254,18,true,/探照灯/);
  await aim('ground',[95,218],255,18,false,/这么近.*对焦/);
  await aim('tower',[240,97],256,18,false,/探照灯/);
  await aim('mountains',[392,98],257,10,true,/远山/);
  await aim('road',[281,229],258,63,true,/南北公路/);
  await aim('lines',[316,130],259,64,true,/线缆/);

  async function runSouth(at,to){
    const session=touch?await page.context().newCDPSession(page):null;
    if(touch)await session.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
    await tick(560);await point(...at);
    const {routeMarker:m}=await until(v=>!v.navigation.path.length&&v.routeMarker?.exit?.dir==='s','南口路标');
    await shot('road-to-'+to);
    await perform('run s',async()=>{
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
    },{to,delta:10});
    await session?.detach();
  }
  await runSouth([240,238],highway);
  await save('highway-with-focus',269,64);
  await aim('lines',[233,130],270,64,false,/线缆/);
  await watch(clock(270));
  const bare=await perform('examine lines',()=>point(233,130),{to:highway,delta:1});
  assert.match(bare.lines.join(''),/线缆.*没什么特别/);
  await runSouth([105,237],'tower_far_south_highway');
  await save('fork-with-focus',281,64);
  await aim('lines',[310,133],282,64,false,/线缆/);
  await aim('road',[136,133],283,62,true,/西北公路/);
  await aim('south road',[273,220],284,63,true,/南北公路/);
  await watch(clock(284));
}
