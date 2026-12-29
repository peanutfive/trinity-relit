import assert from 'node:assert/strict';
export async function playSun(ctx,route){
  const {page,touch,state,point,until,tick,records,click,load,source,mark,shot,saved,drain}=ctx;
  await load(source,{birdVisible:false});
  const key=k=>page.keyboard.press(k);
  const name=route.split('-').at(-1);
  const still=name==='still',repeat=name==='repeat',shoal=name==='shoal';
  if(still){
    await ctx.menu();await click('#tab-video');await click('#effects');await click('#resume');
  }
  const wait=async()=>{
    if(!touch)return key('r');
    await ctx.menu();await click('#tab-controls');await click('#menu-wait');
  };
  const routeTo=async dir=>{
    const exit=(await state()).exits.find(o=>o.dir===dir);
    assert.ok(exit);await point(exit.x,exit.y);
  };
  const sun=async()=>{
    const s=await state();
    const spot=s.objects.find(o=>o.kind==='river_sun');
    assert.ok(spot);
    await point(spot.pointerShape.x,spot.pointerShape.y);
  };
  async function step(cmd,action,stages=[]){
    const a=await state();
    await action();
    const b=await until(s=>s.turns>a.turns,cmd);
    assert.equal(b.lastCommand,cmd);assert.equal(b.score,30);
    if(cmd!=='wait')assert.equal(b.turns-a.turns,1);
    const lines=[],found=[];
    if(stages.length){
      for(let i=0;i<17;i++){
        const s=await until(s=>!s.narrative.busy,'等候天色变化');
        if(s.mode!=='dialogue')break;
        lines.push(s.dialogue.text);
        if(s.horizon){
          const k=s.horizon.stage;
          found.push(k);
          await tick(k===5?1170:590);
          const pose=(await state()).horizon;
          if(k===3||k===5){
            assert.ok(pose.falling.power>.84&&pose.rising.power>.84);
            if(still)assert.deepEqual(s.horizon,pose);
            await shot('twin-'+k);
          }
          if(name==='first'&&[0,2,4].includes(k))await shot('phase-'+k);
        }
        await click('#next');
      }
      assert.deepEqual(found,stages);
      assert.equal((await state()).horizon,null);
      assert.ok((await saved()).flags.includes('twin_suns_seen'));
    }else lines.push(...await drain());
    await tick(560);
    records.push({from:a.room,to:b.room,command:cmd,turns:b.turns,score:b.score,lines});
    return lines.join(' ');
  }
  const peek=(...args)=>step('examine sun',sun,...args);
  const rest=(...args)=>step('wait',wait,...args);
  assert.equal((await state()).turns,184);
  await rest();
  assert.equal((await state()).turns,185);
  if(shoal){
    await step('n',()=>routeTo('n'));
    assert.equal((await state()).room,'sand_bar');
    await shot('shoal');
    assert.match(await peek(),/西边/);
  }
  if(!shoal)while((await state()).turns<189)await rest();
  const first=[0,1,2,3,4];
  if(name==='first'){
    await shot('west');
    assert.match(await peek(),/西边/);
    const before=await state();
    assert.equal(before.turns,190);
    if(!touch)assert.equal(before.nearby,'水上日光');
    const lines=await step('examine sun',touch?sun:()=>key('f'),first);
    assert.match(lines,/西边.*消失在南方.*暮色.*东边/);
  }else{
    const lines=await rest(first);
    if(shoal)assert.doesNotMatch(lines,/消失在南方/);
    else assert.match(lines,/消失在南方/);
  }
  const dawn=await state();
  assert.equal(dawn.turns,191);assert.equal(dawn.sun,0);
  if(!still)await mark('dawn');
  if(!repeat)await shot('east');
  assert.match(await peek(),/东边/);
  if(shoal){
    await step('s',()=>routeTo('s'));
    assert.equal((await state()).sun,0);
  }
  if(!repeat)return;
  for(let i=0;i<45&&(await state()).turns<352;i++)await rest();
  assert.equal((await state()).turns,352);
  assert.equal((await state()).isletDoor.open,true);
  assert.equal((await state()).roadrunner.visible,false);
  await rest();await rest();await rest();
  assert.equal((await state()).turns,358);
  assert.match(await rest([5]),/镜像/);
  assert.equal((await state()).turns,360);
  await mark('again');
}
