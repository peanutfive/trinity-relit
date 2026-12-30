import assert from 'node:assert/strict';
import {dialPoint} from '../dial-inspection.js';

// All changes of bearing, time and handedness happen through player controls.
export async function playWood(ctx,route,{step,road,wait,watch}){
  const {state,point,click,touch,mark,shot,until,tick,page,saved,records}=ctx;
  const which=route.split('-').at(-1);
  const turned=['flip','fork'].includes(which);
  const forest='forest_clearing',bog='south_bog',bend='the_bend',stairs='bottom_of_stairs';
  const go=(dir,to)=>step(dir,()=>road(dir),to);
  const time=async value=>assert.equal((await saved()).counters.vertex_shadow_tick,value);
  const find=s=>s.objects.find(o=>o.id===s.room+':shadow');
  async function rest(room,points){
    for(const value of points){
      await step('wait',wait,room);
      await time(value);
    }
  }
  async function follow(to,re,caption){
    const a=await state(),shade=find(a);
    assert.ok(shade,a.room);
    await point(shade.x,shade.y);
    const b=await until(s=>s.turns===a.turns+1,'看影子');
    assert.equal(b.lastCommand,'examine shadow');
    assert.match(b.dialogue.text,re);
    records.push({command:b.lastCommand,from:a.room,to:b.room,turns:b.turns,score:b.score,
      shadow:(await saved()).counters.vertex_shadow_tick,lines:[b.dialogue.text]});
    for(let i=0;i<4&&!await page.locator('#follow-shade').isVisible();i++)await click('#next');
    assert.ok(await page.locator('#follow-shade').isVisible());
    await tick(550);await shot(caption);
    await step('follow shadow',async()=>{
      if(touch)return click('#follow-shade');
      await page.keyboard.press('ArrowRight');await page.keyboard.press('f');
    },to,s=>{
      if(to!==a.room){
        assert.equal(s.navigation.arrival.fromRoom,a.room);
        assert.ok(s.navigation.arrival.matched);
      }
      assert.equal(s.score,a.score);
    });
  }
  await go('nw',stairs);
  if(touch)await page.setViewportSize({width:320,height:568});
  if(which!=='lock'){
    await step('u',[245,102],'vertex');
    if(which==='bend'||which==='fork'){
      await step('turn ring',[286,132],'vertex',async()=>{
        const {x,y,radius}=(await until(s=>s.dialInspection,'转盘')).dialInspection.box;
        const p=dialPoint(4,radius*.77);
        await point(x+p.x,y+p.y);
        assert.equal((await state()).dialInspection.selection,5);
      });
      await time(109);
    }
    await step('pull lever',[180,135],'vertex');
    await step('d',[200,222],stairs);
  }
  if(turned){
    await go('s','trellises');await go('se','arborvitaes_n');
    await go('w','arboretum');await go('n','north_arbor');await go('u','top_of_arbor');
    await go('s','south_arbor');await go('d','arboretum');await go('e','arborvitaes_s');
    await go('nw','trellises');await go('n',stairs);
  }
  assert.equal((await state()).flipped,turned);
  if(which==='lock'||which==='sweep'){
    await go('e',bend);
    const stopped=which==='lock';
    await time(stopped?135:138);
    await follow(stopped?bend:'the_river',stopped?/静静/:/向南/,'stream');
    await time(stopped?135:140);
    if(stopped)await rest(bend,[135]);
  }else if(which==='bend'||which==='fork'){
    await go(turned?'w':'e',bend);
    assert.ok(!find(await state()));
    await rest(bend,turned?[123,127,128]:[116,120,123,127,128]);
    await mark('arc');
    await follow('chasms_brink',turned?/向西南/:/向东南/,'bend');
    await time(130);
  }else{
    await go(turned?'se':'sw',forest);
    await rest(forest,turned?[152,156,160,164,168]:[142,146,150,154,158,162,166]);
    await rest(forest,[0,3,7,8,12,13,16]);
    await step('look',watch,forest);await time(17);
    await mark('edge');await shot('clearing');
    await follow(bog,/向北/,'last');
    await time(19);await shot('bog');
    if(turned)await rest(bog,[23,24,28,29,33,34,38,39]);
    await follow(turned?'chasms_brink':'north_bog',turned?/向西北/:/向北/,'track');
    await time(turned?41:21);
  }
  await mark('land');
}
