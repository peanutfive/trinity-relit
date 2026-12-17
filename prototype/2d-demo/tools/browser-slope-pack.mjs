import assert from 'node:assert/strict';

const bank='south_reservoir',hill='southern_foothills';
const cargo=[['binoculars','望远镜','binoculars'],['splinter','木片','splinter'],['paper_bird','纸鸟','paper bird']];
const at=o=>[o.x,o.y];

export async function playSlopePack({page,touch,entry,load,checkpoint,perform,point,
  until,click,menu,state,tick,shot,records,file}){
  const initial=await load(entry);
  assert.equal(initial.turns,244);assert.equal(initial.room,bank);
  const slots=new Map();
  function check(s,dropped){
    assert.equal(s.score,31);assert.equal(s.desertClock.seconds,4*3600+58*60+45+(s.turns-165)*15);
    assert.ok(s.roadrunner.visible);assert.equal(s.roadrunner.birdRoom,s.room);
    const bird=s.objects.find(o=>o.id==='companion:roadrunner');
    const items=s.objects.filter(o=>o.itemId);
    records.push({room:s.room,turn:s.turns,player:at(s.player),bird:at(bird),
      cargo:Object.fromEntries(items.map(o=>[o.itemId,at(o)]))});
    for(const [id] of cargo){
      const o=items.find(o=>o.itemId===id);
      assert.equal(s.inventory.includes(id),!dropped.includes(id),id);
      assert.equal(Boolean(o),dropped.includes(id),id);
      if(!o)continue;
      if(!slots.has(id))slots.set(id,at(o));
      assert.deepEqual(at(o),slots.get(id),id+' 移位');
      assert.ok(Math.hypot(o.x-bird.x,o.y-bird.y)>13,id+' 落在走鹃身上');
    }
  }
  async function save(name,dropped=[]){
    const saved=await checkpoint(name);
    for(const [id] of cargo)assert.equal(saved.itemLoc[id],dropped.includes(id)?hill:'inventory');
    await shot(name);check(await state(),dropped);
  }
  async function readGround(){
    return page.locator('canvas').evaluate(async(canvas,points)=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const scale=canvas.width/480,c=canvas.getContext('2d');
      return points.map(([id,[x,y]])=>[id,Array.from(c.getImageData((x-8)*scale,(y-13)*scale,16*scale,14*scale).data)]);
    },[...slots]);
  }
  async function run(dir,to,x,y,cost){
    await tick(550);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(x,y);
    const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'路标 '+dir);
    const marker=near.routeMarker;
    await shot('towards-'+dir);
    const {s}=await perform('run '+dir,async()=>{
      const box=await page.locator('canvas').boundingBox();
      const x=box.x+(marker.left+marker.width/2)*box.width/480;
      const y=box.y+(marker.top+marker.height/2)*box.height/288;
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
    },{to,delta:cost});
    check(s,[]);return s;
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  const press=button=>touch?button.tap():button.click();
  async function select([id,label]){
    if((await state()).heldItem!==id){
      await bag();const button=page.getByRole('button',{name:label,exact:true});
      await press(button);
    }
    assert.equal((await state()).heldItem,id);await bag();
  }
  async function strap(wear){
    await select(cargo[0]);
    const button=page.getByRole('button',{name:wear?'挂上望远镜':'摘下望远镜',exact:true});
    const {s,lines}=await perform(wear?'wear binoculars':'remove binoculars',()=>press(button),{to:hill,delta:1});
    assert.match(lines.join(''),wear?/挂在了脖子上/:/摘下了望远镜/);
    check(s,[]);
    const saved=await checkpoint(wear?'worn-on-slope':'carried-on-slope');
    assert.equal(saved.itemLoc.binoculars,wear?'worn':'inventory');
  }
  async function drop(item,tag){
    await select(item);
    const [id,,noun]=item;
    const {s}=await perform('drop '+noun,()=>click('#inventory-drop'),{to:hill,delta:1});
    assert.deepEqual(at(s.player),[73,195]);await shot(tag+'-dropped-'+id);
    return s;
  }
  async function dropThree(tag){
    slots.clear();
    const dropped=[];
    for(const item of cargo){
      dropped.push(item[0]);check(await drop(item,tag),dropped);
    }
    return dropped;
  }
  async function pressTarget(o,spot){
    if(touch)return point(...(spot??[o.pointerShape.x,o.pointerShape.y]));
    for(let i=0;i<80;i++){
      const s=await state();
      if(s.nearby===o.label)return page.keyboard.press('f');
      assert.equal(s.mode,'exploring');
      const dx=o.x-s.player.x,dy=o.y-s.player.y;
      const key=Math.abs(dx)>Math.abs(dy)?dx>0?'d':'a':dy>0?'s':'w';
      await page.keyboard.down(key);
      try{await tick(Math.hypot(dx,dy)>14?32:12);}finally{await page.keyboard.up(key);}
    }
    assert.fail('无法靠近 '+o.id);
  }
  async function recover(dropped){
    for(const [id,,noun] of cargo){
      for(const verb of ['examine','take']){
        const o=(await state()).objects.find(o=>o.itemId===id);assert.ok(o);
        const {s}=await perform(verb+' '+noun,()=>pressTarget(o),
          {to:hill,delta:1,screenshot:verb+'-'+id});
        if(verb==='take')dropped.splice(dropped.indexOf(id),1);
        check(s,dropped);
      }
    }
  }
  const arrival=await run('e',hill,422,156,10);
  assert.equal(arrival.turns,254);assert.deepEqual(at(arrival.player),[73,195]);
  await save('slope-entry');
  await strap(true);await strap(false);
  const dropped=await dropThree('after-strap');
  await save('after-strap-pack',dropped);
  const full=new Map(await readGround());
  await recover(dropped);
  await save('picked-one-by-one');
  await run('nw',bank,74,190,20);await save('returned-from-northwest');

  await load(file('slope-entry'));
  // Compare the same part of the ground, with the traveller and bird at rest.
  for(const [id,empty] of await readGround()){
    const data=full.get(id);let changed=0;
    for(let i=0;i<empty.length;i+=4){
      if(Math.abs(empty[i]-data[i])+Math.abs(empty[i+1]-data[i+1])+Math.abs(empty[i+2]-data[i+2])>75)changed++;
    }
    records.push({id,changed,total:empty.length/4,at:slots.get(id)});
    assert.ok(changed>empty.length/160,id+' 在触点处未绘制');
  }
  const all=await dropThree('direct');
  await save('pack-on-slope',all);
  for(const command of ['look down','take all']){
    const o=(await state()).objects.find(o=>o.actions?.some(a=>a.command===command));assert.ok(o,command);
    const {s,lines}=await perform(command,()=>pressTarget(o,[153,223]),{to:hill,delta:1,screenshot:command.replace(' ','-')});
    if(command==='look down'){
      for(const label of ['木片','纸鸟','望远镜','走鹃'])assert.ok(lines.join('').includes(label),label);
    }else all.length=0;
    check(s,all);
  }
  await save('all-recovered');
  await run('n',bank,181,189,20);await save('returned-from-north');
}
