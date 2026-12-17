import assert from 'node:assert/strict';

const gifts={ruby:'红宝石',bandage:'绷带'},base='base_of_tower';
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
const actor=s=>s.narrative.groundActors.find(o=>o.id==='companion:arrival');
export async function playTowerGesture({page,touch,entry,load,point,until,state,shot,records,
  checkpoint,perform,watch,menu,click,press,finishEnding}){
  async function approach(){
    const s=await state(),b=bird(s);
    if(touch)return point(b.pointerShape.x,b.pointerShape.y);
    if(s.nearby!=='走鹃'){
      const key=s.player.x<b.x?'d':'a';
      await page.keyboard.down(key);
      try{await until(s=>s.nearby==='走鹃','靠近走鹃');}finally{await page.keyboard.up(key);}
    }
    await page.keyboard.press('f');
  }
  function check(s,turn){
    assert.equal(s.turns,turn);assert.equal(s.room,base);assert.equal(s.score,30);
    assert.equal(s.desertClock.seconds,19740+15*(turn-286));
    assert.ok(bird(s)&&!bird(s).visualOptions.beakItem);
    for(const id of Object.keys(gifts)){
      assert.ok(s.inventory.includes(id));assert.ok(!s.objects.some(o=>o.itemId===id));
    }
  }
  async function feedback(command,turn,name){
    let s=await until(s=>s.mode==='dialogue',command);
    check(s,turn);assert.equal(s.lastCommand,command);
    const lines=[s.dialogue.text];
    while(s.dialogue.page<s.dialogue.total){
      await click('#next');s=await state();lines.push(s.dialogue.text);
    }
    const buttons=await page.locator('#choices button').evaluateAll(bs=>bs.map(b=>b.id));
    records.push({command,turn,lines,buttons});await shot(name);
    if(!command.startsWith('show ')&&command.endsWith('roadrunner'))
      for(const id of ['bird-call','bird-pet','bird-listen'])assert.ok(buttons.includes(id),id);
    return lines.join('');
  }
  async function pose(name,test){
    const s=await until(s=>actor(s)&&test(actor(s).visualOptions,s.narrative.groundActors),name);
    const {x,y,visualOptions}=actor(s),item=s.narrative.groundActors.find(o=>o.itemId);
    records.push({name,x,y,visualOptions,item,player:[s.player.x,s.player.y]});await shot(name);
    if(item){
      assert.ok(Math.hypot(item.x-60,item.y-130)<2,'塔脚披肩站姿手掌位置');
      assert.ok(!visualOptions.beakItem);
    }
  }
  async function save(name,turn){
    await click('#next');await until(s=>s.mode==='exploring','收起对白');
    const data=await checkpoint(name);
    for(const id of Object.keys(gifts))assert.equal(data.itemLoc[id],'inventory');
    check(await state(),turn);await watch(19740+15*(turn-286));
  }
  await load(entry);await approach();
  await feedback('examine roadrunner',287,'bird-actions');
  for(const [name,reply] of [['first',/叽喳/],['second',/咯咯/]]){
    await click('#bird-call');await pose(name+'-call',o=>o.gape>.55);
    assert.match(await feedback('call roadrunner',287,name+'-reply'),reply);
  }
  await click('#bird-pet');await pose('pet',o=>o.pose==='gesture'&&Math.abs(o.headTilt)>.07);
  assert.match(await feedback('pet roadrunner',288,'pet-reply'),/蹭/);
  await click('#bird-listen');
  assert.match(await feedback('listen to roadrunner',289,'listen-reply'),/不吭|无声|没有发出/);
  await save('after-greeting',289);
  const last=await state(),end=await perform('examine roadrunner',approach,{delta:0});
  assert.ok(end.s.flags.includes('desert_time_terminal_river'));
  await finishEnding(end.s,last,'greeting');check(await state(),289);

  async function hold(id){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:gifts[id],exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  for(const id of Object.keys(gifts)){
    await load(entry);await hold(id);await click('#held-item');
    await feedback('examine '+id,287,id+'-held');
    await click('#bird-show-'+id);
    await pose('show-'+id,(o,actors)=>actors.some(a=>a.itemId===id)&&Math.abs(o.headTilt)>.08);
    const text=await feedback('show '+id+' to roadrunner',288,id+'-reply');
    assert.match(text,id==='ruby'?/点.*头/:/兴趣/);assert.match(text,/短促/);
    assert.equal((await state()).heldItem,id);
    await save('still-holding-'+id,288);await hold(id);
    const {s}=await perform('give '+id+' to roadrunner',approach,{delta:1,to:base});
    assert.equal(bird(s).visualOptions.beakItem,id);assert.equal(s.turns,289);assert.equal(s.score,30);
    await shot('gave-'+id);
  }
}
