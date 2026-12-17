import assert from 'node:assert/strict';

const yard='front_yard';
const shores=[
  {side:'north',dir:'ne',back:'sw',arrival:[45,229],returnAt:[308,46],water:[234,178],mill:[452,113]},
  {side:'south',dir:'se',back:'nw',arrival:[55,77],returnAt:[425,245],water:[240,48],mill:[409,81]},
];

export async function playBothBanks({page,touch,entry,early,load,checkpoint,perform,road,point,
  until,click,state,tick,shot,records,file}){
  let pack;
  function check(s,room,turn){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,35);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-201)*15);
    assert.equal(s.roadrunner.birdRoom,room);assert.ok(s.roadrunner.visible);
    assert.deepEqual(s.inventory,pack);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法选中 '+selector);
  }
  async function cross(dir,to,turn,arrival,name){
    const {s}=await road(dir,to,{to,delta:1});
    check(s,to,turn);assert.deepEqual([s.player.x,s.player.y],arrival);
    const saved=await checkpoint(name);assert.equal(saved.itemLoc.watch,'worn');
    check(await state(),to,turn);await shot(name);
  }
  async function explore(shore,id,command,caption,ladder=false){
    const room=shore.side+'_reservoir',name=shore.side+'-'+(ladder?'early-':'')+id;
    const water=id==='shore-listen',inspect=water?'examine water':'examine windmill';
    const turn=ladder?314:320,before=await state();check(before,room,turn);
    const target=before.objects.find(o=>o.actions?.some(a=>a.command===inspect));
    const bird=before.objects.find(o=>o.id==='companion:roadrunner');
    assert.ok(target);assert.ok(bird);
    assert.ok(Math.hypot(target.x-bird.x,target.y-bird.y)>22,'走鹃不能占据观察点');
    records.push({name,bird:[bird.x,bird.y],feet:[target.x,target.y]});
    if(touch)await point(...(water?shore.water:shore.mill));
    else{
      await point(target.x,target.y);
      const near=await until(s=>!s.navigation.path.length,'走近'+name);
      assert.equal(near.nearby,target.label);await page.keyboard.press('f');
    }
    let s=await until(s=>s.mode==='dialogue'&&s.turns===turn+1,inspect);
    check(s,room,turn+1);assert.equal(s.lastCommand,inspect);
    assert.equal(s.player.facing,water?(shore.side==='north'?'down':'up'):'right');
    await tick(430);await shot(name+'-inspect');
    const lines=[];
    for(let i=0;i<12;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    assert.match(lines.join(''),water?/踮.*浑浊/:/方形|方台/);
    assert.ok(await page.locator('#'+id).isVisible(),id);
    records.push({command:inspect,player:s.player,lines});
    if(ladder){
      for(const [button,cmd,pattern,following] of [
        [id,command,caption,'mill-ladder'],['mill-ladder','examine ladder',/梯子.*风车/,'mill-reach'],
      ]){
        const before=await state();await choose('#'+button);
        const v=await until(v=>v.mode==='dialogue'&&v.lastCommand===cmd,cmd);
        check(v,room,before.turns+1);
        assert.match(v.dialogue.text,pattern);assert.ok(await page.locator('#'+following).isVisible());
        records.push({command:cmd,turn:v.turns,text:v.dialogue.text});
        await shot(shore.side+'-early-'+button);
      }
      const attempt=await perform('climb ladder',()=>choose('#mill-reach'),{to:room,delta:1,screenshot:shore.side+'-cannot-reach'});
      check(attempt.s,room,318);assert.match(attempt.lines.join(''),/太远|爬不到/);
      return;
    }
    const result=await perform(command,async()=>{
      await choose('#'+id);
      const detail=await until(v=>v.mode==='dialogue'&&v.lastCommand===command,command);
      assert.match(detail.dialogue.text,caption);
      records.push({command,detail:detail.dialogue.text});
      await tick(300);await shot(name);
      if(touch)await click('#next');else await page.keyboard.press('f');
      await until(v=>v.desertFlare===3&&v.desertFlareDrawn,'第 322 回合的亮光');
      assert.equal(await page.locator('#choices button').count(),0);
      await tick(450);await shot(name+'-flash');
    },{to:room,delta:1});
    check(result.s,room,322);
    assert.match(result.lines.join(''),/第二道亮光/);
  }
  for(const shore of shores){
    await load(entry);const first=await state();pack??=first.inventory;check(first,yard,319);
    const room=shore.side+'_reservoir',name='early-'+shore.side+'-bank';
    await cross(shore.dir,room,320,shore.arrival,name);
    await explore(shore,'shore-listen','listen to water',/静|声|动静/);
    await cross(shore.back,yard,323,shore.returnAt,'yard-from-'+shore.side+'-bank');
    for(const options of [
      ['mill-behind','look behind windmill',/风车.*后/],
      ['mill-under','look under windmill',/风车.*(下|底)/],
      ['mill-listen','listen to windmill',/静|声|动静/],
    ]){
      await load(file(name));await explore(shore,...options);
    }
  }
  // 第 322 回合会被照明弹中断。从更早的东南房实走同一路线以查看木梯。
  await load(early);check(await state(),'se_room',311);
  await perform('e',()=>point(438,142),{to:'front_deck',delta:1});
  await perform('e',()=>point(310,133),{to:yard,delta:1});
  check(await state(),yard,313);await checkpoint('yard-before-ladder');
  for(const shore of shores){
    await load(file('yard-before-ladder'));
    await cross(shore.dir,shore.side+'_reservoir',314,shore.arrival,'before-ladder-'+shore.side);
    await explore(shore,'mill-under','look under windmill',/风车.*(下|底)/,true);
  }
}
