import assert from 'node:assert/strict';

const dirt='southern_dirt_road',fork='tower_far_south_highway',shed='tower_roadside_shed';
const near={s:[236,240],n:[215,151],e:[426,183],se:[344,237],w:[55,166],nw:[78,139]};
const feet=s=>[s.player.x,s.player.y];
export async function playShedCorner({page,touch,entry,late,last,tower,click,load,checkpoint,perform,
  point,until,state,tick,shot,records,finishEnding,file}){
  async function start(source,turn){
    const saved=await load(source);assert.equal(saved.turns,turn);
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
    assert.equal(saved.room,turn===170?'base_of_tower':turn===240?shed:fork);
    records.push({room:saved.room,turn,score:saved.score});
  }
  async function save(name){
    const before=await state();
    await checkpoint(name);await shot(name);
    const after=await state();
    assert.deepEqual(feet(after),feet(before));assert.equal(after.roadrunner.visible,true);
    const bird=after.objects.find(o=>o.id==='companion:roadrunner'),m=after.routeMarker;
    if(m&&bird){
      records.push({name,bird:[bird.x,bird.y],marker:[m.left,m.top,m.width,m.height]});
      assert.ok(bird.x+10<m.left||bird.x-10>m.left+m.width||
        bird.y-3<m.top||bird.y-15>m.top+m.height,name+' 路标遮住走鹃');
    }
  }
  async function route(command,to,delta,{arrival,ending,approach}={}){
    const before=await state(),dir=command.split(' ').at(-1);
    await tick(570);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...(approach??near[dir]));
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'路口 '+dir);
    const prior=[];
    const {s,lines}=await perform(command,async()=>{
      const b=await page.locator('canvas').boundingBox();
      const x=b.x+(m.left+m.width/2)*b.width/480,y=b.y+(m.top+m.height/2)*b.height/288;
      if(command===dir)return point(m.left+m.width/2,m.top+m.height/2);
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
      if(before.turns===200&&to===shed){
        let current=await until(v=>v.room===shed&&v.mode==='dialogue'&&!v.narrative.busy,'吉普车离开前');
        while(!current.dialogue.text.includes('吉普车轰鸣着驶过')){
          assert.ok(current.dialogue.page<current.dialogue.total);
          prior.push(current.dialogue.text);
          if(touch)await click('#next');else await page.keyboard.press('f');
          current=await state();
        }
        records.push({turn:current.turns,prior});
        await tick(510);await shot('jeep-start');
        await tick(1000);await shot('jeep-passing');
        await tick(1800);await shot('jeep-gone');
        assert.equal((await state()).turns,210);
      }
    },{to,delta,screenshot:before.turns+'-'+command.replace(' ','-')});
    assert.equal(s.room,to);assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    if(ending){
      assert.equal(s.turns,289);assert.equal(s.mode,'ending');
      await finishEnding(s,before,ending);
    }else{
      assert.equal(s.mode,'exploring');assert.equal(s.desertClock.seconds,before.desertClock.seconds+15*delta);
      assert.ok(s.roadrunner.visible);if(arrival)assert.deepEqual(feet(s),arrival);
    }
    return prior.concat(lines).join('');
  }
  async function choose(command){
    const selector='#shed-'+command.replaceAll(' ','-');
    if(touch)return click(selector);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail(selector);
  }
  async function inspect(command,pattern,hit,next){
    const before=await state(),lines=[];
    if(!hit)await choose(command);
    else if(touch)await point(...hit);
    else{
      const obj=before.objects.find(o=>o.actions?.some(a=>a.command===command));
      assert.ok(obj,command);
      if(before.nearby!==obj.label){
        await point(obj.x,obj.y);
        const near=await until(s=>!s.navigation.path.length,'靠近'+obj.label);
        assert.equal(near.turns,before.turns);assert.equal(near.nearby,obj.label);
      }
      await page.keyboard.press('f');
    }
    let s=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    assert.equal(s.room,shed);assert.equal(s.turns,before.turns+1);
    assert.equal(s.score,before.score);assert.equal(s.desertClock.seconds,before.desertClock.seconds+15);
    await tick(400);await shot(command.replaceAll(' ','-'));
    while(s.mode==='dialogue'){
      lines.push(s.dialogue.text);
      if(next&&s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    records.push({command,turn:s.turns,lines});
    assert.match(lines.join(''),pattern);
  }
  const fromShed=()=>start(file('behind-shed'),240);
  await start(entry,230);
  const early=await route('run s',shed,10,{arrival:[178,135]});
  await save('behind-shed');
  await inspect('examine shed',/金属|铁皮/,[92,133],true);
  await inspect('look behind shed',/覆|泥土|厚土/,null,true);
  await inspect('look inside shelter',/人和设备/);
  await inspect('examine shelter',/覆|泥土|厚土/,[404,120],true);
  await inspect('listen to shelter',/无线电/);
  await inspect('examine jeeps',/吉普/,[319,121],true);
  await inspect('examine soldiers',/方向盘/);
  await inspect('listen',/引擎|空转/,[350,122]);
  await route('run n',fork,10,{arrival:[236,237]});
  await save('north-after-inspection');
  await fromShed();
  const returning=await route('run n',fork,10,{arrival:[236,237]});await save('ran-north');
  assert.match(returning,/瘦.*仰望.*手表/);

  await fromShed();assert.match(await route('e',dirt,1,{arrival:[56,166]}),/绕过/);
  await save('around-east-corner');
  await route('run w',shed,20,{arrival:[417,181]});await save('west-to-shed');
  await fromShed();await route('run se',dirt,10,{arrival:[78,139]});
  await save('southeast-trail');
  assert.match(await route('run nw',shed,20,{arrival:[338,236]}),/五分钟/);
  await save('northwest-to-shed');
  await fromShed();assert.match(await route('run e',dirt,1,{arrival:[56,166]}),/绕过/);

  await start(entry,230);const walked=await route('s',shed,20);await save('walked-to-shed');
  await start(late,276);const lateArrival=await route('run s',shed,10);await save('late-arrival');
  // The same deadline ends a longer walk on the road but a final run at the shed.
  await start(late,276);await save('before-long-walk');
  await route('s',fork,13,{ending:'long-walk'});
  await start(last,280);await save('before-final-run');
  await route('run s',shed,9,{ending:'final-run'});
  assert.match(early,/吉普/);assert.match(early,/无线电/);
  assert.match(early,/士兵/);assert.doesNotMatch(early,/瘦削/);
  assert.match(walked,/瘦削/);assert.match(walked,/烟斗/);
  assert.match(lateArrival,/吉普/);assert.doesNotMatch(lateArrival,/士兵神情紧张/);
  await start(tower,170);
  await route('run s','south_of_tower',10,{approach:[218,241]});
  await route('run s','tower_south_highway',10,{approach:[240,240]});
  await route('run s',fork,10,{approach:[99,241]});
  assert.match(await route('run s',shed,10),/格罗夫斯.*轰鸣/);
  await save('jeep-departed');
  await route('run n',fork,10);
  assert.doesNotMatch(await route('run s',shed,10),/格罗夫斯|轰鸣/);
  await save('no-second-jeep');
}
