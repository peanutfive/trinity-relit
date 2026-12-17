import assert from 'node:assert/strict';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater';
const wood='splinter',cloth='bandage',driver='screwdriver',hand='inventory';
const labels={splinter:'木片',bandage:'绷带',screwdriver:'螺丝刀'};
const loose=(s,id)=>s.objects.find(o=>o.itemId===id);

export async function playRimCargo({page,touch,entry,tool,load,checkpoint,perform,point,until,
  click,menu,state,tick,shot,records,road}){
  let start;
  const f=()=>page.keyboard.press('f');
  function check(s){
    assert.equal(s.score,start.score);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(s.turns-start.counters.desert_clock_arrival_turn)*15);
  }
  async function act(command,to,trigger,name){
    await tick(560);
    const {s,lines}=await perform(command,Array.isArray(trigger)?()=>point(...trigger):trigger,
      {to,delta:1,screenshot:name});
    assert.equal(s.room,to);check(s);return lines.join('');
  }
  async function save(name,changes={}){
    const saved=await checkpoint(name);
    for(const id of ['watch','shroud','binoculars','spade','ruby','paper_bird','cage',wood,cloth,driver])
      assert.equal(saved.itemLoc[id],changes[id]??start.itemLoc[id],name+' '+id);
    await shot(name);check(await state());
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function select(id){
    if((await state()).heldItem===id)return;
    await bag();
    const button=page.getByRole('button',{name:labels[id],exact:true});
    if(touch)await button.tap();else await button.click();
    assert.equal((await state()).heldItem,id);
  }
  async function move(x,y){
    const before=await state();await point(x,y);
    const s=await until(v=>!v.navigation.path.length&&Math.hypot(v.player.x-x,v.player.y-y)<6,'接近 '+[x,y]);
    assert.equal(s.turns,before.turns);return s;
  }
  async function approach(o){
    for(let i=0;i<56;i++){
      const s=await state();
      if(s.nearby===o.label)return f();
      assert.equal(s.mode,'exploring');
      const dx=o.x-s.player.x,dy=o.y-s.player.y;
      const key=Math.abs(dx)>Math.abs(dy)?dx>0?'d':'a':dy>0?'s':'w';
      await page.keyboard.down(key);
      try{await tick(Math.hypot(dx,dy)>15?32:12);}finally{await page.keyboard.up(key);}
    }
    assert.fail('不能靠近 '+o.label);
  }
  async function begin(id){
    start=await load(id===driver?tool:entry);
    assert.equal(start.turns,id===driver?273:244);
    assert.equal(start.itemLoc[id],hand);
    if(id===driver){
      await act('e','front_deck',[453,147]);await act('e','front_yard',[310,133]);
      await road('se',bank,{to:bank,delta:1});
    }
    await act('u',rim,[235,128]);
  }
  async function toss(id){
    await select(id);
    const water=(await state()).objects.find(o=>o.id==='edge_reservoir:view-water');
    assert.ok(water);
    const command='put '+id+' in water';
    const message=await act(command,rim,async()=>{
      if(touch)await point(146,63);else await approach(water);
      const cast=await until(v=>v.lastCommand===command&&v.mode==='dialogue',command);
      assert.equal(cast.player.facing,'up');
      await tick(170);await shot(id+'-cast');
      await tick(260);await shot(id+'-splash');
    });
    assert.ok(message.includes(labels[id]+'沉入浑浊的池水'));
    const s=await state();assert.ok(!s.inventory.includes(id));assert.ok(!loose(s,id));
  }
  async function depth(command,dark=false){
    const obj=(await state()).objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(obj,command);
    return act(command,command==='u'?pool:bottom,touch?
      dark?()=>click('#surface-water'):[obj.pointerShape.x,obj.pointerShape.y]:f);
  }
  async function dive(){
    await act('n',pool,[236,129]);return depth('d');
  }
  async function pickup(id,room){
    // The screwdriver has already been identified under the workbench paper.
    for(const verb of id===driver?['take']:['examine','take']){
      const o=loose(await state(),id);assert.ok(o,id+' 必须可见');
      const message=await act(verb+' '+id,room,touch?[o.pointerShape.x,o.pointerShape.y]:()=>approach(o),room+'-'+id+'-'+verb);
      if(id===cloth&&verb==='examine')assert.match(message,/宽宽的灰布/);
      if(room===bottom&&verb==='take')assert.equal(message.includes('快憋不住'),id!==driver);
    }
    const s=await state();assert.ok(s.inventory.includes(id));assert.ok(!loose(s,id));
  }
  async function recover(id){
    await dive();
    const s=await state();assert.deepEqual(s.objects.filter(o=>o.itemId).map(o=>o.itemId),[id]);
    await shot(id+'-lit-bottom');await pickup(id,bottom);
    await move(378,166);await depth('u');
    await act('s',rim,[236,222]);await act('d',bank,[234,222]);
    await save(id+'-back-on-shore');
  }

  await begin(wood);await select(wood);await bag();
  assert.match(await act('drop splinter',rim,()=>click('#inventory-drop')),/木片放在脚边/);
  const before=await state(),o=loose(before,wood);assert.ok(o);
  assert.ok(Math.abs(o.x-before.player.x)>=17,'木片需落在身侧');
  const at=[o.x,o.y];records.push({at,player:before.player});
  await save('wood-on-rim',{splinter:rim});
  await toss(cloth);
  await save('cloth-in-water',{splinter:rim,bandage:bottom});
  assert.match(await dive(),/漆黑|黑暗/);
  const dark=await state();assert.equal(dark.nearby,'浮上水面');
  assert.deepEqual(dark.objects.flatMap(t=>t.actions.map(a=>a.command)),['u']);
  assert.equal(await page.locator('#surface-water').isVisible(),touch);
  await save('bottom-without-light',{splinter:rim,bandage:bottom});
  await depth('u',true);await act('s',rim,[236,222]);
  const found=loose(await state(),wood);assert.ok(found);assert.deepEqual([found.x,found.y],at);
  await shot('back-to-light');await pickup(wood,rim);await recover(cloth);
  for(const id of [wood,driver]){
    await begin(id);await toss(id);
    await save(id+'-in-water',{[id]:bottom});
    await recover(id);
  }
}
