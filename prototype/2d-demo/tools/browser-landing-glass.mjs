import assert from 'node:assert/strict';

const landing='windmill',base='under_windmill',pool='reservoir',bottom='underwater';
const optics='examine binoculars',strap='examine strap',boards='examine planks',reach='take binoculars';
const checkClock=(s,turn)=>{
  assert.equal(s.turns,turn);
  assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-165)*15);
};

export async function playLandingGlass({page,touch,entry,north,load,checkpoint,perform,point,
  until,click,state,tick,shot,records}){
  async function start(file=entry){
    const saved=await load(file),s=await state();
    assert.equal(saved.counters.windmill_strain,1);
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
    assert.equal(saved.itemLoc.binoculars,landing);
    assert.equal(s.room,landing);assert.equal(s.score,30);checkClock(s,file===north?248:236);
    records.push({entry:s.room,turn:s.turns,player:s.player});
  }
  async function save(name,strain,room,location=landing){
    const packet=await checkpoint(name);
    assert.equal(packet.counters.windmill_strain,strain);
    assert.equal(packet.itemLoc.binoculars,location);
    assert.equal(packet.room,room);
    assert.equal(packet.flags.includes('binoculars_broken'),strain===4);
    assert.ok(!Object.hasOwn(packet.itemLoc,'strap'));
    await shot(name);
  }
  const close=()=>touch?click('#next'):page.keyboard.press('f');
  async function choose(id){
    if(touch)return click('#'+id);
    for(let i=0;i<9;i++){
      await page.keyboard.press('Tab');
      if(await page.locator('#'+id+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail(id+' 不可用');
  }
  async function observe(command,button,needed,caption,photo){
    const before=await state();
    if(button)await choose(button);
    else if(touch)await point(...(command===boards?[232,154]:[185,125]));
    else{
      const item=before.objects.find(o=>o.actions?.some(a=>a.command===command));
      assert.ok(item,command);
      await point(item.x,item.y);
      const near=await until(s=>!s.navigation.path.length&&s.nearby===item.label,command);
      checkClock(near,before.turns);assert.equal(near.mode,'exploring');
      await page.keyboard.press('f');
    }
    let s=await until(v=>v.mode==='dialogue'&&v.turns>before.turns,command);
    const lines=[];
    for(let i=0;i<12;i++){
      assert.equal(s.room,landing);assert.equal(s.lastCommand,command);checkClock(s,before.turns+1);
      lines.push(s.dialogue.text);
      if(s.dialogue.page===1&&photo){await tick(350);await shot(photo);}
      if(s.dialogue.page===s.dialogue.total)break;
      await close();s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turn:s.turns,player:s.player,lines,buttons});
    assert.match(lines.join(''),caption);
    assert.match(lines.join(''),command===strap?/弯去|撑不了/:/呻吟/);
    assert.ok(buttons.includes(needed),needed);
    if(photo)await shot(photo+'-choices');
  }
  async function act(command,target,to,delta=1){
    const before=await state();await tick(560);
    const {s,lines}=await perform(command,async()=>{
      if(Array.isArray(target))await point(...target);else await choose(target);
      if(target==='optics-reach'){
        const {narrative}=await until(v=>v.narrative.currentEvent==='ranch_fall'&&v.narrative.elapsed>=.9,'木台翻折');
        assert.equal(narrative.sceneRoom,landing);
        await shot('strap-mid-fall');
        records.push({event:narrative.currentEvent,seconds:narrative.elapsed});
      }
    },{to,delta});
    assert.equal(s.room,to);checkClock(s,before.turns+delta);
    if(to===pool&&before.room!==bottom){
      assert.match(lines.join(''),/倾翻|翻折/);
      assert.ok(s.flags.includes('binoculars_broken'));assert.equal(s.score,30);
    }
    return lines.join('');
  }
  async function inspectPair(photo=false){
    await observe(optics,null,'optics-strap',/望远镜.*挂带/,photo&&'inspect-optics');
    await observe(strap,'optics-strap','optics-reach',/挂带.*望远镜|望远镜.*挂带/,photo&&'inspect-strap');
  }

  await start();await shot('intact-at-entry');
  await act(reach,[174,110],pool,0);await save('direct-fall',4,pool,bottom);

  await start();await observe(boards,null,'boards-listen',/木板/,'inspect-planks');
  const warnings=await act('listen to planks','boards-listen',pool);
  assert.match(warnings,/弯去|撑不了/);
  await save('planks-gave-way',4,pool,bottom);

  // At strain two a retreat and a second ascent leave one final warning.
  await start();await observe(optics,null,'optics-strap',/望远镜.*挂带/);
  await close();await save('first-warning',2,landing);
  await act('d',[313,185],base);await save('first-retreat',2,base);
  assert.match(await act('u',[274,110],landing),/弯去|撑不了/);
  await save('last-chance',3,landing);

  // At strain three the same ascent folds the landing on arrival.
  await start();await inspectPair();await close();
  await save('after-strap',3,landing);
  await act('d',[313,185],base);await save('retreated-from-strap',3,base);
  await act('u',[274,110],pool);await save('reclimb-fall',4,pool,bottom);

  await start(north);await inspectPair();await close();
  await act('d',[313,185],base);await save('north-retreated',3,base);

  await start();await inspectPair(true);
  await act(reach,'optics-reach',pool,0);await save('optics-fall',4,pool,bottom);
  await act('d',[333,141],bottom);await act(reach,[320,161],bottom);
  assert.equal((await state()).score,31);
  await point(357,181);await until(s=>!s.navigation.path.length,'离开水底物件');
  await act('u',[357,181],pool);await act('s',[236,222],'edge_reservoir');
  await act('d',[234,222],'south_reservoir');
  await save('optics-on-shore',4,'south_reservoir','inventory');
  checkClock(await state(),243);
}
