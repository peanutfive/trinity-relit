import assert from 'node:assert/strict';

const wall='desert_blockhouse',sand='tower_southern_desert';
const first=19695,last=19785;

export async function playStillWall(ctx,route){
  const {point,act,help,check,preview,mark,load,state,until,shot,tick,click,drain,records,page}=ctx;
  const start=await state();
  await check(first);
  assert.ok(!start.objects.some(o=>o.id===wall+':dog'));
  assert.ok(start.roadrunner.visible);
  await help(/墙根.*西北.*15秒.*正北.*来不及折返/,'empty');
  async function ending(dir,xy,where,restore){
    const before=await state();
    await point(...xy);
    await until(s=>s.lastCommand===dir && s.flags.includes('desert_time_terminal_river'),'出发后到时');
    await drain();
    const s=await until(s=>s.mode==='ending','河流结尾');
    assert.equal(s.turns-start.turns,6);
    assert.equal(s.desertClock.seconds,last);
    assert.equal(s.room,where);
    assert.equal(s.score,start.score);
    assert.ok(!s.flags.includes('blockhouse_terminal_river'));
    records.push({from:before.room,to:where,command:dir,turns:s.turns,score:s.score});
    for(const phase of ['bank','boat','aboard']){
      assert.equal((await state()).ending.phase,phase);
      await click('#ending-next');
    }
    const portal=page.locator('#ending-portal');
    assert.equal(await portal.isVisible(),route!=='--track-still-watch');
    if(await portal.isVisible())assert.equal(await portal.innerText(),'回到穿门前');
    await shot('last-'+dir);
    await click('#ending-restore');
    await until(s=>s.room===restore.room&&s.turns===restore.turns&&s.mode!=='ending','从最后安全进度恢复');
    await drain();
    const back=await state();
    assert.equal(back.mode,'exploring');
    for(const key of ['x','y','facing'])assert.equal(back.player[key],restore.player[key]);
    for(const key of ['inventory','roadrunner','desertClock','score'])assert.deepEqual(back[key],restore[key]);
  }
  if(route==='--track-still-watch'){
    const sights=[['blockhouse',[104,119]],['searchlight',[161,75]],['road',[251,178]],
      ['lines',[338,130]],['mountains',[284,106]],['tower',[405,110]]];
    for(const [id,xy] of sights)await act('examine '+id,xy,wall);
    await check(last);
    await help(/墙角也来不及/,'no-time');
    await mark('last-wall');
    await ending('nw',[21,136],sand,await state());
    return;
  }

  for(const [dir,xy] of [['sw',[16,265]],['n',[260,123]],['ne',[399,123]],['sw',[29,263]]]){
    await load();await tick(550);
    const label=await preview(dir,xy,/赶路也来不及/,'road-'+dir+'-'+xy[0]);
    for(const [x,y] of [[104,119],[161,75],[251,178],[338,130],[284,106],[405,110]])
      assert.ok(x<label.left || x>label.left+label.width || y<label.top || y>label.top+label.height,dir+' 路牌挡住地标');
    records.push({preview:dir,room:wall,turns:(await state()).turns});
  }
  if(route==='--track-still-road'){
    await mark('before-road');
    const s=await state(),m=s.routeMarker;
    await ending('sw',[m.left+m.width/2,m.top+m.height/2],wall,s);
    return;
  }
  await load();await tick(550);
  await act('nw',[21,136],sand);
  await check(first+15,399,240);
  assert.ok((await state()).roadrunner.visible);
  await help(/东南.*南面.*碉堡.*绕远.*来不及/,'detour');
  await mark('corner');
  for(const [id,xy] of [['dirt road',[332,183]],['tower',[424,65]],['mountains',[325,68]]])
    await act('examine '+id,xy,sand);
  await check(first+60);
  await preview('se',[456,247],/赶路也来不及/,'too-late');
  await mark('before-return');
  const s=await state(),m=s.routeMarker;
  await ending('se',[m.left+m.width/2,m.top+m.height/2],sand,s);
}
