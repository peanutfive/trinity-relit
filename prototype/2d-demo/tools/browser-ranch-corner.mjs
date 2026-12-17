import assert from 'node:assert/strict';

const ranch='nw_ranch',yard='back_yard',crater='shallow_crater';
const flag='back_yard_iron_gate_open';
const isOpen=s=>s.flags.includes(flag);

export async function playRanchCorner({page,touch,entry,equipped,load,checkpoint,perform,road,
  point,until,click,state,tick,shot,records,menu,finishEnding}){
  let first;
  function check(s,turns,open,room=ranch){
    assert.equal(s.turns,turns);assert.equal(s.room,room);
    assert.equal(isOpen(s),open);assert.equal(s.score,31);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
    assert.deepEqual(s.inventory,first.inventory);
  }
  async function start(file,turns){
    const saved=await load(file);
    first=await state();check(first,turns,false);
    assert.equal(saved.itemLoc.spade,file===entry?crater:'inventory');
    records.push({file,turns,inventory:first.inventory});
  }
  async function save(name,turns,open,room=ranch){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.spade,first.inventory.includes('spade')?'inventory':crater);
    check(await state(),turns,open,room);await shot(name);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('键盘无法选中 '+selector);
  }
  async function observe(command,trigger,caption,next){
    const before=await state(),lines=[];
    await trigger();
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1,isOpen(before));assert.equal(s.lastCommand,command);
    const name=(first.turns===291?'equipped-':'')+command.replaceAll(' ','-')+'-'+s.turns;
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turns:s.turns,player:s.player,open:isOpen(s),lines,buttons});
    if(command==='look')assert.deepEqual(buttons.filter(id=>id.startsWith('corner-')),['corner-nw','corner-se']);
    if(command==='look northwest')assert.ok(buttons.includes('corner-tower'));
    await shot(name);assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else if(touch)await click('#next');else await page.keyboard.press('f');
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function survey(){
    await observe('look',look,/铁门/,'#corner-nw');
    await observe('look northwest',()=>choose('#corner-nw'),/公路/,'#corner-tower');
    await observe('examine tower',()=>choose('#corner-tower'),/灰色.*手指/);
    await observe('look',look,/铁门/,'#corner-se');
    await observe('look southeast',()=>choose('#corner-se'),/铁门/);
  }
  async function gate(open){
    await observe('examine iron gate',async()=>{
      if(touch)return point(...(open?[254,126]:[229,122]));
      await point(205,112);
      const near=await until(s=>!s.navigation.path.length,'走到铁门旁');
      assert.match(near.nearby,/铁门/);await page.keyboard.press('f');
    },open?/开/:/关|闭/,'#gate-peek');
    await observe('look through iron gate',()=>choose('#gate-peek'),open?/看不清多少/:/铁门关着/,'#yard-gate-under');
    await observe('look under gate',()=>choose('#yard-gate-under'),/铁门底下看不出什么异样/);
  }
  async function step(command,tap,open,to=ranch){
    const before=await state();await tick(550);
    const {s}=await perform(command,()=>point(...tap),{to,delta:1});
    check(s,before.turns+1,open,to);
    if(to!==before.room)assert.deepEqual([s.player.x,s.player.y],to===yard?[120,92]:[200,110]);
  }
  await start(entry,288);await survey();await gate(false);
  await step('open iron gate',[229,135],true);await save('corner-open',297,true);
  await gate(true);
  await step('se',[230,132],true,yard);await save('yard-from-corner',301,true,yard);
  await step('nw',[88,54],true);await step('close iron gate',[254,142],false);
  await save('corner-reclosed',303,false);
  const back=await road('nw',crater,{to:crater,delta:20});
  check(back.s,323,false,crater);assert.match(back.lines.join(''),/远处的光/);
  await save('crater-after-yard',323,false,crater);
  const tool=back.s.objects.find(o=>o.itemId==='spade');assert.ok(tool);
  const {s}=await perform('take spade',()=>point(tool.x,tool.y),{delta:1,to:crater});
  assert.deepEqual([...s.inventory].sort(),[...first.inventory,'spade'].sort());
  assert.equal(s.turns,324);assert.equal(s.score,31);assert.equal(s.desertClock.seconds,back.s.desertClock.seconds+15);
  const recovered=await checkpoint('spade-after-yard');assert.equal(recovered.itemLoc.spade,'inventory');
  const late=await road('se',ranch,{delta:12});
  assert.equal(late.s.mode,'ending');assert.equal(late.s.turns,336);assert.equal(late.s.room,crater);
  await finishEnding(late.s,s,'late-road');

  await start(equipped,291);await step('open iron gate',[229,135],true);
  await survey();await gate(true);await step('close iron gate',[254,142],false);
  await save('corner-equipped',301,false);
}
