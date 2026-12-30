import assert from 'node:assert/strict';

// The T68 save already has a running ferry. Do not synchronize it to
// the sundial artificially: crossing the arbor changes which boat arrives.
export async function playCurrent(ctx,route,{step,road,wait,watch,vessel}){
  const {state,saved,point,page,touch,click,tick,shot,until,records,mark,choose}=ctx;
  const mode=route.split('-').at(-1);
  const turned=mode==='fog'||mode==='flip';
  const river='the_river',stairs='bottom_of_stairs',bend='the_bend';
  const time=async n=>assert.equal((await saved()).counters.vertex_shadow_tick,n);
  const key=k=>page.keyboard.press(k);
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const shade=s=>s.objects.find(o=>o.id===s.room+':shadow');
  const rest=async(room,values)=>{
    for(const value of values){await step('wait',wait,room);await time(value);}
  };
  async function observe(){
    const a=await state(),target=shade(a);
    assert.ok(target,a.room);
    if(a.ferry?.onboard&&!touch){
      await key('ArrowUp');
      assert.equal((await state()).nearby,'长影');
      await key('f');
    }else await point(target.x,target.y);
  }
  async function pursue(){
    const a=await state();
    await observe();
    const b=await until(s=>s.turns===a.turns+1,'细看长影');
    assert.equal(b.lastCommand,'examine shadow');
    assert.match(b.dialogue.text,/向南/);
    records.push({command:b.lastCommand,from:a.room,to:b.room,turns:b.turns,score:b.score});
    for(let i=0;i<6&&!await page.locator('#follow-shade').isVisible();i++)await click('#next');
    assert.ok(await page.locator('#follow-shade').isVisible());
    return step('follow shadow',async()=>{
      if(touch)return click('#follow-shade');
      await key('ArrowRight');await key('f');
    },river);
  }
  await go('nw',stairs);
  if(touch)await page.setViewportSize({width:320,height:568});
  if(turned){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  await step('u',[245,102],'vertex');
  await step('pull lever',[180,135],'vertex');
  await step('d',[200,222],stairs);
  if(mode==='pass'){
    await go('se',river);
    await rest(river,[139,143,145,146,147]);
    assert.ok(!shade(await state()));
  }else{
    await go(turned?'w':'e',bend);
    await rest(bend,[142,143,146]);
    await step('look',watch,bend);
    await time(147);
    const sight=await pursue();
    assert.match(sight,/边缘/);
    await time(149);
    const first=await state();
    assert.equal(first.flipped,turned);
    assert.ok(shade(first));
    await shot('arrival');await mark('edge');
    if(mode==='watch'){
      await rest(river,[150,151,152,153,154,155,156,159,162,163,164,165,166,167,168]);
      await shot('last');
      await rest(river,[0]);
      assert.ok(!shade(await state()));
      return mark('dawn');
    }
    const stopped=await pursue();
    await time(151);
    assert.match(stopped,/树篱/);
    assert.ok(!(await state()).ferry.onboard);
    await shot('hedge');
    await rest(river,turned?[152,153,154]:[152]);
  }
  assert.ok((await state()).ferry.docked);
  await step('enter dory',()=>vessel('ferry'),river);
  assert.ok((await state()).ferry.onboard);
  const boarded=mode==='pass'?148:turned?155:153;
  await time(boarded);
  await mark('seated');
  assert.equal(Boolean(shade(await state())),mode!=='pass');
  await shot('seated');
  if(mode==='bank'||mode==='flip'){
    const refused=await pursue();
    assert.match(refused,/还在船上/);assert.match(refused,/岸上/);
    await time(boarded+2);
    assert.ok(!(await state()).ferry.onboard);
    assert.ok(shade(await state()));
    return mark('returned');
  }
  if(mode==='coin'){
    const warning=await step('examine shadow',observe,river);
    assert.match(warning,/不耐烦/);
    await time(154);
    await mark('last-chance');
  }
  await choose(/^银币/);
  const paid=await step('give silver coin to oarsman',()=>vessel('oarsman'),'sand_bar');
  const arrival=mode==='coin'?155:mode==='fog'?156:149;
  await time(arrival);
  if(mode==='pass')assert.doesNotMatch(paid,/影子的边缘/);
  assert.equal(Boolean(shade(await state())),arrival<156);
  await shot('sand');await mark('sand');
}
