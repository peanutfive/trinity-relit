import assert from 'node:assert/strict';

const yard='front_yard',deck='front_deck';
const taps={reservoir:[336,145],water:[403,125],deck:[84,104],ramp:[127,121]};

export async function playYardEdge({page,touch,entry,top,load,checkpoint,perform,
  point,until,click,state,tick,shot,records,finishEnding}){
  let pack,label;
  function check(s,turn,room=yard){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,35);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-201)*15);
    assert.ok(s.roadrunner.visible);assert.deepEqual(s.inventory,pack);
    assert.ok(!s.flags.includes('ranch_swimming'));
  }
  async function start(name,above=false){
    label=name;await load(above?top:entry);
    const s=await state();pack??=s.inventory;check(s,above?318:322,above?deck:yard);
    records.push({branch:label,turns:s.turns,room:s.room});
  }
  async function save(name,turn,room){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.watch,'worn');check(await state(),turn,room);await shot(name);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<10;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法选中 '+selector);
  }
  async function target(id){
    if(touch)return point(...taps[id]);
    const s=await state(),obj=s.objects.find(o=>o.id===yard+':'+id);
    assert.ok(obj,id);
    if(s.nearby!==obj.label){
      if(id==='deck'||id==='ramp'){
        // 坡道中央的点击用于上坡。沿木板向西，走到能观察的位置。
        await page.keyboard.down('a');
        try{await until(v=>v.nearby===obj.label||v.room!==yard,'走近'+obj.label);}
        finally{await page.keyboard.up('a');}
      }else{
        await point(obj.x,obj.y);await until(v=>!v.navigation.path.length,'走近'+obj.label);
      }
    }
    const near=await state();assert.equal(near.nearby,obj.label);
    check(near,s.turns);await page.keyboard.press('f');
  }
  async function observe(command,source,caption,next){
    const before=await state(),lines=[];
    if(source.startsWith('#'))await choose(source);else await target(source);
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1);assert.equal(s.lastCommand,command);
    if(command==='examine water'){
      await tick(420);await shot(label+'-tiptoe');
    }
    for(let i=0;i<18;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turn:s.turns,player:s.player,lines,buttons});
    await shot(label+'-'+command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else if(touch)await click('#next');else await page.keyboard.press('f');
  }
  async function travel(dir){
    const up=dir==='w',to=up?deck:yard,before=await state();await tick(550);
    const {s}=await perform(dir,()=>point(...(up?[151,117]:[310,133])),{to,delta:1});
    check(s,before.turns+1,to);assert.deepEqual([s.player.x,s.player.y],up?[267,125]:[183,124]);
  }

  await start('wall');
  await observe('examine reservoir','reservoir',/混凝土池壁/,'#yard-look-in');
  await observe('look in reservoir','#yard-look-in',/盛满.*浑浊/,'#yard-water');
  await observe('examine water','#yard-water',/踮.*浑浊/);
  await save('yard-after-rim',325);
  const last=await state(),ending=await perform('examine water',()=>target('water'),{to:yard,delta:0});
  assert.equal(ending.s.mode,'ending');await finishEnding(ending.s,last,'yard-water');

  await start('water');await observe('examine water','water',/踮.*浑浊/,'#yard-water-listen');
  await observe('listen to water','#yard-water-listen',/静|动静/);
  await start('touch');await observe('examine water','water',/踮.*浑浊/,'#bank-touch');
  await observe('touch water','#bank-touch',/够不到|摸不到/);
  await start('climb');await observe('examine reservoir','reservoir',/混凝土池壁/,'#bank-climb');
  await observe('climb reservoir','#bank-climb',/高/);

  await start('slope-up');await observe('examine ramp','ramp',/向上.*平台/,'#slope-up-view');
  await observe('look up ramp','#slope-up-view',/看不清/);
  await start('slope-under');await observe('examine ramp','ramp',/向上.*平台/,'#slope-under');
  await observe('look under ramp','#slope-under',/坡.*底/);
  await start('deck');await observe('examine deck','deck',/看不清/,'#yard-deck-under');
  await observe('look under deck','#yard-deck-under',/平台.*下/);

  await start('roundtrip',true);await travel('e');await save('early-yard',319);
  await travel('w');await save('up-from-yard',320,deck);
  await travel('e');await save('back-down-ramp',321);
  await travel('w');await travel('e');await save('yard-after-warning',323);
}
