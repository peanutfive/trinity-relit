import assert from 'node:assert/strict';

const bunker='desert_blockhouse';
const views=[
  ['body','examine dog',[137,160],[177,201],/粗链|一百一十磅/],
  ['nose','touch dog',[158,161],[175,165],/龇了龇牙.*低鸣/],
  ['ear','listen to dog',[127,157],[113,178],/口水/],
  ['bird','examine roadrunner',[153,146],[169,183],/灰雉/],
  ['wall','examine blockhouse',[104,119],[92,179],/窗户.*入口/],
  ['lamp','examine searchlight',[161,75],[204,175],/强光.*东北/],
  ['road','examine road',[251,178],[268,174],/东北.*西南/],
];
export async function playBlockhouseDetail({page,touch,entry,load,point,until,state,tick,shot,records,
  finishEnding,perform,click,checkpoint,menu}){
  async function restore(){
    const saved=await load(entry);
    assert.equal(saved.turns,250);assert.equal(saved.room,bunker);assert.equal(saved.score,30);
    await tick(530);
    const s=await state();assert.equal(s.desertClock.seconds,5*3600+20*60);
    const birds=s.objects.filter(o=>o.kind==='companion_bird');
    assert.equal(birds.length,1);assert.deepEqual(birds[0].drawAt,[153,154]);
    return s;
  }
  async function approach([x,y],name){
    // Approach from clear ground so a click on the road cannot substitute for F.
    await point(x,222);
    await until(s=>!s.navigation.path.length,'走到观察点前');
    for(let i=0;i<45;i++){
      const s=await state(),dx=x-s.player.x,dy=y-s.player.y;
      assert.equal(s.mode,'exploring');assert.equal(s.turns,250);
      if(Math.hypot(dx,dy)<=3){await shot(name+'-near');return;}
      const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
      await page.keyboard.down(key);
      try{await tick(Math.abs(dx)+Math.abs(dy)>8?42:14);}finally{await page.keyboard.up(key);}
    }
    assert.fail('到不了 '+name);
  }
  async function changeEffects(on){
    await menu();await click('#tab-video');await click('#effects');
    assert.equal(await page.locator('#effects').isChecked(),on);
    await click('#resume');
  }
  for(const [name,command,hit,feet,pattern] of [...views,['still-hand',...views[1].slice(1)]]){
    const before=await restore();
    if(name==='still-hand')await changeEffects(false);
    if(touch)await point(...hit);
    else{await approach(feet,name);await page.keyboard.press('f');}
    let s=await until(s=>s.mode==='dialogue',name);
    assert.equal(s.lastCommand,command,name+' 命中目标');
    const lines=[],position=s.player;
    if(name==='ear')assert.ok(position.x<121,'倾听时遮住狗尾巴');
    for(let i=0;i<100&&s.mode==='dialogue';i++){
      if(s.narrative.busy)await tick(150);
      else{
        const {text,page:number}=s.dialogue;
        lines.push(text);
        if(number===1||text.includes('眼皮')){
          const hand=number===1&&name==='nose';
          if(hand){await tick(40);await shot(name+'-reach');}
          await tick(hand?300:430);await shot(name+(number===1?'-detail':'-awake'));
          if(hand){await tick(700);await shot(name+'-withdraw');}
        }
        if(touch)await click('#next');else await page.keyboard.press('f');
      }
      s=await until(()=>true,name);
    }
    records.push({command,name,hit,feet,position,lines,turns:s.turns,score:s.score});
    assert.match(lines[0],pattern);assert.doesNotMatch(lines[0],/眼皮/);
    assert.match(lines.slice(1).join(''),/牧羊犬.*眼皮.*站住/s);
    assert.equal(s.mode,'ending');assert.equal(s.turns,before.turns);assert.equal(s.score,before.score);
    assert.ok(s.flags.includes('blockhouse_terminal_river'));
    await finishEnding(s,before,name);
    const back=await state();
    assert.deepEqual(back.roadrunner,before.roadrunner);
    assert.deepEqual(back.inventory,before.inventory);assert.equal(back.score,before.score);
    await shot(name+'-restored');
    if(name==='still-hand')await changeEffects(true);
  }
  await restore();await point(28,153);
  const {routeMarker:m}=await until(s=>!s.navigation.path.length&&s.routeMarker?.exit?.dir==='nw','西北角绕行');
  await shot('northwest-marker');
  const {s}=await perform('nw',()=>point(m.left+m.width/2,m.top+m.height/2),{to:'tower_southern_desert',delta:1});
  assert.equal(s.mode,'exploring');assert.deepEqual([s.player.x,s.player.y],[399,240]);
  await checkpoint('around-the-wall');await shot('around-the-wall');
}
