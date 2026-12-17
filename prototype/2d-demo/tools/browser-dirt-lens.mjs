import assert from 'node:assert/strict';

const dirt='southern_dirt_road',fork='tower_far_south_highway',glass='binoculars',wood='splinter';
const hit={road:[106,156],tower:[24,99],mountains:[437,98],gravel:[153,223]};

export async function playDirtLens({page,touch,entry,load,checkpoint,perform,point,
  until,click,menu,state,tick,shot,records,file}){
  const saved=await load(entry);
  assert.equal(saved.turns,254);assert.equal(saved.room,'southern_foothills');
  function check(s){
    assert.equal(s.score,31);assert.equal(s.desertClock.seconds,4*3600+58*60+45+(s.turns-165)*15);
    assert.ok(s.roadrunner.visible);assert.equal(s.roadrunner.birdRoom,s.room);
  }
  async function save(name,ground=[]){
    const data=await checkpoint(name);
    assert.equal(data.counters.southern_dirt_road_origin,4);
    for(const id of [glass,wood,'paper_bird','watch','shroud','ruby','spade','bandage'])
      assert.equal(data.itemLoc[id],ground.includes(id)?dirt:saved.itemLoc[id],name+' '+id);
    await shot(name);check(await state());return data.counters.binoculars_shore_target;
  }
  async function runSouth(){
    await tick(550);await point(237,240);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='s','南侧山口');
    await shot('slope-south');
    const {s}=await perform('run s',async()=>{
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
    },{to:dirt,delta:20});
    check(s);assert.equal(s.turns,274);assert.deepEqual([s.player.x,s.player.y],[359,147]);
    await save('dirt-entry');
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function select(id){
    if((await state()).heldItem===id)return;
    await bag();
    const button=page.getByRole('button',{name:id===glass?'望远镜':'木片',exact:true});
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,id);
  }
  async function use(target,command,name,{to=dirt,lens=false}={}){
    const before=await state(),obj=before.objects.find(o=>o.id===dirt+':'+target);
    assert.ok(obj,command);await tick(540);
    const [x,y]=hit[target],m=before.routeMarker;
    if(m)assert.ok(x<m.left||x>m.left+m.width||y<m.top||y>m.top+m.height,'路标盖住 '+target);
    const {s,lines}=await perform(command,async()=>{
      if(touch||command==='examine road')await point(x,y);
      else{
        if(before.nearby!==obj.label){
          const gravel=target==='gravel';
          await point(obj.x-(gravel?23:0),obj.y);
          await until(v=>!v.navigation.path.length,'走近 '+obj.label);
          if(gravel){
            await page.keyboard.down('d');
            try{await until(v=>v.nearby===obj.label,'靠近'+obj.label);}
            finally{await page.keyboard.up('d');}
          }
        }
        const near=await state();
        assert.equal(near.nearby,obj.label);assert.equal(near.turns,before.turns);
        if(target==='road'&&command!=='nw')assert.ok(Math.hypot(near.player.x-131,near.player.y-167)<5);
        await page.keyboard.press('f');
      }
      if(command==='nw'){
        const moving=await until(s=>s.player.x<111||s.room!==dirt,'走向西北弯道');
        assert.equal(moving.room,dirt);assert.equal(moving.turns,before.turns);
        assert.ok(moving.navigation.path.length&&moving.player.y<before.player.y);
        records.push({name,room:moving.room,x:moving.player.x,y:moving.player.y,
          path:moving.navigation.path.length,event:moving.narrative.currentEvent});
        await shot(name+'-path');
      }
      if(lens){
        const focused=await until(v=>v.lastCommand===command&&v.narrative.currentEvent==='ranch_focus'&&
          v.narrative.elapsed>=1.05,'举镜 '+target);
        assert.equal(focused.room,dirt);assert.deepEqual(focused.inventory,before.inventory);
        assert.equal(await page.locator('.location').isVisible(),false);
        assert.equal(await page.locator('#hand-kit').isVisible(),false);
        await shot(name);
      }
    },{to,delta:1,screenshot:lens?undefined:name});
    check(s);return lines.join('');
  }
  async function follow(tag){
    assert.match(await use('road','examine road',tag+'-track'),/土路.*西北/);
    await shot(tag+'-follow-prompt');
    await use('road','nw',tag+'-arrival',{to:fork});
    await save(tag+'-at-fork');
  }
  const focus=new Map();
  async function inspect(target,change,name){
    await select(glass);
    const caption=await use(target,'look at '+target+' through binoculars',name,{lens:true});
    assert.equal(caption.includes('调好焦距'),change,name);
    assert.match(caption,{road:/近/,tower:/探照灯/,mountains:/荒芜/}[target]);
    const setting=await save(name+'-restored');
    assert.equal(setting,{road:61,tower:18,mountains:10}[target]);
    if(focus.has(target))assert.equal(setting,focus.get(target));
    else assert.ok(![...focus.values()].includes(setting));
    focus.set(target,setting);
    records.push({target,setting,change});
  }
  await runSouth();await follow('direct');
  await load(file('dirt-entry'));
  await inspect('road',true,'road-focus');
  await inspect('road',false,'road-held');
  await inspect('tower',true,'tower-focus');
  await inspect('tower',false,'tower-held');
  await inspect('mountains',true,'mountains-focus');
  await inspect('road',true,'back-to-road');
  await select(glass);
  assert.match(await use('gravel','look at ground through binoculars','too-close'),/这么近.*对焦/);
  assert.equal(await save('retained-after-gravel'),focus.get('road'));

  await load(file('dirt-entry'));
  const dropped=new Map();
  function ground(s){
    const bird=s.objects.find(o=>o.id==='companion:roadrunner');
    for(const [id,position] of dropped){
      const obj=s.objects.find(o=>o.itemId===id);assert.ok(obj);
      assert.deepEqual([obj.x,obj.y],position);
      assert.ok(Math.hypot(bird.x-obj.x,bird.y-obj.y)>13);
    }
  }
  for(const id of [wood,glass]){
    await select(id);await bag();
    const {s}=await perform('drop '+id,()=>click('#inventory-drop'),{to:dirt,delta:1});
    const o=s.objects.find(o=>o.itemId===id);assert.ok(o);
    assert.ok(Math.hypot(o.x-s.player.x,o.y-s.player.y)<70);
    dropped.set(id,[o.x,o.y]);check(s);ground(s);
    await save(id+'-on-dirt',[...dropped.keys()]);ground(await state());
  }
  records.push({dropped:Object.fromEntries(dropped)});
  const list=await use('gravel','look down','cargo-list');
  for(const label of ['望远镜','木片','走鹃'])assert.ok(list.includes(label));
  await use('gravel','take all','cargo-recovered');await save('dirt-packed');
  await follow('packed');
}
