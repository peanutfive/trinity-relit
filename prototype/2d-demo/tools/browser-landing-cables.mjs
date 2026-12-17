import assert from 'node:assert/strict';

const landing='tower_landing',foot='base_of_tower';
const targets={
  cable:{tap:[97,93],stand:[201,193],command:'examine ropes',reply:/摇|摆|晃/},
  rail:{tap:[263,123],stand:[251,180],command:'look down',reply:/五十英尺/},
  lamp:{tap:[173,85],stand:[300,173],command:'examine searchlight',reply:/探照灯/}
};
const choices={
  reach:['#cable-reach','pull cable',/够不到/],
  listen:['#cable-listen','listen to cable',/寂静|没.*声|无声/],
  above:['#landing-above','examine platform',/看不见.*平台/],
  steel:['#landing-steel','examine girders',/看不见.*钢/],
  east:['#landing-east','look east',/群山/],
  west:['#landing-west','look west',/沙漠/]
};

export async function playLandingCables({page,touch,entry,reclimb,load,checkpoint,perform,
  prop,point,until,click,state,tick,shot,records,finishEnding}){
  let origin,first;
  const next=()=>touch?click('#next'):page.keyboard.press('f');
  function check(s,turns){
    assert.equal(s.turns,turns);assert.equal(s.score,first.score);
    assert.deepEqual(s.inventory,first.inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-origin)*15);
  }
  async function resume(late=false){
    const file=late?reclimb:entry;
    const saved=await load(file);
    first=await state();origin=late?201:212;
    check(first,late?320:219);
    assert.equal(first.room,landing);assert.equal(saved.counters.desert_clock_arrival_turn,origin);
    assert.equal(saved.counters.tower_exposure,late?3:2);
    records.push({file,origin,turns:first.turns,exposure:saved.counters.tower_exposure});
  }
  async function walk(key,done){
    for(let i=0;i<100;i++){
      if(done((await state()).player))return;
      await page.keyboard.down(key);
      try{await tick(20);}finally{await page.keyboard.up(key);}
    }
    assert.fail('中段未走到目标 '+key);
  }
  async function approach(id){
    const {tap,stand:[x,y]}=targets[id];
    if(touch)return point(...tap);
    if(id==='cable'){
      await walk('d',p=>p.x>=x+7);
      await walk('s',p=>p.y>=y-2);
      await walk('a',p=>p.x<=x+2);
    }else{
      await walk('a',p=>p.x<=x+2);
      await walk('s',p=>p.y>=y+6);
      await walk('w',p=>p.y<=y+2);
    }
    const {nearby,player}=await state();
    assert.ok(Math.hypot(x-player.x,y-player.y)<9,JSON.stringify(player));
    assert.equal(nearby,{cable:'缆绳',rail:'往下看',lamp:'探照灯'}[id]);
    await page.keyboard.press('f');
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<2;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return next();
    }
    assert.fail('键盘无法选择 '+selector);
  }
  async function play(command,reply,trigger,label,{choice,fatal=false,free=false}={}){
    const before=await state(),lines=[];
    await trigger();
    const after=await until(s=>s.lastCommand===command&&s.mode==='dialogue',command);
    check(after,before.turns+(fatal||free?0:1));assert.equal(after.room,landing);
    assert.equal(after.dead,fatal);
    let headlights=false;
    for(let n=0;n<24;n++){
      const s=await until(()=>true,command);
      if(s.mode!=='dialogue')break;
      const {page:index,total,text}=s.dialogue;
      lines.push(text);
      if(index===1)await shot(label);
      if(index===1&&label==='cable-219'){
        await tick(1200);await shot('cable-sway');check(await state(),220);
      }
      if(/车灯/.test(text)){
        await until(v=>v.towerHeadlightsDrawn,'车灯演出');
        assert.equal(await page.locator('#skip-event').isVisible(),false,'跳过按钮不应遮挡车灯');
        headlights=true;await tick(800);await shot(label+'-lights');
      }
      if(choice&&index===total){
        assert.ok(await page.locator(choices[choice][0]).isVisible());
        break;
      }
      await next();
    }
    const s=await state();
    records.push({command,lines,turns:[before.turns,s.turns],time:s.desertClock.display,player:after.player,headlights});
    assert.match(lines.join(''),reply);assert.equal(headlights,fatal);
    if(fatal){
      assert.equal(s.mode,'ending');assert.ok(s.flags.includes('tower_lights_terminal_river'));
      await finishEnding(s,before,label);
      const restored=await state();check(restored,before.turns);
      assert.ok(!restored.towerHeadlightsDrawn);
    }
  }
  async function inspect(id,choice){
    const {command,reply}=targets[id];
    const label=choice||id+'-'+first.turns;
    await play(command,reply,()=>approach(id),label,{choice,fatal:first.turns===320});
    if(choice){
      const [selector,cmd,feedback]=choices[choice],fatal=id!=='rail';
      await play(cmd,feedback,()=>choose(selector),choice+'-response',{fatal,free:!fatal});
    }
  }
  async function descend(label){
    const saved=await checkpoint(label+'-landing');
    assert.equal(saved.counters.tower_exposure,3);
    await tick(500);
    const {s}=await perform('d',()=>prop(landing+':passage:d'),{delta:1,to:foot});
    check(s,saved.turns+1);assert.equal(s.mode,'exploring');assert.ok(!s.towerHeadlightsDrawn);
    await checkpoint(label+'-foot');await shot(label+'-foot');
  }
  await resume();await inspect('cable');await descend('after-cables');
  for(const id of ['reach','listen']){await resume();await inspect('cable',id);}
  for(const id of ['above','steel']){await resume();await inspect('rail',id);await descend(id);}
  await resume();await inspect('lamp');await descend('after-light');
  for(const id of ['east','west']){await resume();await inspect('lamp',id);}
  await resume(true);await inspect('cable');await descend('recovered');
}
