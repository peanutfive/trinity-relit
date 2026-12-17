import assert from 'node:assert/strict';

const hill='southern_foothills',dirt='southern_dirt_road',fork='tower_far_south_highway';
const shed='tower_roadside_shed',highway='tower_south_highway',key='key_padlock';
const feet=o=>o.drawAt??[o.x,o.y];
export async function playShedReturn({page,touch,entry,bank,load,checkpoint,point,until,state,tick,
  shot,records,click,press,perform,menu,finishEnding,watch,road}){
  async function save(name,turn,where){
    const before=await state(),data=await checkpoint(name),s=await state();
    assert.equal(data.turns,turn);assert.equal(data.score,where?where===shed?37:38:31);
    assert.equal(data.itemLoc.binoculars,'inventory');assert.equal(data.itemLoc[key],where);
    assert.equal(data.itemLoc.splinter,'underwater');
    assert.deepEqual(feet(before.player),feet(s.player));assert.ok(s.roadrunner.visible);
    const seconds=19740+(turn-286)*15;
    records.push({name,where,turn,room:s.room,seconds:s.desertClock.seconds,feet:feet(s.player)});
    await shot(name);assert.equal(s.desertClock.seconds,seconds);await watch(seconds);
  }
  async function run(dir,at,to,delta,ending){
    const before=await state();await tick(560);
    if(before.routeMarker?.exit?.dir!==dir)await point(...at);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'靠近 '+before.room+' '+dir);
    const {s}=await perform('run '+dir,async()=>{
      const x=m.left+m.width/2,y=m.top+m.height/2;
      if(!touch){
        await page.keyboard.down('Shift');
        try{await point(x,y);}finally{await page.keyboard.up('Shift');}
        return;
      }
      const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
        await page.waitForTimeout(620);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await cdp.detach();}
    });
    if(!ending){assert.equal(s.room,to);assert.equal(s.turns-before.turns,delta);return;}
    assert.equal(s.mode,'ending');assert.equal(s.turns,289);assert.equal(s.room,to);
    assert.ok(s.flags.includes('desert_time_terminal_river'));
    await finishEnding(s,before,ending);
    await save(ending+'-restored',before.turns,'inventory');
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function equip(name){
    await bag();await press(page.getByRole('button',{name,exact:true}));
  }
  async function panelClear(name){
    const s=await state();
    const [canvas,panel]=await Promise.all(['canvas','#dialogue'].map(selector=>page.locator(selector).boundingBox()));
    const top=(panel.y-canvas.y)*288/canvas.height,bottom=top+panel.height*288/canvas.height;
    const actor=s.objects.find(o=>o.kind==='companion_bird');
    records.push({name,top,bottom,player:feet(s.player),bird:feet(actor)});
    await shot(name);
    for(const [body,height] of [[s.player,44],[actor,19]]){
      const y=feet(body)[1];
      assert.ok(top>y||bottom<y-height,name+' 面板遮挡角色');
    }
  }
  async function pocket(put){
    const name=put?'highway-pocketed':'highway-retrieved',selector='#inventory-key_padlock-pocket';
    await equip('钢钥匙');
    const before=await state();
    if(touch){await menu();await click('#tab-controls');await click('#menu-map');}
    else await page.keyboard.press('m');
    await until(s=>s.mode==='map','查看持钥匙的公路位置');await shot(name+'-map');
    if(touch)await click('.chapter-map-close');
    else{
      await page.keyboard.press('f');assert.equal((await state()).mode,'map');
      await page.keyboard.press('m');
    }
    const back=await state();
    assert.equal(back.heldItem,key);assert.equal(back.turns,before.turns);assert.deepEqual(back.inventory,before.inventory);
    await bag();assert.match(await page.locator(selector).innerText(),put?/收进口袋/:/从口袋取出/);
    await panelClear(name+'-bag');
    const command=put?'put steel key in pocket':'take steel key from pocket';
    const {lines}=await perform(command,async()=>{
      if(touch)await click(selector);
      else{
        for(let i=0;i<16;i++){
          await page.keyboard.press('Tab');
          if(await page.locator(selector+':focus').isVisible())break;
        }
        assert.ok(await page.locator(selector+':focus').isVisible(),'未能聚焦钢钥匙口袋按钮');
        await page.keyboard.press('f');
      }
      await until(s=>s.mode==='dialogue'&&s.lastCommand===command,'钢钥匙物位反馈');
      await panelClear(name+'-response');
    },{delta:1,to:highway});
    assert.match(lines.join(''),/口袋/);
    await save(name,put?283:284,put?'pocket':'inventory');
  }
  async function retrieve(name,turn){
    await equip('望远镜');
    if(touch)await point(404,120);
    else{
      await point(370,157);await until(s=>!s.navigation.path.length&&s.nearby==='覆土掩体','看掩体');
      await page.keyboard.press('f');
    }
    let s=await until(v=>v.mode==='dialogue','认出钢钥匙');
    assert.equal(s.lastCommand,'look at shelter through binoculars');assert.equal(s.score,34);
    const lines=[];
    while(s.mode==='dialogue'){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      await click('#next');s=await state();
    }
    records.push({name,lines,turn:s.turns,score:s.score});assert.match(lines.join(''),/钢钥匙/);
    await perform('ask roadrunner for key',()=>click('#shed-key-ask'),{to:shed,delta:0});
    await save(name+'-delivered',turn+1,shed);
    const item=(await state()).objects.find(o=>o.itemId===key);
    await perform('take steel key',async()=>{
      if(touch)return point(...feet(item));
      await page.keyboard.down('a');
      try{await until(v=>v.nearby===item.label,'靠近钥匙');}finally{await page.keyboard.up('a');}
      await page.keyboard.press('f');
    },{to:shed,delta:1});
    await save(name+'-key-in-hand',turn+2,'inventory');
  }
  async function south(name,turn){
    await run('s',[237,240],dirt,20);await save(name+'-dirt',turn+20);
    await road('nw',fork,{to:fork,delta:1});await save(name+'-junction',turn+21);
    await run('s',[236,240],shed,10);await save(name+'-shed',turn+31);
    await retrieve(name,turn+31);
  }
  await load(entry);await south('early',229);
  await run('n',[215,151],fork,10);await save('junction-with-key',272,'inventory');
  await run('n',[240,142],highway,10);await save('highway-with-key',282,'inventory');
  await run('n',[154,147],highway,null,'highway');
  await pocket(true);await pocket(false);
  await run('n',[154,147],highway,null,'pocket');

  await load(bank);await run('sw',[121,226],hill,10);
  await save('bank-hill',247);await south('bank',247);
  await run('n',[215,151],fork,null,'bank');
}
