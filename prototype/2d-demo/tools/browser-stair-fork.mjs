import assert from 'node:assert/strict';

export async function playStairs({load,source,mark,point,tick,until,records,page,drain,state,touch,shot},route){
  const stairs='bottom_of_stairs',river='the_river';
  await load(source);
  await tick(600);
  async function feet(x,y){
    const a=await state();
    await point(x,y);
    const b=await until(s=>Math.hypot(s.player.x-x,s.player.y-y)<2||s.room!==a.room,'走到 '+[x,y]);
    assert.equal(b.room,a.room);assert.equal(b.turns,a.turns);
    await tick(130);assert.equal((await state()).turns,a.turns);
  }
  async function cross(command,to,entrance,x,y,keys){
    const a=await state();
    const held=touch?null:keys;
    if(held)for(const k of held)await page.keyboard.down(k);
    else await point(x,y);
    const b=await until(s=>s.room!==a.room||s.turns!==a.turns,command+' → '+to);
    if(held)for(const k of held)await page.keyboard.up(k);
    assert.equal(b.room,to);assert.equal(b.lastCommand,command);
    assert.equal(b.turns-a.turns,1);assert.equal(b.score,a.score);
    assert.equal(b.navigation.arrival.fromRoom,a.room);assert.equal(b.navigation.arrival.entrance,entrance);
    await drain();
    if(route!=='--track-stair-immediate')await tick(650);
    records.push({from:a.room,to,command,turns:b.turns,score:b.score});
  }
  await feet(155,132);await feet(81,65);
  await cross('nw',stairs,'se',38,22,['a','w']);
  const landed=await state();
  assert.ok(Math.hypot(landed.player.x-356,landed.player.y-240)<6);
  if(route==='--track-stair-immediate'){
    await cross('se',river,'nw',418,275,['d']);
    return;
  }
  if(route==='--track-stair-east'){
    await shot('arrival');
    if(touch)await feet(321,219);
    else{
      await page.keyboard.down('a');
      await until(s=>s.player.x<321,'沿河路向内走');
      await page.keyboard.up('a');
      assert.ok(Math.abs((await state()).player.y-218)<4);
    }
    await mark('slope');await shot('slope');
    await cross('se',river,'nw',430,281,['d']);
    return;
  }
  await feet(237,181);
  if(route==='--track-stair-west'){
    await cross('sw','forest_clearing','ne',48,277,['a','s']);
    await cross('ne',stairs,'sw',413,16);
    await feet(237,181);
    await cross('w','south_bog','e',14,177,['a']);
    await cross('e',stairs,'w',464,148);
    await cross('e','the_bend','w',469,178,['d']);
    await cross('w',stairs,'e',16,130);
    await feet(237,181);
    await cross('s','trellises','n',231,277,['s']);
    await cross('n',stairs,'s',240,16);
    await feet(237,181);
  }else{
    await cross('u','vertex','d',235,28,['w']);
    await cross('d',stairs,'u',200,222);
    await feet(237,181);
  }
  await cross('se',river,'nw',384,253,['d','s']);
  await mark('shore');
}
