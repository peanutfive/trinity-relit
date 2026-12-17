import assert from 'node:assert/strict';
import {shackPassages} from './browser-islet-route.mjs';

const cues=['肯定有人','中尉','焦点','突然亮如白昼','风又大了起来','发动机的轰鸣'];
const shack='shack',platform='tower_platform';
const start=165,seconds=4*3600+58*60+45;

export async function playTowerVoices({page,touch,entry,load,checkpoint,file,watch,menu,
  clockShortcut,prop,until,click,state,tick,shot,records}){
  const first=await load(entry);
  assert.equal(first.counters.desert_clock_arrival_turn,start);
  const inventory=(await state()).inventory;
  check(await state(),shack,0);
  function check(s,room,beat,departing=false){
    assert.equal(s.room,room);assert.equal(s.turns,start+beat);
    assert.equal(s.score,first.score);assert.deepEqual(s.inventory,inventory);
    assert.equal(s.desertClock.seconds,seconds+15*beat);
    assert.deepEqual(s.towerWatch,[shack,platform].includes(room)?{beat,lit:beat>=4,departing}:null);
  }
  async function resume(room,beat,save=false){
    const name=room+'-'+beat;
    if(save)await checkpoint(name);
    else await load(beat?file(name):entry);
    const s=await state();check(s,room,beat);
    assert.equal(s.mode,'exploring');
    await watch(s.desertClock.seconds);
    assert.ok(!cues.some(cue=>records.at(-1).lines.join('').includes(cue)));
    check(await state(),room,beat);
  }
  async function look(){
    if(!touch)return page.keyboard.press('l');
    await menu();await click('#tab-controls');await click('#menu-look');
  }
  async function step(command,trigger,room,{choice,photos=false}={}){
    const before=await state(),beat=before.turns-start+1;
    await trigger();
    await until(s=>s.lastCommand===command&&s.turns>before.turns,command);
    const lines=[];
    let carPages=0;
    for(let i=0;i<120;i++){
      const s=await until(()=>true,'塔顶反馈');
      if(s.narrative.busy){await tick(150);continue;}
      if(s.mode!=='dialogue')break;
      const {text,page:index,total}=s.dialogue;
      lines.push(text);
      const jeep=text.includes('吉普车驶上南边的公路');
      check(s,room,beat,jeep);
      if(jeep)carPages++;
      if(photos&&(jeep||text.includes(cues[3]))){
        await tick(140);await shot(room+'-'+beat+'-start');
        await tick(jeep?2400:1120);await shot(room+'-'+beat+'-late');
        if(jeep){await tick(1550);await shot('south-road-after-jeep');}
      }
      if(command==='look'){
        const last=index===total;
        assert.equal(await page.locator('#tower-listen').isVisible(),last&&beat<6);
        assert.equal(await page.locator('#tower-light').isVisible(),last&&beat>=4);
        if(jeep){await tick(140);await shot('south-road-with-choices');}
        if(last&&choice){await shot(room+'-choices-'+beat+'-'+choice);break;}
      }
      if(touch)await click('#next');else await page.keyboard.press('f');
    }
    const s=await state(),text=lines.join('');
    records.push({command,room,beat,time:s.desertClock.display,carPages,lines});
    assert.equal(s.mode,choice?'dialogue':'exploring');
    check(s,room,beat);
    assert.equal(carPages,room===platform&&beat===6?1:0);
    assert.deepEqual(text.match(new RegExp(cues.join('|'),'g'))||[],cues.slice(beat-1,beat),text);
    if(beat===1)assert.match(text,room===shack?/外面肯定有人/:/塔下肯定有人/);
    if(beat===3)assert.match(text,room===shack?/外面的谈话声/:/塔下的谈话声/);
    if(beat===4)assert.match(text,room===shack?/棚屋里突然/:/平台上突然/);
    if(beat===6)assert.match(text,room===shack?/马达声渐渐远去/:/吉普车驶上南边的公路/);
    if(room===platform&&['look','w'].includes(command))assert.equal(text.includes('探照灯把平台'),beat>4);
    if(command==='listen')assert.match(text,/凝神细听/);
    return text;
  }
  async function passage(index){
    const {dir,from,to}=shackPassages[index];
    assert.equal((await state()).room,from);
    await tick(550);
    return step(dir,()=>prop(from+':passage:'+dir),to);
  }
  async function choose(room,id,command){
    await step('look',look,room,{choice:id});
    return step(command,()=>click('#tower-'+id),room);
  }
  for(const room of [shack,platform]){
    if(room===platform){await resume(shack,0);await passage(0);}
    for(let beat=room===shack?1:2;beat<=6;beat++){
      await step('wait',()=>clockShortcut(true),room,{photos:true});
      if([3,4,6].includes(beat)){
        await resume(room,beat,true);
        await shot(room+'-'+beat+'-restored');
      }
    }
    if(room===shack)await passage(0);
    await passage(1);await passage(2);
    await resume('base_of_tower',room===shack?9:8,true);
  }
  // Replay the sweep from before and after it, without delaying the vehicle.
  await resume(shack,0);
  await choose(shack,'listen','listen');
  await step('look',look,shack);
  await passage(0);
  await choose(platform,'listen','listen');
  await resume(platform,3);
  assert.match(await choose(platform,'below','look down'),/平台太宽/);
  await resume(platform,4);
  assert.match(await choose(platform,'light','examine searchlight'),/探照灯把高塔/);
  await resume(platform,4);
  await step('look',look,platform);await step('look',look,platform);
  await resume(shack,4);
  await step('look',look,shack);await passage(0);
  await resume(shack,6);
  await step('look',look,shack);
}
