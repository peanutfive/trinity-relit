import assert from 'node:assert/strict';

const hall='hallway',ice='icehouse',open=s=>s.flags.includes('hallway_outer_door_open');
export async function playHallwayReturn({page,touch,entry,load,checkpoint,perform,point,until,click,
  state,tick,shot,records,finishEnding}){
  await load(entry);
  const first=await state();
  function check(s,turns,isOpen=false,room=hall){
    assert.equal(s.room,room);assert.equal(s.turns,turns);assert.equal(s.score,31);
    assert.equal(open(s),isOpen);assert.deepEqual(s.inventory,first.inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
  }
  async function save(name,turns,isOpen,room){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.spade,'shallow_crater');
    check(await state(),turns,isOpen,room);await shot(name);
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
  async function inspect(feet,tap,label){
    if(touch)return point(...tap);
    await point(...feet);
    const near=await until(s=>!s.navigation.path.length,'靠近'+label);
    assert.match(near.nearby,label);await page.keyboard.press('f');
  }
  async function observe(command,trigger,caption,next){
    const before=await state(),lines=[];
    if(typeof trigger==='string')await choose(trigger);else await trigger();
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1,open(before),before.room);assert.equal(s.lastCommand,command);
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      await advance();s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,room:s.room,turns:s.turns,player:s.player,open:open(s),lines,buttons});
    await shot(s.room+'-'+command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else await advance();
  }
  async function step(command,tap,isOpen=false,to=hall,arrival){
    const before=await state();await tick(550);
    const {s,lines}=await perform(command,()=>point(...tap),{to,delta:1});
    check(s,before.turns+1,isOpen,to);
    if(arrival)assert.deepEqual([s.player.x,s.player.y],arrival);
    return lines.join('');
  }
  async function door(isOpen){
    const inside=(await state()).room==='kitchen';
    const tap=inside?(isOpen?[51,147]:[41,150]):(isOpen?[307,131]:[318,138]);
    await observe('examine outer door',()=>inspect(inside?[90,155]:[275,137],tap,/外门/),
      isOpen?/开/:/关|闭/,'#outer-peek');
    await observe('look through outer door','#outer-peek',isOpen?/看不清|难以看清/:/关/,'#outer-under');
    await observe('look under outer door','#outer-under',/外门.*(异样|异常|特别)/);
  }
  const treads=()=>inspect([163,146],[138,143],/楼梯/);
  async function stairs(late){
    await observe('examine stairs',treads,/楼梯|台阶/,'#hall-below');
    await observe('look down stairs','#hall-below',/看不清/,'#hall-icehouse');
    await observe('examine icehouse','#hall-icehouse',/看不清/);
    await observe('examine stairs',treads,/楼梯|台阶/,'#hall-behind');
    await observe('look behind stairway','#hall-behind',/没|空/);
    assert.match(await step('w',[118,181],false,ice,[300,154]),/沿楼梯走了下去/);
    await save(late?'late-icehouse':'icehouse-from-hall',late?335:325,false,ice);
    if(!late)assert.match(await step('look up',[440,67],false,ice),/走廊/);
    assert.match(await step('e',[375,130],false,hall,[178,177]),/爬上楼梯/);
  }

  check(first,319);await stairs(false);await save('hall-from-icehouse',327);
  await step('n',[237,17],false,'back_yard',[236,231]);
  await save('yard-after-icehouse',328,false,'back_yard');

  await load(entry);check(await state(),319);
  await step('open outer door',[321,163],true);
  await step('e',[320,160],true,'kitchen',[85,185]);await door(true);
  await step('close outer door',[52,168],false,'kitchen');
  await save('kitchen-shut',325,false,'kitchen');await door(false);
  await step('open outer door',[42,172],true,'kitchen');
  await step('w',[39,178],true,hall,[277,174]);await save('hall-after-kitchen',330,true);

  await load(entry);check(await state(),319);
  await door(false);await step('open outer door',[321,163],true);
  await save('hall-outer-open',323,true);await door(true);
  await step('e',[320,160],true,'kitchen',[85,185]);
  await save('kitchen-from-hall',327,true,'kitchen');
  await step('w',[39,178],true,hall,[277,174]);
  await step('close outer door',[307,165]);await save('hall-outer-closed',329);
  await point(347,196);await tick(1000);
  const blocked=await state();check(blocked,329);
  assert.ok(!blocked.objects.some(o=>o.id.endsWith('outer-door:opening')));
  records.push({attempt:'e',passable:false,turns:blocked.turns});
  await stairs(true);await save('last-hall',336);
  const last=await state(),{s,lines}=await perform('examine stairs',treads,{to:hall,delta:0});
  assert.match(lines.join(''),/光照满了走廊/);
  assert.equal(s.mode,'ending');
  await finishEnding(s,last,'hall');check(await state(),336);
}
