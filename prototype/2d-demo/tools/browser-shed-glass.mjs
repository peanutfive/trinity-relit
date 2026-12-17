import assert from 'node:assert/strict';

const shed='tower_roadside_shed',view='look at shelter through binoculars';
const detail=/技术员|长木箱|钢钥匙/;
export async function playShedGlass({page,touch,entry,early,load,checkpoint,point,until,state,tick,
  shot,records,click,press,perform,menu,finishEnding,watch}){
  async function look(){
    if(touch)return point(404,120);
    if((await state()).nearby!=='覆土掩体')await point(370,157);
    const s=await until(v=>!v.navigation.path.length,'从棚后接近掩体');
    assert.equal(s.nearby,'覆土掩体');await page.keyboard.press('f');
  }
  async function equip(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    assert.equal((await state()).heldItem,'binoculars');
  }
  for(const file of [early,entry]){
    const saved=await load(file),late=file===entry;
    assert.equal(saved.room,shed);assert.equal(saved.turns,late?286:240);
    assert.equal(saved.itemLoc.binoculars==='inventory',late);
    await look();
    const s=await until(v=>v.mode==='dialogue','裸眼观察');
    assert.equal(s.lastCommand,'examine shelter');assert.equal(s.turns,saved.turns+1);
    assert.doesNotMatch(s.dialogue.text,detail);assert.match(s.dialogue.text,/覆土|覆着/);
    const options=await page.locator('#choices button').evaluateAll(bs=>bs.map(b=>b.id));
    for(const id of ['look-inside-shelter','examine-entrance','listen-to-shelter','enter-shelter'])
      assert.ok(options.includes('shed-'+id),id);
    records.push({file,turn:s.turns,text:s.dialogue.text,options});await shot('unaided-'+s.turns);
    const inside=await perform('look inside shelter',()=>click('#shed-look-inside-shelter'),{delta:1,to:shed});
    assert.match(inside.lines.join(''),/人和设备/);assert.doesNotMatch(inside.lines.join(''),detail);
    assert.equal(inside.s.score,saved.score);
  }
  await load(entry);
  for(const turn of [287,288,289]){
    await equip();await look();
    let s=await until(v=>v.mode==='dialogue'&&!v.narrative.busy,'镜中景象');
    assert.equal(s.lastCommand,view);assert.equal(s.turns,turn);assert.equal(s.score,34);
    const lines=[];
    while(s.mode==='dialogue'){
      lines.push(s.dialogue.text);await tick(500);await shot('shelter-'+turn+'-'+s.dialogue.page);
      await click('#next');s=await state();
    }
    records.push({turn,lines,score:s.score,position:[s.player.x,s.player.y]});
    assert.equal(lines.length,turn===287?4:3);
    assert.equal(lines[0].includes('调好焦距'),turn===287);
    assert.match(lines[0],/技术员.*麦克风/s);assert.match(lines[1],/长木箱.*钢钥匙/s);
    assert.match(lines[2],/走鹃伸长脖子/);
    if(turn===287){assert.match(lines[1],/塔下/);assert.match(lines[3],/3分.*34分/);}
    else assert.match(lines[1],/地上横放/);
    assert.ok(s.roadrunner.visible);
    const data=await checkpoint('shelter-seen-'+turn);
    assert.equal(data.itemLoc.binoculars,'inventory');
    assert.equal(data.counters.binoculars_shore_target,65);
    await watch(19740+(turn-286)*15);
  }
  await equip();
  const last=await state(),end=await perform(view,look,{delta:0,to:shed});
  assert.ok(end.s.flags.includes('desert_time_terminal_river'));
  await finishEnding(end.s,last,'shelter');
  const back=await state();assert.equal(back.score,34);assert.ok(back.inventory.includes('binoculars'));
  await shot('shelter-restored');
}
