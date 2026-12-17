import assert from 'node:assert/strict';

const base='base_of_tower',names={ruby:'红宝石',bandage:'绷带'};
export async function playTowerLock({page,touch,entry,load,point,until,state,tick,shot,records,
  checkpoint,perform,watch,menu,click,press,finishEnding}){
  async function start(id){
    await load(entry);
    if(!id)return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:names[id],exact:true}));
    assert.equal((await state()).heldItem,id);
  }
  async function box(){
    if(touch)return point(175,168);
    if((await state()).nearby!=='木箱')await point(173,183);
    const near=await until(s=>!s.navigation.path.length,'靠近木箱');
    assert.equal(near.nearby,'木箱');await page.keyboard.press('f');
  }
  function check(s,turn){
    assert.equal(s.room,base);assert.equal(s.score,30);assert.equal(s.turns,turn);
    assert.equal(s.desertClock.seconds,19740+15*(turn-286));
    assert.ok(s.roadrunner.visible&&!s.roadrunner.rubyOnBox);
    assert.ok(s.inventory.includes('ruby')&&s.inventory.includes('bandage'));
  }
  async function inspect(command,turn,id,name){
    let s=await until(v=>v.mode==='dialogue',command);
    assert.equal(s.lastCommand,command);check(s,turn);
    const lines=[s.dialogue.text];
    while(s.dialogue.page<s.dialogue.total){
      await click('#next');s=await state();lines.push(s.dialogue.text);
    }
    assert.equal(s.heldItem,id);
    const buttons=await page.locator('#choices button').evaluateAll(bs=>bs.map(b=>b.id));
    records.push({command,turn,id,lines,buttons,player:[s.player.x,s.player.y]});
    await tick(540);await shot(name);return lines.join('');
  }
  for(const id of [null,'ruby','bandage']){
    const name=id??'empty';
    await start(id);await box();
    assert.match(await inspect('examine box',287,id,name+'-box'),/挂锁/);
    await click('#case-lock');
    assert.match(await inspect('examine padlock',288,id,name+'-lock'),/钢.*走鹃短促/s);
    assert.equal(await page.locator('#case-try-item').isVisible(),!!id);
    await click(id?'#case-try-item':'#case-listen');
    const command=id?'put '+id+' in padlock':'listen to padlock';
    const text=await inspect(command,289,id,name+'-reply');
    assert.match(text,id?/塞不进挂锁的锁孔/:/挂锁没有发出任何声响/);
    if(id){await tick(670);await shot(name+'-withdrawn');}
    await click('#next');await until(s=>s.mode==='exploring','收起近景');
    const saved=await checkpoint(name+'-after-lock');
    for(const key of Object.keys(names))assert.equal(saved.itemLoc[key],'inventory');
    const last=await state();check(last,289);await watch(19785,name+'-time');
    if(!id){
      const end=await perform('examine box',box,{delta:0,to:base});
      assert.ok(end.s.flags.includes('desert_time_terminal_river'));
      await finishEnding(end.s,last,'lock');check(await state(),289);
    }
  }
  await start('ruby');
  const lid=await perform('put ruby on box',()=>point(185,161),{to:base,delta:1});
  assert.ok(lid.s.roadrunner.rubyOnBox&&!lid.s.inventory.includes('ruby'));
  await shot('ruby-on-lid');
  const second=await perform('examine box',box,{to:base,delta:1,screenshot:'gem-on-box'});
  assert.match(second.lines.join(''),/箱盖上有一颗红宝石.*走鹃短促/s);
  assert.equal(second.s.turns,288);assert.ok(second.s.roadrunner.rubyOnBox);
}
