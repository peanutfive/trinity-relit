import assert from 'node:assert/strict';

const deck='front_deck',yard='front_yard';
const open=(s,side)=>s.flags.includes('front_deck_'+side+'_door_open');

export async function playDeckSteps({page,touch,entry,load,checkpoint,perform,point,
  until,click,state,tick,shot,records,finishEnding}){
  let pack,label;
  function check(s,turn,room=deck,closed){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,35);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-201)*15);
    for(const side of ['left','right'])assert.equal(open(s,side),closed!==side,side);
    assert.deepEqual(s.inventory,pack);assert.ok(s.roadrunner.visible);
  }
  async function start(name){
    label=name;await load(entry);
    const initial=await state();pack??=initial.inventory;check(initial,318);
    records.push({branch:label,turns:318});
  }
  async function save(name,turn,room,closed){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.watch,'worn');
    check(await state(),turn,room,closed);await shot(name);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<10;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法选中 '+selector);
  }
  async function target(feet,tap,caption){
    if(touch)return point(...tap);
    await point(...feet);
    const near=await until(s=>!s.navigation.path.length,'靠近'+caption);
    assert.match(near.nearby,caption);await page.keyboard.press('f');
  }
  async function observe(command,trigger,caption,next){
    const before=await state(),lines=[];
    if(typeof trigger==='string')await choose(trigger);else await trigger();
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1,deck,['left','right'].find(side=>!open(before,side)));
    assert.equal(s.lastCommand,command);
    for(let i=0;i<18;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turn:s.turns,player:s.player,lines,buttons});
    if(command==='wipe feet'){
      assert.deepEqual([s.player.x,s.player.y],[before.player.x,before.player.y]);
      await tick(210);await shot('first-foot');await tick(450);
    }
    await shot(label+'-'+command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else if(touch)await click('#next');else await page.keyboard.press('f');
  }
  const read=opened=>target([133,78],opened?[109,53]:[101,57],/字迹/);
  const boards=()=>target([198,155],[229,171],/平台/);
  async function left(opened,knock=false){
    await observe('examine left door',()=>target([106,192],opened?[69,179]:[74,171],/左门/),
      opened?/开着/:/关着/,'#left-peek');
    await observe('look through left door','#left-peek',opened?/看不清/:/关着/,knock?'#left-knock':'#left-under');
    if(knock)await observe('knock on left door','#left-knock',opened?/开着/:/应门/);
    else await observe('look under left door','#left-under',/左.*门.*(下|底)/);
  }
  async function right(opened,knock=false){
    const reply=opened?/看不清/:/关着/;
    await observe('read right door',()=>read(opened),opened?/开着.*擦净鞋底/:/关着.*擦净鞋底/,'#right-peek');
    await observe('look through right door','#right-peek',reply,knock?'#right-knock':'#right-behind');
    if(knock)await observe('knock on right door','#right-knock',opened?/开着/:/应门/);
    else await observe('look behind right door','#right-behind',reply);
  }
  async function ramp(under){
    const selector=under?'#ramp-under':'#ramp-down-view';
    await observe('examine deck',boards,/平台/,'#deck-ramp');
    await observe('examine ramp','#deck-ramp',/前院/,selector);
    await observe(under?'look under ramp':'look down ramp',selector,/看不清/);
  }
  async function step(command,tap,to,closed,arrival){
    const before=await state();await tick(500);
    const {s}=await perform(command,()=>point(...tap),{delta:1,to});
    check(s,before.turns+1,to,closed);
    if(arrival)assert.deepEqual([s.player.x,s.player.y],arrival);
  }

  await start('left-open');await left(true);
  await step('close right door',[109,69],deck,'right');await save('right-shut',322,deck,'right');
  await right(false);await save('right-shut-checked',325,deck,'right');

  await start('right-open');await right(true);
  await step('close left door',[68,201],deck,'left');await save('left-shut',322,deck,'left');
  await left(false);

  await start('knock-left');await left(true,true);
  await step('close right door',[109,69],deck,'right');await right(false,true);
  await start('knock-right');await right(true,true);
  await step('close left door',[68,201],deck,'left');await left(false,true);

  await start('wood');await observe('examine deck',boards,/平台/,'#deck-under');
  await observe('look under deck','#deck-under',/平台.*(下面|下方|底)/);
  await start('under');await ramp(true);

  await start('down');await ramp(false);
  await step('e',[310,133],yard,null,[183,124]);await save('yard-from-deck',322,yard);
  await step('w',[151,117],deck,null,[267,125]);await save('deck-from-ramp',323);
  await observe('read right door',()=>read(true),/擦净鞋底/,'#deck-wipe');
  await observe('wipe feet','#deck-wipe',/脚|鞋/);await save('last-deck',325);
  const last=await state(),{s}=await perform('examine deck',boards,{to:deck,delta:0});
  assert.equal(s.mode,'ending');await finishEnding(s,last,'deck');
}
