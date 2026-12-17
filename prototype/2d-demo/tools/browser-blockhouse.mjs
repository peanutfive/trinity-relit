import assert from 'node:assert/strict';

const flat='junction_western_desert',bunker='desert_blockhouse';
const feet=s=>[s.player.x,s.player.y];
const approach={nw:[125,137],se:[363,235],e:[426,194]};
export async function playBlockhouse({page,touch,entry,late,file,load,checkpoint,point,until,state,tick,shot,records,
  click,finishEnding,menu,perform}){
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function dog(){
    if(touch)return point(137,160);
    await point(177,201);
    await until(s=>!s.navigation.path.length&&s.nearby?.includes('犬'),'靠近牧羊犬');
    await shot('dog-near');await page.keyboard.press('f');
  }
  async function travel(command,name){
    const dir=command.split(' ').at(-1);
    await tick(560);
    if(dir==='sw')return point(29,263);
    if((await state()).routeMarker?.exit?.dir!==dir)await point(...approach[dir]);
    const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir===dir,'抵达 '+dir);
    await shot(name+'-marker');
    const x=m.left+m.width/2,y=m.top+m.height/2;
    if(command===dir)return point(x,y);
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
  async function start(source,turns){
    const saved=await load(source);
    assert.equal(saved.turns,turns);assert.equal(saved.score,30);
    assert.equal(saved.counters.desert_clock_arrival_turn,165);
  }
  async function save(name){
    const before=await state();
    const saved=await checkpoint(name);await shot(name);
    const after=await state();
    assert.deepEqual(feet(after),feet(before));assert.deepEqual(after.roadrunner,before.roadrunner);
    if(after.room===bunker){
      const bird=after.objects.find(o=>o.kind==='companion_bird');
      assert.deepEqual(bird?.drawAt,[153,154]);
    }else assert.equal(saved.counters.junction_western_desert_origin,6);
    records.push({name,feet:feet(after),bird:after.roadrunner});
  }
  async function arrival(command,delta,name){
    const before=await state();await travel(command,name);
    let s=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    const lines=[];
    for(let i=0;i<80&&s.mode==='dialogue';i++){
      if(s.narrative.busy)await tick(150);
      else{
        lines.push(s.dialogue.text);
        if(s.dialogue.text.includes('走鹃发现')){
          await tick(230);await shot(name+'-hop');
          await tick(650);await shot(name+'-perch');
        }
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      s=await until(()=>true,name);
    }
    assert.equal(s.room,bunker);assert.equal(s.turns,before.turns+delta);
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,lines});
    return {s,lines};
  }
  async function step(command,to,delta,name,landing){
    const before=await state(),input=command==='look'?look:()=>travel(command,name);
    const {s,lines}=to===bunker&&command!=='sw'?await arrival(command,delta,name):
      await perform(command,input,{to,delta,screenshot:name+'-start'});
    assert.equal(s.mode,'exploring');assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    assert.equal(s.desertClock.seconds,before.desertClock.seconds+15*delta);
    if(landing)assert.deepEqual(feet(s),landing);
    await shot(name+'-end');
    return {s,text:lines.join('')};
  }
  async function ending(command,turn,name,deadline=false){
    const before=await state();
    const input=command==='look'?look:command==='examine dog'?dog:()=>travel(command,name);
    await input();
    let s=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    if(command==='examine dog'){
      records.push({name:'inspect-from',feet:feet(s),facing:s.player.facing});
      assert.ok(s.player.x-7>165||s.player.y-36>165,'玩家挡住牧羊犬');
    }
    const lines=[];
    for(let i=0;i<80&&s.mode==='dialogue';i++){
      if(s.narrative.busy)await tick(160);
      else{
        const {text,page:number}=s.dialogue;
        lines.push(text);
        if(number===1||/眼皮|走鹃|站住/.test(text)){
          await tick(290);await shot(name+'-alarm-'+number);
          if(text.includes('眼皮')){await tick(1610);await shot(name+'-sweep');}
        }
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      s=await until(()=>true,name);
    }
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,lines});
    assert.equal(s.mode,'ending');assert.equal(s.turns,turn);assert.equal(s.score,before.score);
    assert.equal(s.room,deadline?flat:bunker);
    assert.equal(s.flags.includes('blockhouse_terminal_river'),!deadline);
    if(!deadline)assert.match(lines.join(''),/牧羊犬.*眼皮.*站住/s);
    await finishEnding(s,before,name);
    const restored=await state();
    assert.deepEqual(restored.inventory,before.inventory);assert.equal(restored.score,before.score);
    assert.deepEqual(restored.roadrunner,before.roadrunner);
    await shot(name+'-restored');
  }
  await start(entry,230);
  const paths=(await state()).exits;
  assert.deepEqual(new Set(paths.find(e=>e.dir==='w').possibleTargets),new Set([bunker,'crossroads_southern_desert']));
  assert.equal(paths.find(e=>e.dir==='nw').target,bunker);
  const first=await step('run nw',bunker,20,'first',[363,235]);
  assert.match(first.text,/探照灯.*东北.*牧羊犬.*走鹃/s);
  await save('sleeping-dog');
  const refused=await step('sw',bunker,0,'refusal');
  assert.match(refused.text,/牧羊犬/);
  await ending('examine dog',250,'dog');
  await start(file('sleeping-dog'),250);
  await ending('look',250,'look');
  await start(file('sleeping-dog'),250);
  const away=await step('run se',flat,10,'escape',[125,137]);
  assert.match(away.text,/抽动.*翻了个身/s);
  assert.doesNotMatch(away.text,/呜咽/);
  assert.equal(away.s.roadrunner.visible,false);
  await save('sand-without-bird');
  for(let n=1;n<=3;n++){
    const {s}=await step('look',flat,1,'wait-'+n);
    assert.equal(s.roadrunner.visible,n===3);
  }
  await save('bird-caught-up');
  await ending('run nw',282,'revisit');
  await start(entry,230);
  await step('nw',bunker,30,'walk-in',[363,235]);
  const east=await step('e',flat,20,'walk-east',[54,131]);
  assert.match(east.text,/呜咽/);
  await save('after-east');
  const west=await until(s=>s.routeMarker?.exit?.dir==='w','从碉堡东面返回荒地');
  assert.equal(west.routeMarker.exit.target,bunker);assert.match(west.routeMarker.exit.label,/碉堡/);
  await start(late,250);
  await step('run nw',bunker,20,'late',[363,235]);
  await save('late-dog');
  await ending('se',289,'deadline',true);
}
