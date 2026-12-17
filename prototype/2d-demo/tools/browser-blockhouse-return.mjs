import assert from 'node:assert/strict';

const sand='tower_southern_desert',west='west_of_tower',base='base_of_tower';
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
const feet=o=>o?[o.x,o.y]:null;
const approach={ne:[352,133],e:[429,155]};
export async function playBlockhouseReturn({page,touch,entry,load,point,until,state,tick,shot,records,
  checkpoint,perform,watch}){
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
  async function restore(){
    const saved=await load(entry);
    assert.equal(saved.room,sand);assert.equal(saved.turns,251);
    assert.equal(saved.counters.runner_leaves_dog,254);
    await tick(550);assert.equal(bird(await state()),undefined);
  }
  async function save(name,turn){
    const before=await state();assert.equal(before.turns,turn);assert.equal(before.score,30);
    const saved=await checkpoint(name),after=await state();
    assert.deepEqual(feet(after.player),feet(before.player));
    assert.deepEqual(feet(bird(after)),feet(bird(before)));
    records.push({name,turn,player:feet(after.player),bird:feet(bird(after)),clock:after.desertClock.seconds});
    await shot(name);return saved;
  }
  async function reunion(){
    const arriving=s=>s.narrative.groundActors?.find(o=>o.id==='companion:arrival');
    await until(arriving,'走鹃沿东南土路赶来');
    const samples=[];
    records.push({arrival:samples});
    // Advance in short synchronous steps to observe the contact between the two hops.
    for(const label of ['southeast','running','hop-1','contact','hop-2','landed']){
      const batch=await page.evaluate(label=>{
        const canvas=document.querySelector('canvas').getBoundingClientRect();
        const panel=document.querySelector('#dialogue').getBoundingClientRect();
        const batch=[];
        for(let i=0;i<300;i++){
          const s=JSON.parse(window.render_game_to_text());
          const actor=s.narrative.groundActors.find(o=>o.id==='companion:arrival');
          if(!actor)break;
          const {x,y,visualOptions:{pose,lift=0}}=actor;
          const count=[...s.narrative.groundActors,...s.objects.filter(o=>!s.narrative.hiddenKinds.includes(o.kind))]
            .filter(o=>o.kind==='companion_bird').length;
          const foot=canvas.top+canvas.height*(y-lift)/288;
          const clear=foot<panel.top||foot-19*canvas.height/288>panel.bottom;
          batch.push({x,y,pose,lift,count,clear,t:s.narrative.elapsed});
          if(label==='southeast'||(label==='running'&&y<=232)||
             (label==='contact'&&lift===0)||(label.startsWith('hop')&&lift>4.8))break;
          window.advanceTime(1000/120);
        }
        return batch;
      },label);
      samples.push(...batch);
      if(label!=='contact')await shot('arrival-'+label);
    }
    const s=await state();
    assert.ok(Math.hypot(samples[0].x-444,samples[0].y-268)<8);
    assert.ok(samples.every(o=>o.count===1&&o.clear),'走鹃数量或面板遮挡');
    const hops=samples.filter((o,i)=>o.lift>0&&!samples[i-1]?.lift);
    assert.equal(hops.length,2,'走鹃应有两次离地');
    assert.equal(s.objects.filter(o=>o.kind==='companion_bird').length,1);
    assert.deepEqual(feet(samples.at(-1)),feet(bird(s)));
  }
  async function inspect(noun,hit,stand,caption){
    const name=noun.replace(' ','-'),command='examine '+noun;
    const {s,lines}=await perform(command,async()=>{
      if(touch)await point(...hit);
      else{
        await point(...stand);
        const near=await until(s=>!s.navigation.path.length,'靠近 '+noun);
        assert.equal(near.mode,'exploring');
        records.push({approach:name,player:feet(near.player),facing:near.player.facing,nearby:near.nearby});
        await shot('near-'+name);await page.keyboard.press('f');
      }
      if(noun==='mountains')await reunion();
    },{to:sand,delta:1,screenshot:name});
    assert.match(lines.join(''),caption);
    assert.equal(s.roadrunner.visible,noun==='mountains');
  }
  async function hurry(name,from){
    const a=await perform('run ne',()=>travel('run ne',name+'-ne'),{to:west,delta:20});
    assert.match(a.lines.join(''),/照明弹/);assert.ok(bird(a.s));
    assert.equal(a.lines.join('').includes('一蹦一跳'),from===251);
    assert.deepEqual(feet(a.s.player),[52,183]);
    await save(name+'-at-west',from+20);
    const b=await perform('run e',()=>travel('run e',name+'-e'),{to:base,delta:10});
    assert.equal(b.lines.join('').includes('提前熄灭'),from===254);
    assert.deepEqual(feet(b.s.player),[54,176]);assert.ok(bird(b.s));
    const expected=from===254?5*3600+28*60+30:5*3600+27*60+45;
    assert.equal(b.s.desertClock.seconds,expected);
    await save(name+'-at-tower',from+30);await watch(expected,name+'-time');
  }
  await restore();
  await inspect('dirt road',[338,184],[337,201],/土路通往东南/);
  await inspect('tower',[423,65],[367,137],/高塔/);
  const waiting=await save('one-before-return',253);
  assert.equal(waiting.counters.runner_leaves_dog,254);
  await inspect('mountains',[322,69],[299,137],/群山.*走鹃一蹦一跳/s);
  const settled=await save('reunited-on-sand',254);
  assert.equal(settled.counters.runner_leaves_dog,0);
  await hurry('reunited',254);
  await restore();
  await hurry('direct',251);
}
