import assert from 'node:assert/strict';

const mill='under_windmill',landing='windmill',pool='reservoir',bottom='underwater';
const ladder=[274,110];
const hit={'examine windmill':[285,42],'examine water':[70,131],'look down':[287,186]};

export async function playMillFoot({page,touch,entry,south,load,checkpoint,perform,road,point,
  until,click,state,tick,shot,records}){
  let side,pack;
  function check(s,turn,room=mill){
    assert.equal(s.room,room);assert.equal(s.turns,turn);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-165)*15);
    if(!s.flags.includes('binoculars_broken')){
      assert.equal(s.score,30);assert.deepEqual(s.inventory,pack);
      if(room===mill)assert.equal(s.roadrunner.visible,true);
    }
  }
  async function start(from){
    side=from;
    const saved=await load(side==='north'?entry:south),s=await state();
    assert.equal(saved.itemLoc.binoculars,landing);pack=s.inventory;
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
    check(s,235);assert.deepEqual([s.player.x,s.player.y],side==='north'?[104,49]:[110,247]);
    records.push({side,turn:s.turns,player:s.player});
  }
  async function save(name,room=mill,glasses=landing){
    const before=await state(),saved=await checkpoint(name);
    assert.equal(saved.itemLoc.binoculars,glasses);
    const s=await state();check(s,before.turns,room);await shot(name);
    return s;
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<9;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法选中 '+selector);
  }
  async function target(command){
    if(touch)return point(...hit[command]);
    const s=await state(),obj=s.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(obj,command);
    if(s.nearby!==obj.label){
      const sand=command==='look down';
      await point(obj.x,obj.y-(sand?14:0));
      let near=await until(v=>!v.navigation.path.length,command);
      if(sand&&near.nearby!==obj.label){
        await page.keyboard.down('s');
        try{near=await until(v=>v.nearby===obj.label,'走向脚下沙地');}
        finally{await page.keyboard.up('s');}
      }
      assert.equal(near.nearby,obj.label);check(near,s.turns);
    }
    await page.keyboard.press('f');
  }
  async function view(command,selector,caption,next){
    const before=await state(),lines=[];
    if(selector)await choose('#'+selector);else await target(command);
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1);assert.equal(s.lastCommand,command);
    if(command==='examine windmill')assert.equal(s.player.facing,'up');
    if(command==='examine water')assert.equal(s.player.facing,'left');
    for(let i=0;i<18;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    const bird=s.objects.find(o=>o.id==='companion:roadrunner');
    records.push({command,turn:s.turns,player:s.player,bird:[bird.x,bird.y],lines,buttons});
    await tick(320);await shot(side+'-'+command.replaceAll(' ','-'));
    const [canvas,dialogue]=await Promise.all(['canvas','#dialogue'].map(id=>page.locator(id).boundingBox()));
    for(const [actor,offset] of [[bird,7],[s.player,18]]){
      const y=canvas.y+(actor.y-offset)*canvas.height/288;
      assert.ok(y<dialogue.y||y>dialogue.y+dialogue.height,side+' '+command+' 对话遮挡');
    }
    assert.match(lines.join(''),caption);
    if(next)assert.ok(buttons.includes(next),next);
    else if(touch)await click('#next');else await page.keyboard.press('f');
  }
  async function act(command,tap,to,delta=1){
    const before=await state();await tick(560);
    const {s,lines}=await perform(command,()=>point(...tap),{to,delta});
    check(s,before.turns+delta,to);return lines.join('');
  }
  const contact=[['touch','touch ladder',/摆弄梯子也没什么用/],['listen','listen to ladder',/木梯没有发出声响/]];
  const surroundings=[['behind','look behind ladder',/梯子后面什么也没有/],['under','look under ladder',/梯子下面没什么异样/]];
  async function inspectLadder(actions){
    for(const [id,command,caption] of actions){
      await view('examine windmill',null,/方形木台/,'foot-ladder');
      await view('examine ladder','foot-ladder',/梯子.*风车/,'rung-'+id);
      await view(command,'rung-'+id,caption);
    }
  }
  for(const from of ['north','south']){
    const north=from==='north';
    await start(from);await inspectLadder(north?surroundings:contact);
    await start(from);await inspectLadder(north?contact:surroundings);
    const detail=north?'under':'behind';
    await view('examine windmill',null,/方形木台/,'foot-'+detail);
    await view('look '+detail+' windmill','foot-'+detail,/风车.*(后|下)/);
    await view('examine water',null,/浑浊/,'mill-pool');
    await view('look in reservoir','mill-pool',/盛满/);
    await view('look down',null,/地面上有一只走鹃/,'mill-west');
    await view('look west','mill-west',/水池|水库/);
    await save(side+'-before-climb');
    await act('u',ladder,landing);await save(side+'-landing',landing);
    await act('d',[313,185],mill);await save(side+'-down');
    const to=side+'_reservoir';
    const {s}=await road(north?'nw':'sw',to,{delta:20,to});
    check(s,269,to);assert.deepEqual([s.player.x,s.player.y],north?[448,231]:[428,62]);
    await save('returned-'+side,to);
  }

  await start('south');await act('u',ladder,landing);
  await save('early-intact-landing',landing);
  assert.match(await act('take binoculars',[174,110],pool,0),/倾翻|翻折/);
  await act('d',[333,141],bottom);await act('take binoculars',[320,161],bottom);
  await point(357,181);await until(s=>!s.navigation.path.length,'离开水底物件');
  await act('u',[357,181],pool);
  await act('s',[236,222],'edge_reservoir');await act('d',[234,222],'south_reservoir');
  await road('ne',mill,{to:mill,delta:20});
  const broken=await save('broken-mill',mill,'inventory');
  assert.equal(broken.score,31);assert.equal(broken.turns,261);
  assert.ok(broken.flags.includes('binoculars_broken'));
  assert.ok(!broken.objects.some(o=>o.id==='under_windmill:passage:u'));
  const first=broken.objects.find(o=>o.id==='under_windmill:ladder').actions[0].command;
  if(first==='examine ladder')await act(first,ladder,mill);
  assert.match(await act('climb ladder',ladder,mill),/损坏|无法爬/);
  await save('broken-stayed-below',mill,'inventory');
}
