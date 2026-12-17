import assert from 'node:assert/strict';

const crossing='tower_desert_crossroads',bunker='desert_blockhouse',flat='tower_southern_desert';
const feet=s=>[s.player.x,s.player.y];
const approach={sw:[52,217],ne:[364,137],nw:[28,153],n:[260,153],se:[415,243],s:[261,235]};
export async function playBlockhouseRoad({page,touch,entry,sleeping,load,checkpoint,point,until,state,tick,shot,records,
  click,finishEnding,menu,perform}){
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function travel(command,name){
    const dir=command.split(' ').at(-1);
    await tick(560);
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
    const before=await state();await checkpoint(name);await shot(name);
    const s=await state();assert.deepEqual(feet(s),feet(before));assert.deepEqual(s.roadrunner,before.roadrunner);
  }
  async function step(command,to,delta,name,arrival){
    const before=await state();
    if(command==='look')await look();else await travel(command,name);
    let s=await until(s=>s.mode==='dialogue'&&s.lastCommand===command,command);
    const lines=[];
    for(let i=0;i<80&&s.mode==='dialogue';i++){
      if(s.narrative.busy)await tick(170);
      else{
        lines.push(s.dialogue.text);
        if(s.dialogue.text.includes('探照灯光向')){
          await tick(425);await shot(name+'-beam-start');
          await tick(750);await shot(name+'-beam-mid');
          await tick(730);await shot(name+'-beam-end');
        }else if(/探照灯|光束|走鹃/.test(s.dialogue.text)){
          await tick(510);await shot(name+'-page-'+s.dialogue.page);
        }
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      s=await until(()=>true,name);
    }
    records.push({command,from:before.room,to:s.room,turns:[before.turns,s.turns],score:s.score,feet:feet(s),bird:s.roadrunner,lines});
    assert.equal(s.room,to);assert.equal(s.mode,'exploring');assert.equal(s.turns,before.turns+delta);
    assert.equal(s.desertClock.seconds,before.desertClock.seconds+15*delta);
    assert.equal(s.score,before.score);assert.deepEqual(s.inventory,before.inventory);
    if(arrival)assert.deepEqual(feet(s),arrival);
    await shot(name+'-end');
    return {s,text:lines.join('')};
  }
  async function highway(run){
    const label=run?'run':'walk',prefix=run?'run ':'',cost=run?10:20;
    await start(entry,241);
    const first=await step(prefix+'sw',bunker,cost,label+'-sw',[364,137]);
    assert.match(first.text,/牧羊犬.*走鹃/s);
    await save(label+'-at-dog');
    const back=await step(prefix+'ne',crossing,cost,label+'-ne',[60,215]);
    assert.ok(!back.s.roadrunner.visible);assert.match(back.text,/探照灯光向西南/);
    await save(label+'-back');
    const one=await step('look',crossing,1,label+'-one');
    assert.ok(!one.s.roadrunner.visible);
    const two=await step('look',crossing,1,label+'-two');
    assert.ok(two.s.roadrunner.visible);assert.match(two.text,/走鹃.*探照灯光向东北/s);
    await save(label+'-reunited');
  }
  async function leave(command,delta,arrival,back){
    await start(sleeping,250);
    const label=command.replace(' ','-');
    const {s}=await step(command,flat,delta,label,arrival);
    await save('sand-'+label);
    if(!back)return;
    const {s:end,lines}=await perform(back,()=>travel(back,label+'-back'),{to:bunker,delta:19,screenshot:label+'-revisit'});
    assert.equal(end.mode,'ending');assert.ok(end.flags.includes('blockhouse_terminal_river'));
    assert.equal(end.score,s.score);assert.match(lines.join(''),/牧羊犬.*站住/s);
    await finishEnding(end,s,label);
    const restored=await state();
    assert.deepEqual(restored.inventory,s.inventory);assert.equal(restored.score,s.score);
    await shot(label+'-restored');
  }
  await highway(true);
  await leave('nw',1,[399,240],'run se');
  await leave('run n',10,[261,235],'run s');
  await leave('n',20,[261,235]);
  await highway(false);
}
