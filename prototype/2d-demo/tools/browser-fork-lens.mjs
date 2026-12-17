import assert from 'node:assert/strict';

const dirt='southern_dirt_road',fork='tower_far_south_highway';
const at=p=>[p.x,p.y];
export async function playForkLens({page,touch,entry,load,checkpoint,perform,point,until,click,
  menu,state,tick,shot,records}){
  async function start(){
    const saved=await load(entry);
    assert.equal(saved.turns,276);assert.equal(saved.room,fork);
    assert.equal(saved.itemLoc.binoculars,'inventory');
  }
  function check(s){
    assert.equal(s.score,31);assert.equal(s.desertClock.seconds,4*3600+58*60+45+(s.turns-165)*15);
    assert.ok(s.roadrunner.visible);assert.equal(s.roadrunner.birdRoom,s.room);
  }
  async function run(dir,to,near,feet,prefix=''){
    const before=await state();
    await tick(560);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...near);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'路口 '+dir);
    await shot(prefix+'marker-'+dir);
    const {s}=await perform('run '+dir,async()=>{
      const b=await page.locator('canvas').boundingBox();
      const x=b.x+(m.left+m.width/2)*b.width/480,y=b.y+(m.top+m.height/2)*b.height/288;
      if(!touch){
        await page.keyboard.down('Shift');
        try{await page.mouse.click(x,y);}finally{await page.keyboard.up('Shift');}
      }else{
        const cdp=await page.context().newCDPSession(page);
        try{
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x,y}]});
          await page.waitForTimeout(620);
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }finally{await cdp.detach();}
      }
    },{to,delta:to===dirt?10:1});
    check(s);assert.deepEqual(at(s.player),feet);assert.deepEqual(s.inventory,before.inventory);
    const name=prefix+'after-run-'+dir;
    const packet=await checkpoint(name);
    assert.equal(packet.itemLoc.binoculars,'inventory');
    assert.equal(packet.counters.southern_dirt_road_origin,1);
    await shot(name);
  }
  async function inspect(target,setting,x,y,caption,{room=fork,retained=false}={}){
    if((await state()).heldItem!=='binoculars'){
      if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
      else await page.keyboard.press('i');
      const button=page.getByRole('button',{name:'望远镜',exact:true});
      if(touch)await button.tap();else await button.click();
    }
    const before=await state(),label=target.replaceAll(' ','-');
    const name=(retained?'retained-':'focus-')+label;
    const command='look at '+target+' through binoculars';
    const o=before.objects.find(o=>o.id===room+':'+label);assert.ok(o,target);
    assert.equal(o.actions[0].command,command);
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(x,y);
      else{
        if(before.nearby!==o.label){
          if(target==='mountains')assert.deepEqual(at(o),[372,162]);
          await point(o.x,o.y);
          const near=await until(v=>!v.navigation.path.length,'走近'+o.label);
          assert.equal(near.turns,before.turns);assert.equal(near.nearby,o.label);
          if(target==='mountains'){
            assert.ok(Math.hypot(near.player.x-372,near.player.y-162)<5);
            records.push({approach:target,from:at(before.player),to:at(near.player),turn:near.turns});
            await shot('mountain-approach');
          }
        }
        await page.keyboard.press('f');
      }
      await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&
        v.narrative.elapsed>=1.05,'举镜 '+target);
      assert.equal(await page.locator('.location').isVisible(),false);
      assert.equal(await page.locator('#hand-kit').isVisible(),false);
      await shot(name);
    },{to:room,delta:1});
    check(s);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(lines.join('').includes('调好焦距'),!retained);
    assert.match(lines.join(''),caption);
    const packet=await checkpoint(name);
    assert.equal(packet.counters.binoculars_shore_target,setting);
    records.push({room,target,setting,retained});
  }
  await start();
  await run('se',dirt,[411,188],[78,139]);
  await run('nw',fork,[80,142],[423,190]);
  await start();
  await run('e',dirt,[438,166],[56,166]);
  await run('w',fork,[59,171],[424,167]);

  await start();
  await inspect('trail',61,343,175,/土路.*近/);
  await inspect('road',62,136,133,/西北公路.*近/);
  await inspect('south road',63,273,220,/南北公路.*近/);
  await inspect('tower',18,240,96,/探照灯/);
  await inspect('mountains',10,397,96,/荒芜/);
  await start();
  await inspect('lines',64,310,133,/线缆.*近/);
  await inspect('lines',64,310,133,/线缆.*近/,{retained:true});
  await start();
  await inspect('trail',61,343,175,/土路.*近/);
  await run('se',dirt,[432,198],[78,139],'linked-');
  await inspect('road',61,106,156,/土路.*近/,{room:dirt,retained:true});
}
