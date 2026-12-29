import assert from 'node:assert/strict';
import {journeyActions} from './browser-tower-journey.mjs';

export async function bringKeyNorth(ctx){
  const {page,touch,touchSession,state,act,saved,original,point,shot,until,mark,help,tick,records,click,menu,drain}=ctx;
  const {label}=journeyActions(ctx);
  const held=async(seconds)=>{
    const s=await state(),d=await saved();
    assert.equal(s.desertClock.seconds,seconds);
    assert.equal(s.score,original.score+7);
    assert.equal(d.itemLoc.key_padlock,'inventory');
    assert.equal(d.itemLoc.binoculars,'inventory');
    for(const item of ['watch','spade','splinter','bandage','paper_bird','shroud'])
      assert.equal(d.itemLoc[item],original.itemLoc[item]);
    assert.equal(s.heldItem,'binoculars');
  };
  async function north(room,near,road){
    await point(...near);
    const s=await until(s=>s.routeMarker?.exit?.dir==='n'&&!s.navigation.path.length,'北向路口');
    await shot('road-'+room);
    const expected=new Date((s.desertClock.seconds+150)*1000).toISOString().slice(11,19);
    assert.ok(s.routeMarker.text.endsWith('跑至 '+expected),s.routeMarker.text);
    assert.match(s.routeMarker.text,touch?/长按跑/:/Shift\+F/);
    await act('run n',async()=>{
      if(!touch){
        await page.keyboard.down('Shift');
        try{await tick(80);await page.keyboard.press('f');}
        finally{await page.keyboard.up('Shift');}
      }else{
        const [x,y]=road;
        const b=await page.locator('canvas').boundingBox();
        const finger={x:b.x+x*b.width/480,y:b.y+y*b.height/288,id:0};
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[finger]});
        await page.waitForTimeout(620);
        await touchSession.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    },room,{cost:10});
  }
  await held(19335);
  await help(/四段.*只能到塔南。/,'shed-budget');
  await north('tower_far_south_highway',[215,151],[213,120]);
  await held(19485);
  await north('tower_south_highway',[240,142],[240,110]);
  await held(19635);
  await north('south_of_tower',[154,120],[154,120]);
  await held(19785);
  await shot('arrival');
  await mark('last-road');
  await help(/一段.*时间都不够/,'last-budget');
  const before=await state();
  if(touch){await menu();await click('#tab-controls');await click('#menu-time');}
  else await page.keyboard.press('t');
  await until(s=>s.lastCommand==='time'&&s.mode==='dialogue','查看手表');
  assert.match((await drain()).join(''),/5:29:45/);
  assert.equal((await state()).turns,before.turns);
  await point(240,154);
  const near=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='n','临近塔南北口');
  assert.match(near.routeMarker.text,/赶路也来不及/);
  await shot('last-sign');
  await label('n');
  const end=await until(s=>s.dead,'时限');
  assert.equal(end.room,before.room);
  assert.equal(end.lastCommand,'run n');
  assert.equal(end.turns,before.turns);
  assert.ok(end.flags.includes('desert_time_terminal_river'));
  const lines=await drain();
  assert.match(lines.join(''),/耀眼的闪光/);
  assert.doesNotMatch(lines.join(''),/第三道亮光/);
  records.push({room:end.room,command:end.lastCommand,turns:end.turns,score:end.score,lines});
  for(const phase of ['bank','boat','aboard']){
    assert.equal((await state()).ending.phase,phase);
    if(touch)await click('#ending-next');else await page.keyboard.press('f');
  }
  await shot('river');
  await click('#ending-restore');
  await until(s=>!s.ending&&!s.dead&&s.room===before.room,'恢复');await drain();
  const back=await state();
  assert.equal(back.turns,before.turns);
  assert.equal(back.score,before.score);
  assert.deepEqual(back.inventory,before.inventory);
  assert.equal((await saved()).itemLoc.key_padlock,'inventory');
  assert.equal(back.desertClock.seconds,19785);
  await shot('restored');
}
