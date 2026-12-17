import assert from 'node:assert/strict';

const room='assembly_room',tool='screwdriver',hand='inventory',roll='ranch_paper_roll';
const loose=s=>s.objects.filter(o=>o.id==='ranch:item:screwdriver');
export async function playWorkbench({start,save,state,page,device,action,inspect,clear,point,until,
  walkWithKeys,click,menu,shot,records,watch}){
  const touch=device==='touch';
  const resume=()=>start('t258-integrated','assembly-after-windows',room,'windmill');
  const origin=await resume();
  assert.equal(origin.turns,269);assert.equal(origin.score,34);
  assert.equal(origin.counters.desert_clock_arrival_turn,201);
  records.push({loaded:'t258-integrated/'+device+'-assembly-after-windows.json',turns:origin.turns});
  async function checkpoint(name,where,score=35){
    const before=await state();
    await save(name,{screwdriver:where});
    const s=await state();
    assert.ok(s.flags.includes('ranch_snake_gone')&&!s.dead&&s.roadrunner.visible);
    assert.equal(s.score,score);
    assert.equal(s.inventory.includes(tool),where===hand);
    assert.equal(loose(s).length,Number(where===room));
    if(where===room){
      const position=s=>loose(s).map(o=>[o.x,o.y]);
      assert.deepEqual(position(s),position(before));
      const [{x,y}]=loose(s);
      assert.ok(Math.hypot(x-s.player.x,y-s.player.y)<=71,'螺丝刀应在脚边');
      assert.ok(y>s.player.y+2||Math.abs(x-s.player.x)>=18,'螺丝刀应落在主角前方或侧面');
      records.push({name,tool:[x,y],feet:[s.player.x,s.player.y]});
    }
    await shot(name);
  }
  async function take(score){
    const [piece]=loose(await state());
    await action('take screwdriver',async()=>{
      if(touch)return point(piece.pointerShape.x,piece.pointerShape.y);
      if((await state()).nearby!==piece.label)await walkWithKeys(room,[[piece.x,piece.y]]);
      assert.equal((await state()).nearby,piece.label);
      await page.keyboard.press('f');
    },{gained:[tool],score});
    assert.equal(loose(await state()).length,0);
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function capture(){
    for(const [time,name] of [[.2,'paper-lift'],[.47,'falling-tool'],[.9,'tool-at-feet']]){
      const s=await until(s=>s.narrative.currentEvent===roll&&s.narrative.elapsed>=time,name);
      assert.equal(s.turns,272);assert.equal(s.score,34);
      assert.equal(s.dialogue,null);await shot(name);
    }
  }
  for(const [next,cmd,caption] of [
    ['#bench-under','look under workbench',/台底下/],['#bench-debris','examine debris',/杂物/],
  ]){
    await inspect('examine workbench',[283,113],[280,80],{next});
    await action(cmd,()=>click(next),{caption});
  }
  await inspect('examine paper',[313,113],[301,70],{next:'#paper-read'});
  await action('read paper',()=>click('#paper-read'),{caption:/牛皮纸/});
  assert.equal(loose(await state()).length,0);assert.ok(!(await state()).flags.includes('assembly_paper_lifted'));
  await resume();records.push({restored:'assembly-after-windows',turns:origin.turns});
  assert.equal(loose(await state()).length,0);await watch();await shot('before-workbench');
  await inspect('examine workbench',[283,113],[280,80],{next:'#bench-paper',caption:/纸/});
  await shot('bench-choices');
  await action('examine paper',()=>click('#bench-paper'),{next:'#paper-edge',caption:/纸/});
  await shot('paper-choices');
  await action('look under paper',()=>click('#paper-edge'),{animation:capture,caption:/螺丝刀/});
  await checkpoint('screwdriver-on-floor',room,34);
  await take(1);await checkpoint('screwdriver-in-hand',hand);
  await clear();
  await inspect('examine paper',[313,113],[301,70],{next:'#paper-edge',caption:/纸/});
  await action('look under paper',()=>click('#paper-edge'),{caption:/没|无/,animation:async()=>{
    assert.notEqual((await state()).narrative.currentEvent,roll);
  }});
  assert.equal(loose(await state()).length,0);
  await bag();
  const button=page.getByRole('button',{name:'螺丝刀',exact:true});
  if(touch)await button.tap();else await button.click();
  await bag();await action('drop screwdriver',()=>click('#inventory-drop'),{lost:[tool]});
  await checkpoint('screwdriver-dropped',room);
  await take(0);await clear();
  await action('n',()=>point(237,58),{to:'closet'});
  await action('s',()=>point(238,136),{to:room});
  for(const x of [125,354])await action('look through window',()=>point(x,37),{caption:/看不清/});
  await checkpoint('assembly-after-workbench',hand);await watch();
  for(const put of [true,false]){
    await bag();
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,tool);
    await bag();
    await action(put?'put screwdriver in pocket':'take screwdriver from pocket',
      ()=>click('#inventory-screwdriver-pocket'),{caption:/口袋/});
    assert.match(await page.locator('#held-item').innerText(),put?/口袋.*螺丝刀/:/手中.*螺丝刀/);
    await save(put?'screwdriver-pocket':'screwdriver-unpacked',{screwdriver:put?'pocket':hand});
  }
}
