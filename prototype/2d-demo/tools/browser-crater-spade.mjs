import assert from 'node:assert/strict';

const crater='shallow_crater',ranch='nw_ranch',spade='spade';
const dig='dig in crater with spade';
const floorItems=s=>s.objects.filter(o=>o.itemId===spade);

export async function playCraterSpade({page,touch,entry,load,checkpoint,perform,road,point,
  until,click,press,state,tick,shot,records,menu,finishEnding,late,left}){
  let pack,ground;
  function check(s,turns,carried,room=crater){
    assert.equal(s.room,room);assert.equal(s.turns,turns);assert.equal(s.score,31);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
    assert.deepEqual([...s.inventory].sort(),carried?pack:pack.filter(item=>item!==spade));
    assert.equal(floorItems(s).length,Number(!carried&&room===crater));
    if(!carried&&room===crater){
      const item=floorItems(s)[0],at=item.drawAt??[item.x,item.y];
      ground??=at;assert.deepEqual(at,ground);
    }
  }
  async function start(file,turns){
    const saved=await load(file);assert.equal(saved.itemLoc.spade,'inventory');
    const s=await state();pack=[...s.inventory].sort();
    assert.ok(pack.includes(spade));check(s,turns,true);
    records.push({file,turns,player:s.player,nearby:s.nearby});
  }
  async function save(name,turns,carried,room=crater){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.spade,carried?'inventory':crater);
    check(await state(),turns,carried,room);await shot(name);
  }
  async function shortcut(key,button){
    if(!touch)return page.keyboard.press(key);
    await menu();await click('#tab-controls');await click(button);
  }
  async function hold(){
    const before=await state();
    if(before.heldItem===spade)return;
    await shortcut('i','#menu-bag');
    await press(page.getByRole('button',{name:'铲子',exact:true}));
    const s=await state();assert.equal(s.heldItem,spade);
    check(s,before.turns,true);
  }
  const target=()=>touch?point(165,117):page.keyboard.press('f');
  async function tryDig(turns){
    await hold();await shot('spade-ready-'+turns);
    const {s,lines}=await perform(dig,target,{delta:1,to:crater,screenshot:'dig-'+turns});
    assert.match(lines.join(''),/这么做没有用处/);
    assert.doesNotMatch(lines.join(''),/烧焦的碎石/);
    check(s,turns,true);
  }
  async function checkGroundView(turns){
    await until(s=>s.mode==='dialogue'&&s.lastCommand==='look down','查看地面');
    const [s,canvas,panel]=await Promise.all([state(),page.locator('canvas').boundingBox(),
      page.locator('#dialogue').boundingBox()]);
    const bird=s.objects.find(o=>o.id==='companion:roadrunner');
    const targets=[['走鹃',bird.x,bird.y-7],...floorItems(s).map(o=>['铲子',o.x,o.y-3])];
    records.push({turns,canvas,panel,targets});
    for(const [name,x,y] of targets){
      const px=canvas.x+x*canvas.width/480,py=canvas.y+y*canvas.height/288;
      assert.ok(px<panel.x||px>panel.x+panel.width||py<panel.y||py>panel.y+panel.height,
        '低头查看时对话框挡住了'+name);
    }
  }
  async function chooseGround(){
    if(touch)return click('#crater-ground');
    for(let i=0;i<4;i++){
      await page.keyboard.press('Tab');
      if(await page.locator('#crater-ground:focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('环顾后无法聚焦地面');
  }
  async function lookDown(turns,carried){
    await shortcut('l','#menu-look');
    let s=await until(v=>v.mode==='dialogue'&&v.lastCommand==='look','环顾浅坑');
    check(s,turns-1,carried);
    const lines=[];
    for(let i=0;i<18;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    assert.ok(await page.locator('#crater-ground').isVisible());
    await shot('ground-choice-'+turns);records.push({command:'look',turns:s.turns,lines});
    const result=await perform('look down',async()=>{
      await chooseGround();await checkGroundView(turns);
    },{to:crater,delta:1,screenshot:'ground-'+turns});
    check(result.s,turns,carried);
    assert.match(result.lines.join(''),/走鹃/);
    assert.equal(result.lines.join('').includes('铲子'),!carried);
  }
  await start(entry,264);await tryDig(265);
  await hold();await shortcut('i','#menu-bag');
  const dropped=await perform('drop spade',()=>click('#inventory-drop'),{delta:1,to:crater});
  check(dropped.s,266,false);
  assert.notEqual(dropped.s.heldItem,spade);
  assert.ok(Math.abs(ground[0]-dropped.s.player.x)>=17,'铲子应在角色侧面露出');
  records.push({ground,player:dropped.s.player});await shot('spade-on-road');
  await lookDown(268,false);await save('crater-spade-left',268,false);
  await road('se',ranch,{delta:20,to:ranch});await save('ranch-without-spade',288,false,ranch);
  await road('nw',crater,{delta:20,to:crater});await save('returned-to-spade',308,false);
  const taken=await perform('take spade',()=>point(...ground),{delta:1,to:crater,screenshot:'retake'});
  check(taken.s,309,true);
  await lookDown(311,true);await save('crater-spade-recovered',311,true);

  // Replay the actual drop from the inventory to check both ends of the
  // sprite and the keyboard prompt beside the overlapping crater hotspot.
  for(const offset of [-10,10]){
    await load(left);check(await state(),268,false);
    const {s}=await perform('take spade',()=>point(ground[0]+offset,ground[1]-3),{delta:1,to:crater});
    check(s,269,true);
  }
  if(!touch){
    await load(left);check(await state(),268,false);
    const key=ground[0]>(await state()).player.x?'d':'a';
    await page.keyboard.down(key);
    try{await until(s=>s.nearby==='铲子','接近地面铲子');}
    finally{await page.keyboard.up(key);}
    await shot('spade-keyboard');
    const {s}=await perform('take spade',()=>page.keyboard.press('f'),{delta:1,to:crater});
    check(s,269,true);
  }

  await start(late,335);await tryDig(336);await save('spade-before-deadline',336,true);
  await hold();
  const before=await state(),ending=await perform(dig,target,{delta:0,to:crater});
  assert.equal(ending.s.mode,'ending');
  assert.ok(ending.s.flags.includes('desert_time_terminal_river'));
  await finishEnding(ending.s,before,'spade-deadline');
  check(await state(),336,true);
}
