import assert from 'node:assert/strict';

const yard='back_yard',screenOpen=s=>s.flags.includes('back_yard_screen_door_open');

export async function playBackyardViews({page,touch,entry,load,checkpoint,perform,point,until,
  click,state,tick,shot,records,menu,clockShortcut,finishEnding}){
  const original=await load(entry);
  const first=await state();
  function check(s,turns,open,room=yard){
    assert.equal(s.room,room);assert.equal(s.turns,turns);assert.equal(s.score,31);
    assert.equal(screenOpen(s),open);assert.ok(s.flags.includes('back_yard_iron_gate_open'));
    assert.deepEqual(s.inventory,first.inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
  }
  async function save(name,turns,open,room){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.spade,'shallow_crater');
    check(await state(),turns,open,room);await shot(name);
  }
  const advance=()=>touch?click('#next'):page.keyboard.press('f');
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
    if(typeof trigger==='string')await choose(trigger);else await trigger();
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1,screenOpen(before));assert.equal(s.lastCommand,command);
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      await advance();s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turns:s.turns,player:s.player,open:screenOpen(s),lines,buttons});
    if(command==='look')assert.deepEqual(buttons.filter(id=>id.startsWith('yard-')),['yard-nw','yard-e','yard-s']);
    await shot(command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else await advance();
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function screen(open){
    await observe('examine screen door',async()=>{
      if(touch)return point(...(open?[395,125]:[408,122]));
      await point(368,133);
      const near=await until(s=>!s.navigation.path.length,'靠近纱门');
      assert.match(near.nearby,/纱门/);await page.keyboard.press('f');
    },open?/开/:/关|闭/,'#screen-peek');
    await observe('look through screen door','#screen-peek',/看不清/,'#yard-screen-under');
    await observe('look under screen door','#yard-screen-under',/纱门底下看不出什么异样/);
  }
  async function step(command,tap,open,to=yard,arrival){
    const before=await state();await tick(550);
    const {s}=await perform(command,()=>point(...tap),{to,delta:1});
    check(s,before.turns+1,open,to);
    if(arrival)assert.deepEqual([s.player.x,s.player.y],arrival);
  }

  assert.equal(original.itemLoc.spade,'shallow_crater');check(first,301,false);
  await observe('look',look,/铁门/,'#yard-nw');
  await observe('look northwest','#yard-nw',/铁门/,'#corner-tower');
  await observe('examine tower','#corner-tower',/灰色.*手指/);
  await observe('look',look,/纱门/,'#yard-e');
  await observe('look east','#yard-e',/纱门/);
  await observe('look',look,/走廊/,'#yard-s');
  await observe('look south','#yard-s',/走廊/);
  await screen(false);
  await step('open screen door',[408,150],true);await save('yard-screen-open',312,true);
  await screen(true);
  await step('e',[409,147],true,'spare_room',[93,163]);await save('spare-from-yard',316,true,'spare_room');
  await step('w',[49,146],true,yard,[368,158]);
  await step('close screen door',[395,151],false);await save('yard-screen-reclosed',318,false);
  await step('s',[187,272],false,'hallway',[237,61]);await save('hallway-from-yard',319,false,'hallway');
  await step('n',[237,17],false,yard,[236,231]);await save('yard-from-hallway',320,false);

  // 走鹃在场时每次等待两拍，遇亮光中断。最后三拍再检查一次门底。
  for(const delta of [2,2,2,2,1,2,2]){
    const before=await state();
    const {s,lines}=await perform('wait',()=>clockShortcut(true),{to:yard,delta});
    check(s,before.turns+delta,false);
    if(s.turns===329)assert.match(lines.join(''),/提前熄灭/);
    if(s.turns===333)assert.match(lines.join(''),/第三道亮光/);
  }
  await screen(false);await save('last-screen-under',336,false);
  const last=await state(),{s}=await perform('look',look,{to:yard,delta:0});
  assert.equal(s.mode,'ending');
  await finishEnding(s,last,'last-yard');
  check(await state(),336,false);
}
