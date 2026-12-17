import assert from 'node:assert/strict';

const bunker='desert_blockhouse',sand='crossroads_southern_desert';
const feet=s=>[s.player.x,s.player.y];
const approach={s:[240,237],w:[42,192],n:[231,155],e:[423,173],ne:[353,141]};
export async function playBlockhouseSouth({page,touch,entry,load,checkpoint,point,until,state,tick,shot,records,
  finishEnding,perform}){
  async function travel(command,name){
    const dir=command.split(' ').at(-1);
    await tick(560);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...approach[dir]);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'抵达 '+dir);
    await shot(name+'-marker');
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(!touch){
      await page.keyboard.down('Shift');
      try{await point(x,y);}finally{await page.keyboard.up('Shift');}
    }else{
      const b=await page.locator('canvas').boundingBox(),cdp=await page.context().newCDPSession(page);
      try{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:0,x:b.x+x*b.width/480,y:b.y+y*b.height/288}]});
        await page.waitForTimeout(625);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }finally{await cdp.detach();}
    }
  }
  for(const [dir,landing,returns] of [['s',[231,155],['n']],['w',[423,173],['e','ne']]]){
    const saved=await load(entry);
    assert.equal(saved.room,bunker);assert.equal(saved.turns,250);
    const start=await state(),command='run '+dir;
    const {s,lines}=await perform(command,()=>travel(command,dir),{to:sand,delta:10,screenshot:dir+'-arrival'});
    assert.equal(s.mode,'exploring');assert.equal(s.score,start.score);
    assert.equal(s.desertClock.seconds,start.desertClock.seconds+150);assert.deepEqual(s.inventory,start.inventory);
    assert.deepEqual(feet(s),landing);assert.equal(s.roadrunner.visible,false);
    assert.match(lines.join(''),/牧羊犬/);
    await checkpoint('sand-after-'+dir);
    const after=await state();
    assert.deepEqual(feet(after),landing);assert.deepEqual(after.roadrunner,s.roadrunner);
    for(const back of ['n','e','ne'])assert.equal(after.exits.find(e=>e.dir===back)?.target,bunker);
    await shot(dir+'-after-save');
    for(const back of returns){
      const route='run '+back,name=dir+'-then-'+back;
      const {s:end,lines:terminal}=await perform(route,()=>travel(route,name),{to:bunker,delta:19,screenshot:name+'-alarm'});
      assert.equal(end.mode,'ending');assert.equal(end.score,s.score);
      assert.deepEqual(feet(end),{n:[240,231],ne:[76,209],e:[56,192]}[back]);
      assert.ok(end.flags.includes('blockhouse_terminal_river'));assert.match(terminal.join(''),/牧羊犬.*站住/s);
      await finishEnding(end,s,name);
      const restored=await state();
      assert.deepEqual(restored.inventory,s.inventory);assert.equal(restored.score,s.score);
      assert.deepEqual(restored.roadrunner,s.roadrunner);assert.deepEqual(restored.desertClock,s.desertClock);
      records.push({name,at:feet(restored),turns:[end.turns,restored.turns],bird:restored.roadrunner});
      await shot(name+'-restored');
    }
  }
}
