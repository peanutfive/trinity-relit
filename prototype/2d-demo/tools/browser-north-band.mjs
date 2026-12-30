import assert from 'node:assert/strict';
import {dialPoint} from '../dial-inspection.js';

export async function playFen(ctx,route,{step,road,wait,watch}){
  const {state,point,page,touch,shot,tick,mark,click,until,records,saved}=ctx;
  const variant=route.split('-').at(-1);
  const flipped=['plant','mirror','edge','face'].includes(variant);
  const bank=['rim','edge','wall','face'].includes(variant);
  const fen='north_bog',bog='south_bog',brink='chasms_brink',stairs='bottom_of_stairs';
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const time=async()=> (await saved()).counters.vertex_shadow_tick;
  const shadow=s=>s.objects.find(o=>o.id===s.room+':shadow');
  async function observe(target,command,choice){
    const a=await state();
    const [x,y]=target.focusPoint??[target.pointerShape.x,target.pointerShape.y];
    await point(x,y);
    const b=await until(s=>s.turns===a.turns+1,command);
    assert.equal(b.lastCommand,command);
    records.push({command,from:a.room,to:b.room,turns:b.turns,score:b.score});
    for(let i=0;i<6&&!await page.locator(choice).isVisible();i++)await click('#next');
    assert.ok(await page.locator(choice).isVisible());
  }
  async function follow(to){
    const before=await state();
    await observe(shadow(before),'examine shadow','#follow-shade');
    return step('follow shadow',async()=>{
      if(touch)return click('#follow-shade');
      await page.keyboard.press('ArrowRight');await page.keyboard.press('f');
    },to,s=>{
      if(before.room!==to)assert.ok(s.navigation.arrival.matched);
      assert.equal(s.score,before.score);
    });
  }
  await go('nw',stairs);
  if(touch)await page.setViewportSize({width:320,height:568});
  if(flipped){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  assert.equal((await state()).flipped,flipped);
  const east=flipped?'w':'e',west=flipped?'e':'w';
  if(['plant','jaws'].includes(variant)){
    await go(flipped?'ne':'nw',fen);
    const trap=(await state()).objects.find(o=>o.id===fen+':flytrap');
    assert.equal(trap.x,flipped?196:284);
    await observe(trap,'examine flytrap','#flytrap-touch');
    await step('touch flytrap',()=>click('#flytrap-touch'),fen);
    assert.equal((await state()).northBogTrap.open,false);
    await shot('jaws');await mark('snap');
    await go('n','promontory');await go('s',fen);
    await go(east,brink);await go(west,fen);
    await go('s'+west,'waterfall');await go('n'+east,fen);
    await go('s'+east,stairs);
    return mark('return');
  }
  await step('u',[245,102],'vertex');
  await step('turn ring',[286,132],'vertex',async()=>{
    const {x,y,radius}=(await until(s=>s.dialInspection,'转盘')).dialInspection.box;
    const p=dialPoint(bank?2:1,radius*.77,flipped);
    await point(x+p.x,y+p.y);
    assert.equal((await state()).dialInspection.selection,bank?3:2);
  });
  assert.equal(await time(),bank?57:31);
  await step('pull lever',[180,135],'vertex');await step('d',[200,222],stairs);
  let bubble=false;
  if(bank){
    const cliff='under_cliff',rim='craters_edge';
    await go('n'+west,fen);
    await go(east,brink);
    assert.equal(await time(),61);
    assert.ok(!shadow(await state()));
    await reach(71,brink);
    assert.ok(shadow(await state()));
    await reach(81,brink);
    await shot('near-bank');await mark('near');
    await reach(94,brink);
    await step('look',watch,brink);
    await follow(cliff);
    assert.equal(await time(),97);
    await shot('below');await mark('below');
    if(['rim','edge'].includes(variant)){
      await follow(rim);
      assert.equal(await time(),99);
      assert.ok(!shadow(await state()));
      await go(west,cliff);
      await go(west,brink);
      assert.ok(!shadow(await state()));
    }else{
      await reach(102,cliff);
      await step('look',watch,cliff);
      const msg=await follow(cliff);
      assert.match(msg,/峭壁/);
      assert.equal(await time(),105);
      await shot('refused');await mark('wall');
      await go('s'+east,'moor');
      assert.equal(await time(),106);
    }
    return mark('far');
  }
  await go(west,bog);
  for(let i=0;i<3;i++)await step('look',watch,bog);
  assert.equal(await time(),37);
  await follow(fen);assert.equal(await time(),39);
  await mark('arrival');
  // Bubbles may shorten any wait, including one with a stationary dial.
  async function reach(value,room=fen){
    while(await time()<value){
      const start=await time();
      await step('wait',wait,room,async s=>{
        if(!bubble&&s.dialogue?.text.includes('肥皂泡')){
          await tick(720);await shot('passing');bubble=true;
        }
      });
      assert.ok(await time()>start&&await time()-start<=4);
    }
    assert.equal(await time(),value);
  }
  await reach(45);
  await shot('incoming');
  const stop=await follow(fen);
  assert.match(stop,/树木/);
  assert.equal(await time(),47);
  await shot('trees');
  await reach(60);
  for(let i=0;i<3;i++)await step('look',watch,fen);
  assert.match(await follow(fen),/树木/);
  assert.equal(await time(),65);
  assert.ok(bubble);await mark('turn');
  await reach(68);
  await step('look',watch,fen);
  await follow(brink);
  assert.equal(await time(),71);
  await go(west,fen);
  assert.ok(!shadow(await state()));
  await mark('home');
}
