import assert from 'node:assert/strict';

const shed='tower_roadside_shed',flat='junction_western_desert',fork='tower_far_south_highway';
const routes=[
  ['sw','ne',[130,241],[351,142],[137,241]],
  ['w','e',[43,246],[423,140],[60,247]],
  ['nw','se',[15,188],[365,239],[15,189]],
];
const feet=s=>[s.player.x,s.player.y];
export async function playShedWest({page,touch,entry,late,old,load,checkpoint,perform,point,until,state,tick,shot,records,menu,click}){
  async function map(name,connected){
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    const opened=await until(s=>s.mode==='map','打开地图');
    assert.equal(opened.map.selected,before.room);assert.equal(opened.map.chapter,'desert');
    const ids=await page.locator('.chapter-map [data-room-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.roomId));
    const edges=await page.locator('.chapter-map [data-from][data-to]').evaluateAll(lines=>lines.map(n=>[n.dataset.from,n.dataset.to].sort().join('|')));
    await shot(name);
    assert.ok(ids.includes(shed));assert.equal(ids.includes(flat),connected);
    assert.equal(edges.includes([shed,flat].sort().join('|')),connected);
    const detail=await page.locator('.chapter-map-detail').innerText();
    if(connected)assert.ok(detail.includes(before.room===shed?'西南 / 西 / 西北':'东北 / 东 / 东南'));
    records.push({map:name,connected,detail});
    await click('.chapter-map-close');
    const closed=await state();assert.equal(closed.turns,before.turns);assert.equal(closed.mode,'exploring');
    assert.deepEqual(closed.desertClock,before.desertClock);
  }
  async function follow(m,run){
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(!run)return point(x,y);
    const b=await page.locator('canvas').boundingBox(),px=b.x+x*b.width/480,py=b.y+y*b.height/288;
    if(!touch){
      await page.keyboard.down('Shift');
      try{await page.mouse.click(px,py);}finally{await page.keyboard.up('Shift');}
    }else{
      const cdp=await page.context().newCDPSession(page);
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:px,y:py}]});
        await page.waitForTimeout(620);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await cdp.detach();}
    }
  }
  async function route(dir,to,run,arrival,approach){
    const before=await state(),name=(run?'run-':'walk-')+dir;
    await tick(560);
    if(approach)await point(...approach);
    const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'路口 '+dir);
    const m=near.routeMarker,bird=near.objects.find(o=>o.id==='companion:roadrunner');
    await shot('marker-'+name);
    assert.equal(m.exit.target,to);
    assert.ok(m.exit.label.includes(to===shed?'储物棚后方':'岔口西侧荒地'));
    const path=[];
    records.push({name,at:feet(near),bird:[bird.x,bird.y],marker:[m.left,m.top,m.width,m.height],path});
    assert.ok(bird.x+10<m.left||bird.x-10>m.left+m.width||
      bird.y-3<m.top||bird.y-15>m.top+m.height,name+' 路标遮住走鹃');
    const delta=(to===shed?30:20)-(run?10:0);
    const {s}=await perform((run?'run ':'')+dir,async()=>{
      await follow(m,run);
      for(let i=0;i<25;i++){
        const next=await state();
        if(next.room!==near.room)break;
        path.push(feet(next));await tick(25);
      }
    },{to,delta,screenshot:'arrive-'+name});
    assert.equal(s.mode,'exploring');assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,before.desertClock.seconds+15*delta);
    assert.deepEqual(feet(s),arrival);
    const saved=await checkpoint('after-'+name);
    assert.equal(saved.counters.junction_western_desert_origin,5);
    const restored=await state();assert.deepEqual(feet(restored),arrival);assert.ok(restored.roadrunner.visible);
    await shot('after-'+name);
  }
  for(const run of [false,true]){
    for(const [out,back,approach,away,home] of routes){
      const saved=await load(run?late:entry);
      assert.equal(saved.turns,run?240:210);assert.equal(saved.score,30);
      assert.equal(saved.counters.desert_clock_arrival_turn,165);
      if(!run&&out==='sw')await map('unseen',false);
      await route(out,flat,run,away,approach);
      if(!run&&out==='sw')await map('discovered',true);
      await route(back,shed,run,home);
      if(run&&out==='nw')await map('returned',true);
    }
  }
  // Revisit an older approach without seeding or replacing the game's random draw.
  const outcomes=new Set();
  for(let attempt=0;attempt<24&&outcomes.size<2;attempt++){
    const legacy=await load(old);
    assert.equal(legacy.counters.junction_western_desert_origin,1);
    const restored=await state();
    for(const dir of ['e','ne'])assert.equal(restored.exits.find(e=>e.dir===dir).target,fork);
    await tick(560);await point(366,241);
    const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='se','旧档东南口');
    assert.ok(!near.routeMarker.exit.label.includes('储物棚'));
    if(!attempt)await shot('legacy-junction');
    const {s}=await perform('se',()=>follow(near.routeMarker,false),{screenshot:'legacy-attempt-'+attempt});
    assert.deepEqual(s.inventory,restored.inventory);assert.equal(s.score,restored.score);
    assert.ok([flat,shed].includes(s.room));outcomes.add(s.room);
    if(s.room===flat){
      assert.equal(s.turns,legacy.turns);assert.deepEqual(s.desertClock,restored.desertClock);
    }else{
      assert.equal(s.turns,legacy.turns+30);assert.deepEqual(feet(s),[15,189]);
    }
  }
  assert.equal(outcomes.size,2,'旧档东南口未采齐两种结果');
}
