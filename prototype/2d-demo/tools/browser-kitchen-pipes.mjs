import assert from 'node:assert/strict';

const room='kitchen',hall='hallway',cloth='bandage',wood='splinter';
const floorCloth=s=>s.objects.find(o=>o.itemId===cloth);
const upper=[107,45],lower=[128,72];

export async function playKitchenPipes({page,touch,entry,first,late,load,checkpoint,perform,
  point,until,click,press,state,tick,shot,records,menu,finishEnding}){
  let pack,origin,ground;
  function check(s,turns,carried=true,to=room){
    assert.equal(s.room,to);assert.equal(s.turns,turns);assert.equal(s.score,origin===201?35:31);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-origin)*15);
    assert.equal(s.roadrunner.visible,true);assert.ok(s.flags.includes('hallway_outer_door_open'));
    assert.deepEqual(s.inventory.filter(id=>id!==cloth).sort(),pack);
    assert.equal(s.inventory.includes(cloth),carried);
    const item=floorCloth(s);
    assert.equal(!!item,!carried&&to===room);
    if(item){
      ground??=[item.x,item.y];assert.deepEqual([item.x,item.y],ground);
      const a=item.pointerShape,b=s.objects.find(o=>o.id==='companion:roadrunner').pointerShape;
      assert.ok(Math.hypot((a.x-b.x)/(a.rx+b.rx),(a.y-b.y)/(a.ry+b.ry))>=1,
        '绷带与走鹃的触点重叠 '+JSON.stringify([a,b]));
    }
  }
  async function start(file,turns){
    const saved=await load(file),s=await state();
    origin=saved.counters.desert_clock_arrival_turn;
    assert.equal(origin,file===late?212:201);assert.equal(s.inventory.includes(wood),file!==late);
    pack=s.inventory.filter(id=>id!==cloth).sort();
    check(s,turns,true,file===entry?'icehouse':room);records.push({file,turns,origin});
  }
  async function save(name,turns,carried=true){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.bandage,carried?'inventory':room);
    assert.equal(saved.itemLoc.splinter,origin===201?'inventory':'japan_sandpile');
    check(await state(),turns,carried);await shot(name);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('键盘无法选中 '+selector);
  }
  async function target(tap){
    if(touch)return point(...tap);
    // 兼顾旧存档靠近点与当前触摸导航停靠点。
    await point(117,tap===upper?97:105);
    const near=await until(s=>!s.navigation.path.length,'走到炉管边');
    assert.match(near.nearby,/炉管/);await page.keyboard.press('f');
  }
  async function act(command,trigger,caption,{to=room,carried=true,screenshot}={}){
    const before=await state();await tick(550);
    const {s,lines}=await perform(command,trigger,{to,delta:1,screenshot});
    check(s,before.turns+1,carried,to);
    if(caption)assert.match(lines.join(''),caption);
    return s;
  }
  async function examine(tap,id,command,caption){
    const before=await state(),lines=[];
    await target(tap);
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,'查看炉管');
    check(s,before.turns+1);assert.equal(s.lastCommand,'examine stove pipes');
    for(let i=0;i<12;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    for(const key of ['pipes-under','pipes-behind','pipes-listen'])assert.ok(buttons.includes(key),key);
    records.push({command:s.lastCommand,turns:s.turns,lines,buttons,tap,player:s.player});
    await shot(id+'-choices');assert.match(lines.join(''),/炉管里/);
    await act(command,()=>choose('#'+id),caption,{screenshot:id});
  }
  async function equip(id){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:id===cloth?'绷带':'木片',exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  async function insert(tap,name){
    ground=null;await equip(cloth);
    const command='put bandage in stove pipes';
    const s=await act(command,async()=>{
      await target(tap);
      await until(v=>v.lastCommand===command&&v.mode==='dialogue','绷带沿炉管滑下');
      await tick(380);await shot(name+'-slide');
    },/滑.*脚/,{carried:false});
    assert.notEqual(s.heldItem,cloth);
    records.push({name,ground,player:s.player,bird:s.objects.find(o=>o.id==='companion:roadrunner').drawAt});
    await tick(900);await shot(name);
  }
  async function pickup(){
    const item=floorCloth(await state());
    await act('take bandage',async()=>{
      if(touch)return point(item.pointerShape.x,item.pointerShape.y);
      const {x,y}=item;
      const {player}=await state();
      if(Math.hypot(x-player.x,y-player.y)>25){
        await point(x,y+25);
        await until(s=>!s.navigation.path.length,'走到绷带附近');
      }
      const here=(await state()).player,dx=x-here.x,dy=y-here.y;
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await until(s=>s.nearby==='绷带','朝绷带移动到能拾取的位置');}
      finally{await page.keyboard.up(key);}
      await page.keyboard.press('f');
    },/绷带/);
  }
  async function returnToCloth(){
    await act('w',()=>point(39,178),null,{to:hall,carried:false});
    await act('e',()=>point(320,160),null,{carried:false});
  }
  const fixed=()=>act('take stove pipes',()=>target(lower),/固定.*墙/);

  await start(entry,307);
  await act('e',()=>point(375,130),/爬上楼梯/,{to:hall});
  await act('e',()=>point(320,160));await save('kitchen-before-pipes',309);
  await examine(upper,'pipes-under','look under stove pipes',/炉管.*(下|底)/);await fixed();
  await start(first,309);await examine(lower,'pipes-behind','look behind stove pipes',/炉管.*后/);
  await equip(wood);
  await act('put splinter in stove pipes',()=>target(upper),/窄/,{screenshot:'wood-too-wide'});
  await save('wood-still-carried',312);
  await insert(lower,'cloth-fallen');await save('cloth-at-pipes',313,false);
  await returnToCloth();await save('returned-to-cloth',315,false);
  await pickup();await save('kitchen-cloth-recovered',316);

  await start(late,327);await examine(upper,'pipes-listen','listen to stove pipes',/没有发出声响|没有动静/);
  await fixed();await insert(upper,'cloth-at-feet');await pickup();
  await insert(lower,'cloth-again');await returnToCloth();
  await pickup();await save('last-kitchen',336);
  const last=await state(),{s,lines}=await perform('take stove pipes',()=>target(upper),{delta:0,to:room});
  assert.equal(s.mode,'ending');assert.match(lines.join(''),/窗/);
  await finishEnding(s,last,'last-kitchen');
}
