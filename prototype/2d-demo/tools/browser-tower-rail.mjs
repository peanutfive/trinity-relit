import assert from 'node:assert/strict';

const platform='tower_platform',shack='shack',mid='tower_landing',foot='base_of_tower';
const options=[
  ['#rail-down','look down',/平台太宽/],
  ['#rail-south','look south',/沙漠/],
  ['#rail-horizon','examine horizon',/看不清/]
];

export async function playTowerRail({page,touch,load,checkpoint,perform,prop,point,until,
  click,state,tick,shot,records,finishEnding,source}){
  let inventory;
  function check(s){
    assert.equal(s.score,29);assert.deepEqual(s.inventory,inventory);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(s.turns-165)*15);
    if(s.room===platform||s.room===shack)assert.equal(s.towerWatch.lit,s.turns>=169);
    assert.equal(s.objects.some(o=>o.id==='tower:rail'),s.room===platform);
    assert.equal(s.objects.some(o=>o.id==='tower:searchlight'),s.room===platform&&s.turns>=169);
  }
  async function start(beat){
    const file=source(beat),saved=await load(file),s=await state();
    assert.equal(s.room,platform);assert.equal(s.turns,165+beat);
    inventory=s.inventory;check(s);
    assert.equal(saved.counters.tower_exposure,Math.max(0,beat-4));
    records.push({file,turns:s.turns,exposure:saved.counters.tower_exposure});
  }
  async function save(name,exposure){
    const s=await checkpoint(name);
    assert.equal(s.counters.tower_exposure,exposure);
    records.at(-1).exposure=exposure;
    check(await state());await shot(name);
  }
  async function alongDeck(key,x,y,label){
    const before=await state();
    await page.keyboard.down(key);
    try{
      for(let i=0;i<140;i++){
        const s=await state();
        const left=key==='a'?s.player.x-x:x-s.player.x;
        if(left<=4)break;
        await tick(left>20?55:15);
      }
    }finally{await page.keyboard.up(key);}
    const s=await state();
    records.push({key,target:label,player:s.player,nearby:s.nearby});
    assert.equal(s.turns,before.turns);assert.equal(s.room,platform);
    assert.ok(Math.hypot(s.player.x-x,s.player.y-y)<10,label+' '+JSON.stringify(s.player));
    assert.equal(s.nearby,label);
  }
  async function inspect(rail){
    if(touch)return rail?point(204,97):point(68,79);
    if(rail)await alongDeck('a',219,155,'栏杆');
    else await alongDeck('a',290,142,'探照灯');
    await page.keyboard.press('f');
  }
  async function view(index){
    const before=await state();
    await inspect(true);
    let s=await until(v=>v.mode==='dialogue','查看栏杆');
    check(s);assert.equal(s.lastCommand,'examine rail');assert.equal(s.turns,before.turns+1);
    const lines=[];
    for(let i=0;i<16;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    assert.match(lines.join(''),/栏杆看上去没什么异样/);
    if(s.turns===169)assert.match(lines.join(''),/突然亮如白昼/);
    records.push({command:s.lastCommand,turns:s.turns,lines});
    const [selector,command,reply]=options[index];
    for(const [id] of options)assert.ok(await page.locator(id).isVisible(),id);
    await shot('choices-'+index);
    const result=await perform(command,async()=>{
      if(touch)return click(selector);
      for(let i=0;i<options.length;i++){
        await page.keyboard.press('Tab');
        if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
      }
      assert.fail('未能聚焦 '+selector);
    },{delta:1,to:platform,screenshot:'view-'+index});
    assert.match(result.lines.join(''),reply);check(result.s);
  }
  async function move(dir,to){
    const {room}=await state();
    await tick(550);
    const {s,lines}=await perform(dir,async()=>{
      if(touch||room!==platform)return prop(room+':passage:'+dir);
      // Returning from the shelter, step past the ladder center toward
      // the left post. F must still reach the rungs when facing away.
      if(dir==='d')await alongDeck('a',(await state()).turns===172?160:170,164,'下梯');
      else await alongDeck('d',389,135,'走进棚屋');
      await shot('at-'+dir+'-'+(await state()).turns);
      await page.keyboard.press('f');
    },{delta:1,to});
    check(s);assert.equal(s.mode,'exploring');
    assert.doesNotMatch(lines.join(''),/要现在下去吗|栏杆看上去没什么异样/);
  }
  async function descend(){
    await move('d',mid);await move('d',foot);
    assert.equal((await state()).towerWatch,null);
  }
  // Compare returning through the shack after a single exposed beat with
  // the same route after looking at the light on the sixth beat.
  await start(3);
  if(!touch){
    await alongDeck('a',170,164,'下梯');await shot('deck-left');
    await alongDeck('d',389,135,'走进棚屋');await shot('deck-right');
  }
  await view(0);
  await move('e',shack);await save('sheltered-after-rail',1);
  await move('w',platform);await descend();await save('foot-after-rail',3);
  await start(3);await view(1);
  await start(4);await view(2);
  await start(6);
  await save('before-late-light',2);
  const light=await perform('examine searchlight',()=>inspect(false),{delta:1,to:platform,screenshot:'searchlight'});
  check(light.s);assert.match(light.lines.join(''),/探照灯把高塔/);
  async function warning(x,y,re,name){
    const before=await state();
    await point(x,y);
    const at=await until(s=>!s.navigation.path.length,'靠近亮处 '+name);
    assert.equal(at.room,before.room);assert.equal(at.turns,before.turns);
    const hint=await page.locator('#hint').innerText();
    assert.match(hint,re);
    records.push({room:at.room,turns:at.turns,hint});
    await shot(name);
  }
  await warning(188,166,/下梯.*灯下/,'lit-platform');
  await move('e',shack);await save('sheltered-after-light',3);
  await warning(70,177,/走出棚屋.*发现/,'lit-platform-from-shack');
  const last=await state();
  await tick(550);
  const {s,lines}=await perform('w',()=>prop('shack:passage:w'));
  assert.equal(s.mode,'ending');assert.equal(s.room,platform);assert.equal(s.turns,last.turns);
  assert.ok(s.flags.includes('tower_lights_terminal_river'));assert.match(lines.join(''),/车灯/);
  await finishEnding(s,last,'late-return');
  await start(6);await descend();await save('foot-without-light',3);
}
