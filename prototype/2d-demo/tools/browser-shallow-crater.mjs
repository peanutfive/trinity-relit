import assert from 'node:assert/strict';

const crater='shallow_crater',foot='base_of_tower',ranch='nw_ranch';
const choices={
  search:['#search-crater','search crater',/烧焦的碎石.*回到铺面公路/s],
  under:['#crater-under','look under crater',/异样|特别/],
  nw:['#crater-nw','look northwest',/看见高塔/],
  se:['#crater-se','look southeast',/看见铺面公路/]
};

export async function playShallowCrater({page,touch,entry,late,load,checkpoint,perform,road,point,
  until,click,state,tick,shot,records,menu,finishEnding}){
  let first;
  function check(s,turns,room=crater){
    assert.equal(s.turns,turns);assert.equal(s.room,room);assert.equal(s.score,31);
    assert.deepEqual(s.inventory,first.inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-212)*15);
  }
  async function resume(file,turns){
    const saved=await load(file);
    assert.equal(saved.counters.desert_clock_arrival_turn,212);
    first=await state();check(first,turns);
    const {player,routeMarker}=first;
    records.push({file,turns,player,routeMarker});await shot('arrival-'+turns);
    assert.deepEqual([player.x,player.y],[42,140]);
    assert.equal(routeMarker?.exit?.dir,'nw');assert.equal(routeMarker.exit.target,foot);
    for(const id of ['crater','tower'])assert.ok(first.objects.some(o=>o.id===crater+':'+id));
  }
  async function save(name,turns,room=crater){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.ruby,'tower_ruby_box');
    const s=await state();check(s,turns,room);await shot(name);
  }
  async function walk(key,done){
    if(done((await state()).player))return;
    await page.keyboard.down(key);
    try{
      for(let i=0;i<95;i++){
        if(done((await state()).player))return;
        await tick(18);
      }
    }finally{await page.keyboard.up(key);}
    assert.fail('沿浅坑道路移动受阻 '+key);
  }
  async function examine(tower=false){
    if(touch)return tower?point(112,39):point(165,117);
    const before=await state();
    if(tower){
      await walk('s',p=>p.y>=167);await walk('a',p=>p.x<=114);
      await walk('w',p=>p.y<=164);
    }else if(before.player.x<150){
      await walk('d',p=>p.x>=166);
      const reached=await state();check(reached,before.turns);
      records.push({key:'D',from:before.player,to:reached.player,nearby:reached.nearby});
      await shot('approach-'+before.turns);
    }
    const s=await state();
    assert.equal(s.nearby,tower?'远塔':'浅坑');
    await page.keyboard.press('f');
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<5;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法聚焦 '+selector);
  }
  async function branch(id,fatal=false){
    const [selector,command,reply]=choices[id];
    const searching=id==='search'||id==='under';
    const before=await state(),lines=[];
    if(searching)await examine();else await look();
    let s=await until(v=>v.mode==='dialogue','浅坑前置观察');
    assert.equal(s.lastCommand,searching?'examine crater':'look');
    check(s,before.turns+1);
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    records.push({command:s.lastCommand,turns:s.turns,lines,player:s.player});
    if(searching)assert.match(lines.join(''),/爆炸/);
    assert.ok(await page.locator(selector).isVisible(),selector);
    await shot('choices-'+s.turns);
    const result=await perform(command,async()=>{
      await choose(selector);
      if(id==='search'){
        // Compare the displayed excursion with the saved position at the lip.
        for(const [delay,pose] of [[930,'inside'],[1170,'returned']]){
          await tick(delay);
          const during=await state();check(during,s.turns+1);
          assert.equal(during.mode,'dialogue');
          assert.deepEqual([during.player.x,during.player.y],[s.player.x,s.player.y]);
          await shot('search-'+s.turns+'-'+pose);
        }
      }
    },{to:crater,delta:fatal?0:1,screenshot:id==='search'?undefined:id+'-'+s.turns});
    check(result.s,s.turns+(fatal?0:1));
    if(fatal){
      assert.equal(result.s.mode,'ending');assert.ok(result.s.flags.includes('desert_time_terminal_river'));
      await finishEnding(result.s,s,'late-crater');return;
    }
    assert.match(result.lines.join(''),reply);
    assert.deepEqual([result.s.player.x,result.s.player.y],[s.player.x,s.player.y]);
    assert.equal(result.s.mode,'exploring');
  }
  async function travel(dir,to,entrance,turns,label){
    const {s}=await road(dir,to,{delta:20,to});
    check(s,turns,to);assert.equal(s.navigation.arrival?.entrance,entrance);
    await save(label,turns,to);
  }
  await resume(entry,262);
  await branch('search');await save('after-search',264);
  await branch('under');
  const tower=await perform('examine tower',()=>examine(true),{delta:1,to:crater,screenshot:'distant-tower'});
  check(tower.s,267);assert.match(tower.lines.join(''),/灰色.*手指/);
  await branch('nw');await branch('se');await save('before-ranch',271);
  await travel('se',ranch,'nw',291,'ranch-return');
  await travel('nw',crater,'se',311,'crater-from-ranch');
  await travel('nw',foot,'se',331,'back-at-tower');
  await resume(late,333);
  await branch('search');await save('last-search',335);
  await branch('under',true);
}
