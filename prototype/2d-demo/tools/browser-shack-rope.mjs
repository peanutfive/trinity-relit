import assert from 'node:assert/strict';

const rope='rope',hardware='hardware';
const targets={
  rope:{at:[120,152],stand:[87,169],label:'绳团',description:/绳子缠成一团/,pull:'pull rope'},
  hardware:{at:[150,151],stand:[179,169],label:'滑轮',description:/五金件全缠/,pull:'take hardware'}
};
const fixtures=s=>s.objects.filter(o=>['shack:rope','shack:hardware','shack:paperback','shack:bulb','shack:chain'].includes(o.id))
  // The book can be approached from either side. Its printed cover stays in place.
  .map(({id,drawAt,pointerShape})=>({id,drawAt,pointerShape}));

export async function playShackRope({page,touch,entry,dark,arrival,load,checkpoint,perform,prop,point,
  until,click,state,tick,shot,records}){
  let first,layout;
  function check(s){
    assert.deepEqual(s.inventory,first.inventory);assert.equal(s.score,first.score);
    assert.equal(s.desertClock.seconds,first.desertClock.seconds+15*(s.turns-first.turns));
    if(s.room==='shack'){
      assert.deepEqual(fixtures(s),layout);assert.deepEqual(s.shackBulb,first.shackBulb);
      assert.equal(s.towerWatch.lit,s.turns>=169);
    }
  }
  async function resume(file,turns,on){
    const saved=await load(file);
    assert.equal(saved.turns,turns);assert.equal(saved.itemLoc.paperback,'shack');
    first=await state();layout=fixtures(first);
    assert.equal(layout.length,5);assert.equal(first.shackBulb.on,on);
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
    records.push({file,turns,on,layout});
  }
  async function save(name){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.paperback,'shack');
    check(await state());await shot(name);
  }
  async function walk(key,test,ms=30){
    for(let i=0;i<115;i++){
      if(test((await state()).player))return;
      await page.keyboard.down(key);
      try{await tick(ms);}finally{await page.keyboard.up(key);}
    }
    assert.fail('无法绕过绳团 '+key);
  }
  async function inspect(id){
    const {at,stand:[x,y],label}=targets[id];
    if(touch)return point(...at);
    // Approach from the front of the painted pile, then turn toward it.
    await walk('s',p=>p.y>=y+5);
    if(id===rope)await walk('a',p=>p.x<=x-5);
    else await walk('d',p=>p.x>=x+5);
    await walk('w',p=>p.y<=y+2,12);
    if(id===rope)await walk('d',p=>p.x>=x-2,12);
    else await walk('a',p=>p.x<=x+2,12);
    const {nearby,player}=await state();
    assert.ok(Math.hypot(player.x-x,player.y-y)<9,'未靠近'+label+' '+JSON.stringify(player));
    assert.equal(nearby,label);
    await page.keyboard.press('f');
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<2;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法键盘选中 '+selector);
  }
  async function floor(id,verb){
    const before=await state(),lines=[];
    await inspect(id);
    let s=await until(v=>v.turns===before.turns+1&&v.mode==='dialogue','查看 '+id);
    assert.equal(s.lastCommand,'examine '+id);
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    check(s);
    assert.ok(id===rope?s.player.x<=96:s.player.x>=169,'角色必须站在绳头与滑轮外侧');
    assert.match(lines.join(''),targets[id].description);
    const options=await page.locator('#choices button').evaluateAll(buttons=>buttons.map(b=>b.id));
    assert.deepEqual(options,[id+'-pull',id+'-under']);
    records.push({command:s.lastCommand,turns:s.turns,player:s.player,lines,options});
    const name=id+'-'+verb+'-'+s.turns;
    await shot(name+'-choices');
    const command=verb==='pull'?targets[id].pull:'look under '+id;
    const result=await perform(command,async()=>{
      await choose('#'+id+'-'+verb);
      if(verb==='pull')await tick(350);
    },{delta:1,to:'shack',screenshot:name});
    assert.match(result.lines.join(''),verb==='under'?/底下没什么异样/:id===rope?/解不开/:/缠得太紧/);
    check(result.s);
  }
  await resume(entry,173,true);
  await floor(rope,'pull');await floor(hardware,'pull');await save('still-tangled');
  await floor(hardware,'under');await floor(rope,'under');
  for(const [from,dir,to] of [['shack','w','tower_platform'],['tower_platform','e','shack']]){
    await tick(560);
    const {s}=await perform(dir,()=>prop(from+':passage:'+dir),{delta:1,to});
    check(s);
  }
  await save('rope-returned');
  const book=await perform('examine book',()=>prop('shack:paperback'),{delta:1,screenshot:'book-cover'});
  assert.match(book.lines.join(''),/荒岛十日谈/);check(book.s);
  const light=await perform('examine bulb',()=>point(240,62),{delta:1});
  assert.match(light.lines.join(''),/六十瓦/);check(light.s);
  await resume(dark,171,false);
  await floor(hardware,'pull');await floor(rope,'under');await save('dark-tangle');
  await resume(arrival,165,false);
  await floor(rope,'pull');await floor(hardware,'under');await save('beam-on-tangle');
}
