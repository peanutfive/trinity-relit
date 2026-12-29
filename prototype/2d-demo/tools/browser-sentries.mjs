import assert from 'node:assert/strict';
import {roadSprint} from './browser-yard-route.mjs';

const shed='tower_roadside_shed';
export async function watchSentries(ctx,route){
  const {page,point,state,until,shot,mark,touch,act,saved,click,drain,tick,records,choose}=ctx;
  const sprint=roadSprint(ctx);
  const time=async n=>assert.equal((await state()).desertClock.seconds,17925+n*15);
  const seen=async suffix=>(await state()).objects.some(o=>o.id===shed+':'+suffix);
  const focus=async suffix=>{
    const o=(await state()).objects.find(o=>o.id===shed+':'+suffix);
    assert.ok(o,suffix);
    await point(o.x,o.y);
    await until(s=>s.nearby===o.label&&!s.navigation.path.length,suffix);
    await page.keyboard.press('f');
  };
  async function look(name,suffix,command,xy,expect){
    const a=await state();
    if(!touch&&suffix)await focus(suffix);else await point(...xy);
    const b=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    assert.equal(b.room,shed);
    assert.equal(b.turns,a.turns+1);
    assert.equal(b.score,a.score);
    assert.match(b.dialogue.text,expect);
    await tick(700);
    await shot(name);
    const prefix=[];
    if(name==='last-driver'){
      for(let i=0;i<b.dialogue.total;i++){
        const view=(await state()).dialogue;
        if(view.text.includes('匆忙跳下吉普车'))break;
        assert.ok(view.page<view.total);
        prefix.push(view.text);
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      await tick(1050);await shot('crossing');
      await tick(2150);await shot('behind-cover');
      assert.equal((await state()).turns,b.turns);
    }
    const lines=[...prefix,...await drain()];
    await tick(480);
    records.push({command,from:a.room,to:b.room,turns:b.turns,score:b.score,lines});
    return lines;
  }
  if(route.endsWith('early')){
    await sprint('s',[218,241],'south_of_tower');
    await sprint('s',[240,239],'tower_south_highway');
    await sprint('s',[99,241],'tower_far_south_highway');
    await sprint('s',[230,241],shed);
    await time(48);await mark('early');
    assert.ok(!((await state()).inventory.includes('binoculars')));
    await look('watch','lookout','examine soldiers',[353,117],/方向盘.*望远镜/);
    await act('examine jeeps',[319,121],shed,{choice:'#shed-examine-soldiers'});
    await shot('windows');
    await look('through-window',null,'examine soldiers',[259,44],/方向盘.*望远镜/);
    await act('listen',[350,122],shed);
    await time(52);
    await mark('listened');
    assert.ok(!(await saved()).flags.includes('shelter_case_seen'));
    return;
  }
  await time(95);
  if(route.endsWith('warn')){
    await point(439,167);
    await until(s=>s.routeMarker?.exit.dir==='e'&&!s.navigation.path.length,'棚东路');
    await act('e',touch?[475,180]:'f','southern_dirt_road');
    await sprint('w',[37,169],shed,20);
    await time(116);
    await mark('before-warning');
    assert.ok(await seen('lookout')&&!await seen('trench'));
    const lines=await look('last-driver','lookout','examine soldiers',[353,117],/方向盘/);
    assert.match(lines.join(''),/匆忙跳下吉普车/);
    await mark('warning');await time(117);
    assert.ok(!await seen('lookout')&&await seen('trench'));
    await look('trenches','trench','examine soldiers',[426,131],/壕沟.*望远镜/);
    await time(118);await mark('covered');
    await act('examine jeeps',[353,117.5],shed);
    await act('listen',[346,126],shed);
    await time(120);
    return;
  }
  await act('examine shelter',[396,120],shed,{choice:'#shed-look-inside-shelter'});
  await shot('door');
  await look('bare',null,'look inside shelter',[230,57],/看不清/);
  assert.ok(!(await saved()).flags.includes('shelter_case_seen'));
  await choose(/^望远镜/);
  await act('look at shelter through binoculars',[405,135],shed,{score:3,choice:'#shed-key-look'});
  await tick(600);await shot('lens');
  await act('ask roadrunner for key','#shed-key-ask',shed,{cost:0,score:3});
  assert.equal((await saved()).itemLoc.key_padlock,shed);
  await mark('key');await time(98);
}
