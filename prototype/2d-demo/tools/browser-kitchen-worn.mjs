import assert from 'node:assert/strict';

const room='kitchen',hall='hallway',labels={watch:'手表',shroud:'裹尸布',bandage:'绷带'};
const worn={watch:'worn',shroud:'worn',bandage:'inventory'};

export async function playKitchenWorn({page,touch,entry,load,checkpoint,perform,point,until,
  click,press,state,tick,shot,records,menu,clockShortcut,watch}){
  let pack,locations,ground;
  function check(s,turn,to=room){
    assert.equal(s.room,to);assert.equal(s.turns,turn);assert.equal(s.score,35);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-201)*15);
    assert.ok(s.roadrunner.visible);assert.ok(s.flags.includes('hallway_outer_door_open'));
    assert.deepEqual([...s.inventory].sort(),pack.filter(id=>locations[id]!==room));
    for(const [id,place] of Object.entries(locations)){
      const items=s.objects.filter(o=>o.itemId===id);
      assert.equal(items.length,Number(place===room&&to===room),id);
      if(!items.length)continue;
      const {x,y,pointerShape:a}=items[0],b=s.objects.find(o=>o.id==='companion:roadrunner').pointerShape;
      ground[id]??=[x,y];assert.deepEqual([x,y],ground[id]);
      assert.ok(Math.hypot((a.x-b.x)/(a.rx+b.rx),(a.y-b.y)/(a.ry+b.ry))>=1,id+' 不应与走鹃重叠');
    }
  }
  async function start(){
    const saved=await load(entry),s=await state();
    locations={...worn};pack=[...s.inventory].sort();ground={};
    for(const [id,place] of Object.entries(worn))assert.equal(saved.itemLoc[id],place);
    check(s,309);
  }
  async function save(name,turn,to=room){
    const saved=await checkpoint(name);
    for(const [id,place] of Object.entries(locations))assert.equal(saved.itemLoc[id],place,name+' '+id);
    check(await state(),turn,to);await shot(name);
  }
  async function act(command,trigger,caption,changes={},to=room){
    const before=await state();await tick(500);
    const {s,lines}=await perform(command,trigger,{to,delta:1});
    Object.assign(locations,changes);
    check(s,before.turns+1,to);assert.match(lines.join(''),caption);
    return s;
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function select(id){
    if((await state()).heldItem===id)return;
    await bag();await press(page.getByRole('button',{name:labels[id],exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  async function dress(id,verb='wear'){
    const selector=id==='watch'?'#inventory-watch-'+verb:'#inventory-wear-'+id;
    const command=verb==='pocket'?'put watch in pocket':verb+' '+id;
    const place=verb==='wear'?'worn':verb==='pocket'?'pocket':'inventory';
    await select(id);await bag();await shot('bag-'+id+'-'+verb);
    await act(command,()=>click(selector),new RegExp(labels[id]),{[id]:place});
  }
  async function pipe(id,caption,place){
    await select(id);
    const noun={watch:'wristwatch',shroud:'burial shroud',bandage:'bandage'}[id];
    const command='put '+noun+' in stove pipes',name=id+'-'+locations[id];
    const s=await act(command,async()=>{
      if(touch)await point(128,72);
      else{
        await point(117,105);
        const near=await until(s=>!s.navigation.path.length,'靠近炉管');
        assert.match(near.nearby,/炉管/);await page.keyboard.press('f');
      }
      await until(s=>s.lastCommand===command&&s.mode==='dialogue',command);
      await tick(300);await shot(name+'-pipes');
    },caption,{[id]:place});
    if(place===room){
      assert.notEqual(s.heldItem,id);
      await tick(900);await shot(name+'-landed');
      records.push({name,at:ground[id],bird:s.objects.find(o=>o.id==='companion:roadrunner').drawAt});
    }
  }
  async function pickup(id){
    const item=(await state()).objects.find(o=>o.itemId===id);
    await act('take '+id,async()=>{
      if(touch)return point(item.pointerShape.x,item.pointerShape.y);
      const {x,y}=item;
      const {player}=await state();
      if(Math.hypot(x-player.x,y-player.y)>25){
        await point(x,y+25);await until(s=>!s.navigation.path.length,'走到'+labels[id]+'附近');
      }
      const here=(await state()).player,dx=x-here.x,dy=y-here.y;
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await until(s=>s.nearby===labels[id],'转向'+labels[id]);}
      finally{await page.keyboard.up(key);}
      await page.keyboard.press('f');
    },new RegExp(labels[id]),{[id]:'inventory'});
  }
  async function time(name,pattern){
    const s=await state();
    if(!pattern)await watch(s.desertClock.seconds,name);
    else{
      const {lines}=await perform('time',()=>clockShortcut(),{delta:0,screenshot:name});
      assert.match(lines.join(''),pattern);assert.doesNotMatch(lines.join(''),/\d+:\d+:\d+/);
    }
    check(await state(),s.turns,s.room);
  }
  // 相同门口站位下比较地板。只检查热区和拾取逻辑会漏掉未绘制的手表。
  async function patch([x,y]){
    return page.locator('canvas').evaluate(async(canvas,[x,y])=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const scale=canvas.width/480;
      const pixels=canvas.getContext('2d').getImageData((x-10)*scale,(y-13)*scale,20*scale,16*scale);
      return Array.from(pixels.data);
    },[x,y]);
  }

  await start();
  await pipe('watch',/摘.*滑.*脚/,room);
  const at=ground.watch,landed=await patch(at);
  await save('watch-on-kitchen-floor',310);
  const restored=await patch(at);
  await time('floor-time');
  await act('w',()=>point(39,178),/走廊/,{},hall);await save('hall-without-watch',311,hall);
  await time('watch-in-another-room',/看不到.*钟/);
  await act('e',()=>point(320,160),/炉管/);await save('returned-to-watch',312);
  const withWatch=await patch(at);
  await time('floor-time-again');await pickup('watch');await save('watch-picked-up',313);
  await dress('watch');await save('watch-back-on',314);await time('worn-again');

  await start();
  const empty=await patch(at);
  for(const [stage,image] of Object.entries({landed,restored,returned:withWatch})){
    assert.equal(empty.length,image.length);
    let changed=0;
    for(let i=0;i<empty.length;i+=4){
      if(Math.max(...[0,1,2].map(c=>Math.abs(empty[i+c]-image[i+c])))>36)changed++;
    }
    records.push({stage,floorWatch:at,changed,pixels:empty.length/4});
    assert.ok(changed>empty.length/400,'手表落在地上后触点附近应当有可见的手表 '+stage);
  }
  await pipe('shroud',/脱.*窄/,'inventory');await save('shroud-off',310);
  await dress('shroud');await dress('bandage');await save('both-worn',312);
  await pipe('bandage',/(解|拆|取|摘|脱).*滑.*脚/,room);await save('bandage-off',313);
  await pickup('bandage');await save('bandage-returned',314);

  await start();await dress('watch','remove');await dress('watch','pocket');
  await save('watch-in-pocket',311);await pipe('watch',/口袋/,'pocket');
  await save('watch-still-pocketed',312);await time('pocket-time',/口袋/);
  await dress('watch','take');await dress('watch');await save('watch-from-pocket',314);
}
