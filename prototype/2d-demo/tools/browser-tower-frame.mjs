import assert from 'node:assert/strict';

const foot='base_of_tower',landing='tower_landing',nw='nw_of_tower';
const frame=['#frame-ladder','#frame-platform','#frame-ropes'],ropes=['#cable-reach','#cable-listen'];
const responses=[
  ['examine ladder',/梯子一直通向塔上/],
  ['examine platform',/看不见.*平台/],
  ['examine ropes',/摇晃/],
  ['pull rope',/够不到/],
  ['listen to rope',/没.*声/]
];

export async function playTowerFrame({page,touch,entry,late,load,checkpoint,perform,prop,
  point,until,click,state,tick,shot,records,finishEnding}){
  let first;
  function check(s){
    assert.deepEqual(s.inventory,first.inventory);assert.equal(s.score,first.score);
    assert.equal(s.desertClock.seconds,first.desertClock.seconds+15*(s.turns-first.turns));
    if(s.room!==foot)return;
    for(const dir of ['n','ne','e','se','s','sw','w','nw'])
      assert.ok(s.exits.some(e=>e.dir===dir),'缺少地面出口 '+dir);
    assert.ok(s.objects.some(o=>o.id==='tower:case'));
    assert.ok(s.roadrunner.visible);
    if(s.routeMarker){
      const {left,top,width,height}=s.routeMarker,{x,y}=s.player;
      const covers=(px,py,w,h)=>px+w>=left&&px-w<=left+width&&py+h>=top&&py-h<=top+height;
      assert.ok(!covers(x,y-51,9,9),'西北路标遮住角色面部');
      assert.ok(!covers(55,92,4,4),'西北路标遮住悬绳触点');
    }
  }
  async function start(file){
    const saved=await load(file);
    first=await state();check(first);
    assert.equal(first.turns,file===late?318:221);assert.equal(first.score,file===late?36:31);
    assert.equal(saved.counters.desert_clock_arrival_turn,file===late?201:212);
    records.push({file,turns:first.turns,score:first.score});
  }
  async function save(name,exposure){
    const saved=await checkpoint(name);
    assert.equal(saved.counters.tower_exposure,exposure);
    assert.equal(saved.itemLoc.ruby,'tower_ruby_box');
    check(await state());await shot(name);
  }
  async function walk(key,test){
    for(let i=0;i<90;i++){
      if(test((await state()).player))return;
      await page.keyboard.down(key);
      try{await tick(16);}finally{await page.keyboard.up(key);}
    }
    assert.fail('钢塔附近行走受阻 '+key);
  }
  async function focus(tower){
    if(touch)return tower?point(88,78):point(55,92);
    if((await state()).player.x>200){
      await point(153,181);await until(s=>!s.navigation.path.length,'走到塔下');
    }
    if(tower){
      await walk('d',p=>p.x>=153);await walk('w',p=>p.y<=157);
      await walk('a',p=>p.x<=148);
    }else{
      // From the northwest fork first follow its slope back to the junction.
      if((await state()).player.x<72){
        await walk('d',p=>p.x>=60);
        await page.keyboard.down('s');
        try{await walk('d',p=>p.x>=81);}finally{await page.keyboard.up('s');}
      }
      await walk('a',p=>p.x<=82);await walk('s',p=>p.y>=162);
      await walk('w',p=>p.y<=158);
    }
    const {nearby}=await state();assert.equal(nearby,tower?'钢塔':'悬绳');
    await page.keyboard.press('f');
  }
  async function choose(id){
    if(touch)return click(id);
    for(let i=0;i<3;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(id+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('未能聚焦 '+id);
  }
  async function inspect(index){
    const tower=index<3,options=tower?frame:ropes;
    const selector=tower?frame[index]:ropes[index-3];
    const before=await state(),lines=[];
    await focus(tower);
    let s=await until(v=>v.mode==='dialogue','塔下观察');
    check(s);assert.equal(s.turns,before.turns+1);
    assert.equal(s.lastCommand,tower?'examine tower':'examine ropes');
    for(let i=0;i<15;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    assert.match(lines.join(''),tower?/钢塔高耸/:/摇晃/);
    for(const id of options)assert.ok(await page.locator(id).isVisible(),id);
    records.push({command:s.lastCommand,turns:s.turns,player:s.player,lines});
    await shot('frame-'+s.turns);
    const [command,reply]=responses[index];
    const result=await perform(command,()=>choose(selector),{to:foot,delta:index===1?0:1,
      screenshot:selector.slice(1)+'-'+s.turns});
    check(result.s);assert.match(result.lines.join(''),reply);
  }
  await start(entry);
  for(const index of [0,1,2,3,4])await inspect(index);
  await save('after-hanging-ropes',3);
  await point(177,150);
  const north=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='n','沿北路接近路牌');
  check(north);assert.equal(north.turns,230);
  records.push({approach:'n',player:north.player,routeMarker:north.routeMarker});
  await shot('north-sign');
  const box=await perform('examine box',()=>point(175,168),{delta:1,to:foot,screenshot:'case-clear'});
  check(box.s);assert.match(box.lines.join(''),/挂锁.*红宝石/);
  for(const [dir,to,x,y] of [['nw',nw,16,131],['se',foot,461,236]]){
    await tick(540);
    const start=await state();
    await point(x,y);
    const sign=await until(s=>s.routeMarker?.exit?.dir===dir&&!s.navigation.path.length,'远点探路 '+dir);
    assert.equal(sign.room,start.room);assert.equal(sign.turns,start.turns);
    assert.deepEqual(sign.desertClock,start.desertClock);
    const result=await perform(dir,()=>point(x,y),{to,delta:20});
    const {routeMarker,player}=result.s;
    records.push({arrival:to,player,routeMarker});await shot('road-'+dir);
    check(result.s);
  }
  await save('tower-path-return',3);
  await inspect(4);
  // This descent included a stop to examine the cables. Going back up
  // already reaches the fourth exposed turn on the landing.
  const before=await state();
  const ending=await perform('u',()=>prop(foot+':passage:u'),{to:landing,delta:1});
  assert.equal(ending.s.mode,'ending');assert.match(ending.lines.join(''),/车灯/);
  await finishEnding(ending.s,before,'frame-exposure');

  await start(late);await inspect(1);await save('before-frame-ascent',2);
  const up=await perform('u',()=>prop(foot+':passage:u'),{to:landing,delta:2});
  check(up.s);assert.equal(up.s.turns,321);
  await save('frame-landing',3);
  const down=await perform('d',()=>prop(landing+':passage:d'),{to:foot,delta:1});
  check(down.s);assert.equal(down.s.turns,322);assert.match(down.lines.join(''),/第三道/);
  await save('frame-return',3);
}
