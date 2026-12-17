import assert from 'node:assert/strict';

const room='base_of_tower',beak='roadrunner_beak',hand='inventory';
const gifts={ruby:'红宝石',bandage:'绷带'};
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
const feet=o=>o.drawAt??[o.x,o.y];

export async function playTowerHandoff({page,touch,entry,load,point,until,state,tick,shot,records,
  checkpoint,perform,watch,menu,click,press}){
  function check(s,id,where,turn,other=hand){
    assert.equal(s.room,room);assert.equal(s.score,30);assert.equal(s.turns,turn);
    assert.equal(s.desertClock.seconds,19740+15*(turn-286));
    assert.ok(s.roadrunner.visible&&!s.roadrunner.rubyOnBox);
    assert.equal(s.objects.filter(o=>o.kind==='companion_bird').length,1);
    for(const key of Object.keys(gifts)){
      const target=id===key?where:other;
      assert.equal(s.inventory.filter(v=>v===key).length,Number(target===hand));
      assert.equal(bird(s).visualOptions.beakItem===key,target===beak);
      assert.equal(s.objects.filter(o=>o.itemId===key).length,Number(target===room));
    }
    if(where!==room)return null;
    return feet(s.objects.find(o=>o.itemId===id));
  }
  async function save(name,id,where,turn,other=hand){
    const before=await state(),at=check(before,id,where,turn,other);
    const data=await checkpoint(name),after=await state();
    for(const key of Object.keys(gifts))assert.equal(data.itemLoc[key],key===id?where:other);
    assert.deepEqual(check(after,id,where,turn,other),at);
    assert.deepEqual(feet(bird(after)),feet(bird(before)));
    const player=feet(after.player),runner=feet(bird(after));
    records.push({name,player,runner,at,where,id});await shot(name);
    if(at){
      assert.ok(Math.abs(at[0]-player[0])>=14||at[1]>player[1]+5,'物品被主角遮挡');
      assert.ok(Math.hypot(at[0]-runner[0],at[1]-runner[1])>=8,'鸟身压住掉落物');
    }
  }
  async function interact(){
    if(touch){const p=bird(await state()).pointerShape;return point(p.x,p.y);}
    for(let i=0;i<20;i++){
      const s=await state();
      if(s.nearby==='走鹃')return page.keyboard.press('f');
      const key=s.player.x<bird(s).x?'d':'a';
      await page.keyboard.down(key);
      try{await tick(18);}finally{await page.keyboard.up(key);}
    }
    assert.fail('走不到走鹃身旁');
  }
  async function animate(name,id){
    const s=await until(v=>v.narrative.currentEvent==='companion_exchange'&&
      v.narrative.groundActors.some(o=>o.id==='companion:exchange-'+id),name);
    const actor=s.narrative.groundActors.find(o=>o.id==='companion:arrival');
    const item=s.narrative.groundActors.find(o=>o.itemId===id);
    assert.equal(s.dialogue,null);assert.notEqual(actor.visualOptions.beakItem,id);
    records.push({name,t:s.narrative.elapsed,actor:feet(actor),item:feet(item),player:feet(s.player)});
    await shot(name);
    for(const o of [actor,item,s.player])assert.ok(o.x>10&&o.x<470&&o.y>20&&o.y<282);
    if(!name.endsWith('-ask-return')){
      assert.ok(Math.abs(actor.x-s.player.x)>=28,'喙应避开角色身体');
      assert.ok(Math.abs(Math.abs(item.x-actor.x)-11.5)<1,'物件应在喙尖');
    }
  }
  async function hold(id){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:gifts[id],exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  for(const [id,cn] of Object.entries(gifts))for(const ask of [false,true]){
    await load(entry);check(await state(),id,hand,286);
    await hold(id);
    const name=id+(ask?'-ask':'-take'),selector='#bird-request-'+id;
    await interact();await animate(name+'-offer',id);
    const offered=await until(s=>s.mode==='dialogue','递给走鹃');
    assert.equal(offered.lastCommand,'give '+id+' to roadrunner');
    assert.ok(offered.dialogue.text.includes(cn));check(offered,id,beak,287);
    assert.ok(await page.locator(selector).isVisible(),selector);
    records.push({command:offered.lastCommand,text:offered.dialogue.text,turn:offered.turns});
    await shot(name+'-choice');
    if(!ask){
      await click('#next');await until(s=>s.mode==='exploring','收起递物文案');
      await save(id+'-in-beak',id,beak,287);assert.ok(!(await state()).heldItem);
    }
    const cmd=ask?'ask roadrunner for '+id:'take '+id+' from roadrunner';
    const {lines}=await perform(cmd,async()=>{
      if(ask)await click(selector);else await interact();
      await animate(name+'-return',id);
      await until(s=>s.mode==='dialogue',cmd);
    },{to:room,delta:ask?0:1,screenshot:name+'-reply'});
    assert.ok(lines.join('').includes(cn));
    if(ask)assert.match(lines.join(''),/脚边/);
    else assert.match(lines.join(''),/取回.*走鹃短促地叫了一声/s);
    await save(name+'-after',id,ask?room:hand,ask?287:288);
    await watch(ask?19755:19770);
  }
  await load(entry);
  await hold('ruby');await perform('give ruby to roadrunner',interact,{delta:1});
  await hold('bandage');
  const swap=await perform('give bandage to roadrunner',async()=>{
    await interact();await animate('swap-offer','bandage');
    await until(s=>s.mode==='dialogue','换取绷带');
  },{delta:1,screenshot:'swap-reply'});
  assert.match(swap.lines.join(''),/松开红宝石.*绷带.*短促地叫了一声/s);
  await save('ruby-down-bandage-held','ruby',room,288,beak);
}
