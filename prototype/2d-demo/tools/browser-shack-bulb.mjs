import assert from 'node:assert/strict';

const shack='shack',platform='tower_platform';
const cues=['肯定有人','中尉','焦点','突然亮如白昼','风又大了起来','发动机的轰鸣'];

export async function playShackBulb({page,touch,entry,load,checkpoint,menu,prop,point,
  until,click,state,tick,shot,records}){
  const first=await load(entry),start=await state();
  assert.equal(first.counters.desert_clock_arrival_turn,165);
  const next=()=>touch?click('#next'):page.keyboard.press('f');
  const chain=()=>point(251,87);
  function check(s,beat,on,room=shack){
    assert.equal(s.room,room);assert.equal(s.turns,165+beat);assert.equal(s.score,29);
    assert.equal(s.desertClock.seconds,start.desertClock.seconds+15*beat);
    assert.deepEqual(s.inventory,start.inventory);
    assert.equal(s.towerWatch.lit,beat>=4);
    assert.deepEqual(s.shackBulb,room===shack?{on,swinging:false,pulling:false}:null);
  }
  async function save(name,beat,on){
    await checkpoint(name);check(await state(),beat,on);await shot(name);
  }
  async function examine(){
    if(touch)return point(240,62);
    // Face the hanging lamp from the left. It is well above its interaction point.
    for(const [key,done] of [['a',p=>p.x<=208],['w',p=>p.y<=158],['d',p=>p.x>=213]]){
      if(done((await state()).player))continue;
      await page.keyboard.down(key);
      try{await until(s=>done(s.player),'走近灯泡 '+key);}
      finally{await page.keyboard.up(key);}
    }
    const s=await state();assert.equal(s.player.facing,'right');assert.match(s.nearby,/灯泡/);
    await page.keyboard.press('f');
  }
  async function choose(id){
    if(touch)return click(id);
    for(let i=0;i<2;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(id+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('键盘无法聚焦 '+id);
  }
  async function act(beat,command,trigger,on,room=shack){
    await trigger();
    const firstPage=await until(s=>s.turns===165+beat,command);
    assert.equal(firstPage.lastCommand,command);
    const lines=[],name=command.replace(' ','-')+'-'+beat;
    const effect=command==='touch bulb'?'swinging':command==='pull chain'?'pulling':null;
    if(effect){
      assert.ok(firstPage.shackBulb[effect],name);
      await tick(135);await shot(name);
      const gap=Math.abs(firstPage.player.x-251);
      assert.ok(gap>=(effect==='swinging'?23:12),name+' 灯链末端与角色横向仅相隔 '+gap+'px');
      if(effect==='swinging'){await tick(365);await shot(name+'-back');}
    }
    for(let i=0;i<100;i++){
      const s=await until(()=>true,command);
      if(s.narrative.busy){await tick(130);continue;}
      if(s.mode!=='dialogue')break;
      const {text,page:index,total}=s.dialogue;
      lines.push(text);
      if(text.includes(cues[3])){await tick(1150);await shot(name+'-beam');}
      if(command==='examine bulb'&&index===total){
        assert.ok(await page.locator('#bulb-chain').isVisible());
        assert.ok(await page.locator('#bulb-touch').isVisible());
        await shot(name);break;
      }
      await next();
    }
    const text=lines.join('');
    records.push({command,beat,room,lines,player:firstPage.player,bulb:firstPage.shackBulb});
    assert.deepEqual(text.match(new RegExp(cues.join('|'),'g'))||[],cues.slice(beat-1,beat),text);
    if(command==='examine bulb')assert.match(text,/60|六十/);
    if(command==='touch bulb')assert.match(text,/摇|摆|晃/);
    if(command==='pull chain')assert.match(text,on?/灯泡亮/:/灯泡灭/);
    if(command==='look'){
      assert.match(text,on?/昏暗的灯泡/:/熄灭的灯泡/);
      assert.equal(text.includes('强光从西墙'),beat>4);
    }
    if(effect)await tick(3500);
    check(await state(),beat,on,room);
    return text;
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  check(start,0,false);
  await act(1,'examine bulb',examine,false);
  await act(2,'pull chain',()=>choose('#bulb-chain'),true);
  await save('bulb-alone',2,true);
  await act(3,'examine bulb',examine,true);
  await act(4,'touch bulb',()=>choose('#bulb-touch'),true);
  await save('combined-lights',4,true);
  await act(5,'pull chain',chain,false);
  await save('beam-alone',5,false);
  await act(6,'pull chain',chain,true);
  await act(7,'w',()=>prop('shack:passage:w'),true,platform);
  await tick(550);
  await act(8,'e',()=>prop('tower_platform:passage:e'),true);
  await save('bulb-returned',8,true);
  await act(9,'look',look,true);

  // First contact can also be the bare chain. Swinging a dark bulb must not light it.
  await load(entry);check(await state(),0,false);
  await act(1,'pull chain',chain,true);
  await act(2,'look',look,true);
  await act(3,'pull chain',chain,false);
  await act(4,'examine bulb',examine,false);
  await act(5,'touch bulb',()=>choose('#bulb-touch'),false);
  await act(6,'look',look,false);
  await save('bulb-still-dark',6,false);
}
