import assert from 'node:assert/strict';

const foot='base_of_tower',crater='shallow_crater';
const roads=[['nw','northwest','西北'],['sw','southwest','西南'],['s','south','南'],['se','southeast','东南']];

export async function playTowerRoads({page,touch,entry,returning,load,checkpoint,perform,road,point,
  until,click,state,tick,shot,records,menu,finishEnding}){
  let first;
  function check(s,turns,room=foot){
    assert.equal(s.room,room);assert.equal(s.turns,turns);assert.equal(s.score,31);
    assert.deepEqual(s.inventory,first.inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
    assert.equal(s.objects.some(o=>o.id==='tower:lines'),room===foot);
  }
  async function resume(file,turns){
    const saved=await load(file);
    assert.equal(saved.counters.desert_clock_arrival_turn,212);
    first=await state();check(first,turns);
    records.push({file,turns,player:first.player});
  }
  async function save(name,turns,room=foot){
    const saved=await checkpoint(name);
    assert.equal(saved.counters.tower_exposure,3);
    assert.equal(saved.itemLoc.ruby,'tower_ruby_box');
    const s=await state();check(s,turns,room);
    await shot(name);
  }
  async function walk(key,done){
    await page.keyboard.down(key);
    try{
      for(let i=0;i<65;i++){
        const {player}=await state();
        if(done(player))return;
        await tick(17);
      }
    }finally{await page.keyboard.up(key);}
    assert.fail('塔下沿路行走受阻 '+key);
  }
  async function examine(){
    if(touch)return point(109,201);
    if((await state()).player.x<125){
      await walk('d',p=>p.x>=134);
      const s=await state();check(s,first.turns);
      records.push({key:'d',from:first.player,to:s.player});
      await shot('junction-'+s.turns);
    }
    await walk('w',p=>p.y<=176);
    await walk('s',p=>p.y>=182);
    const s=await state();
    assert.equal(s.nearby,'线缆');
    await page.keyboard.press('f');
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function choose(id){
    if(touch)return click(id);
    for(let i=0;i<5;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(id+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('键盘无法选中 '+id);
  }
  async function ask(command,trigger,options){
    const before=await state(),lines=[];
    await trigger();
    let s=await until(v=>v.lastCommand===command&&v.mode==='dialogue',command);
    check(s,before.turns+(command==='examine road'?0:1));
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    for(const id of options)assert.ok(await page.locator(id).isVisible(),id);
    records.push({command,turns:[before.turns,s.turns],player:s.player,lines,options});
    await shot(command.replace(' ','-')+'-'+s.turns);
    return lines.join('');
  }
  async function lines(under){
    const start=(await state()).turns;
    const text=await ask('examine lines',examine,['#lines-under','#lines-listen']);
    assert.match(text,/线缆/);assert.doesNotMatch(text,/来回摇晃/);
    const cmd=under?'look under lines':'listen to lines';
    const result=await perform(cmd,()=>choose(under?'#lines-under':'#lines-listen'),{delta:1,to:foot,screenshot:'lines-'+start});
    check(result.s,start+2);assert.match(result.lines.join(''),under?/异样/:/没.*声|无声|寂静/);
  }
  async function inspectRoad([dir,name,cn]){
    const {turns:start,player}=await state();
    const view=await ask('look',look,['#tower-roads']);
    assert.match(view,/铺面公路和仪器线缆/);
    const prompt=await ask('examine road',()=>choose('#tower-roads'),roads.map(([id])=>'#road-'+id));
    assert.match(prompt,/公路|道路/);
    const result=await perform('examine '+name+' road',()=>choose('#road-'+dir),{delta:1,to:foot,screenshot:'road-'+dir});
    check(result.s,start+2);
    assert.deepEqual([result.s.player.x,result.s.player.y],[player.x,player.y],'辨路不应移动角色');
    const bend=dir==='se'?'拐去，':'';
    assert.ok(result.lines.join('').includes('公路向'+cn+bend+'伸入沙漠'));
  }
  async function travel(to,turns,name){
    const outward=to===crater;
    const {s,lines}=await road(outward?'se':'nw',to,{to,delta:20});
    check(s,turns,to);assert.equal(s.navigation.arrival?.entrance,outward?'nw':'se');
    await save(name,turns,to);return lines.join('');
  }
  await resume(entry,230);
  await lines(true);await lines(false);await save('beside-lines',234);
  for(const direction of roads)await inspectRoad(direction);
  await save('roads-surveyed',242);
  await travel(crater,262,'from-tower');await travel(foot,282,'from-crater');

  await resume(returning,271);await lines(false);
  await travel(crater,293,'late-crater');await travel(foot,313,'late-tower');
  const warnings=await travel(crater,333,'last-crater');
  assert.match(warnings,/远处的光.*提前熄灭.*第三道/s);
  const last=await state();
  const {s}=await road('nw',foot,{delta:3});
  assert.equal(s.mode,'ending');assert.equal(s.turns,336);assert.equal(s.room,crater);
  await finishEnding(s,last,'crater-deadline');
}
