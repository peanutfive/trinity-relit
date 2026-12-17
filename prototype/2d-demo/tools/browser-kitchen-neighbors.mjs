import assert from 'node:assert/strict';

const north='nw_room',eastRoom='se_room',deck='front_deck',kitchen='kitchen';
const gate='front_deck_left_door_open',cloth='bandage';
const bird=s=>s.objects.find(o=>o.id==='companion:roadrunner');
const strip=s=>s.objects.find(o=>o.itemId===cloth);
const feet=o=>[o.x,o.y];

export async function playKitchenNeighbors({page,touch,entry,east,file,load,checkpoint,perform,
  point,until,click,press,state,tick,shot,records,menu}){
  await load(entry);
  const pack=[...(await state()).inventory].sort();
  function check(s,turn,room,open=false,held=true){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,35);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turn-201)*15);
    assert.equal(s.flags.includes(gate),open);assert.ok(s.flags.includes('front_deck_right_door_open'));
    assert.equal(s.roadrunner.birdRoom,room);assert.ok(bird(s));
    assert.deepEqual([...s.inventory].sort(),held?pack:pack.filter(id=>id!==cloth));
    assert.equal(s.objects.filter(o=>o.itemId===cloth).length,held?0:1);
  }
  async function save(name,turn,room,open=false,held=true){
    const before=await state(),saved=await checkpoint(name),s=await state();
    check(s,turn,room,open,held);
    assert.equal(saved.itemLoc.bandage,held?'inventory':north);
    assert.equal(saved.itemLoc.watch,'worn');
    for(const get of [bird,strip])if(get(before))assert.deepEqual(feet(get(s)),feet(get(before)));
    await shot(name);return s;
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<10;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('无法选中 '+selector);
  }
  async function step(command,tap,to,open=false,arrival){
    const before=await state();await tick(550);
    const {s}=await perform(command,()=>point(...tap),{to,delta:1});
    check(s,before.turns+1,to,open);
    if(arrival)assert.deepEqual(feet(s.player),arrival);
  }
  async function observe(command,trigger,pattern,next){
    const before=await state(),lines=[];
    if(typeof trigger==='string')await choose(trigger);else await trigger();
    let s=await until(s=>s.turns===before.turns+1&&s.mode==='dialogue',command);
    check(s,before.turns+1,before.room,before.flags.includes(gate),before.inventory.includes(cloth));
    assert.equal(s.lastCommand,command);
    for(let i=0;i<18;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      if(touch)await click('#next');else await page.keyboard.press('f');
      s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turn:s.turns,player:s.player,lines,buttons});
    await shot(command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),pattern);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else if(touch)await click('#next');else await page.keyboard.press('f');
  }
  async function bag(){
    if(!touch)return page.keyboard.press('i');
    await menu();await click('#tab-controls');await click('#menu-bag');
  }
  async function interact(item){
    if(touch)return point(item.pointerShape.x,item.pointerShape.y);
    let {player}=await state();
    if(Math.hypot(item.x-player.x,item.y-player.y)>25){
      await point(item.x,item.y+25);
      player=(await until(s=>!s.navigation.path.length,'靠近'+item.label)).player;
    }
    const dx=item.x-player.x,dy=item.y-player.y;
    const key=Math.abs(dx)>Math.abs(dy)?(dx>0?'d':'a'):(dy>0?'s':'w');
    await page.keyboard.down(key);
    try{await until(s=>s.nearby===item.label,'转向'+item.label);}
    finally{await page.keyboard.up(key);}
    await page.keyboard.press('f');
  }
  async function fetch(name,command,delta){
    const selector='#bird-'+name+'-bandage';
    const start=await state();
    await observe('examine roadrunner',()=>interact(bird(start)),/走鹃/,selector);
    await tick(850);
    const viewed=await state(),seen=bird(viewed);
    assert.ok(Math.abs(seen.x-viewed.player.x)>=20||seen.y>viewed.player.y,'走鹃不能被帽子挡住');
    await shot(name+'-clear-sightline');
    const {s,lines}=await perform(command,async()=>{
      await choose(selector);
      const mid=await until(s=>s.narrative.currentEvent==='companion_exchange'&&
        s.narrative.groundActors.some(o=>o.id==='companion:arrival'&&o.visualOptions?.beakItem===cloth),'走鹃叼起绷带');
      assert.equal(mid.dialogue,null);await shot(name+'-in-beak');
      const pickup=mid.narrative.groundActors.find(o=>o.id==='companion:arrival');
      assert.ok(Math.hypot(pickup.x-strip(start).x,pickup.y-strip(start).y)<24);
      const travel=await until(s=>s.narrative.currentEvent==='companion_exchange'&&
        s.narrative.groundActors.some(o=>o.id==='companion:arrival'&&o.visualOptions?.beakItem===cloth&&
          Math.hypot(o.x-pickup.x,o.y-pickup.y)>46),'走鹃把绷带叼回玩家身边');
      assert.equal(travel.dialogue,null);await shot(name+'-returning');
      records.push({name,elapsed:mid.narrative.elapsed,pickup,carrying:travel.narrative.groundActors});
    },{to:north,delta});
    check(s,317+delta,north,false,false);assert.match(lines.join(''),/绷带.*脚/);
    const item=strip(s),runner=bird(s);
    assert.notDeepEqual(feet(item),feet(strip(start)));
    assert.ok(Math.abs(item.x-s.player.x)>=12||item.y>s.player.y+8,'绷带应在外套外可见');
    assert.ok(Math.hypot(item.x-s.player.x,item.y-s.player.y)<35);
    assert.ok(Math.hypot(item.x-runner.x,item.y-runner.y)>=17);
    records.push({name,before:feet(strip(start)),after:feet(item),bird:feet(runner),player:feet(s.player)});
    await save(name+'-at-feet',317+delta,north,false,false);
    const taken=await perform('take bandage',()=>interact(item),{to:north,delta:1});
    check(taken.s,318+delta,north);
    await step('s',[229,255],kitchen,false,[225,107]);
    await save(name+'-back-in-kitchen',319+delta,kitchen);
  }
  async function door(open,under){
    await observe('examine front door',async()=>{
      if(touch)return point(...(open?[435,154]:[442,140]));
      await point(404,158);
      const s=await until(v=>!v.navigation.path.length,'靠近前门');
      assert.match(s.nearby,/前门/);await page.keyboard.press('f');
    },open?/开/:/关/,'#front-peek');
    const answer=open?/看不清/:/关着/;
    await observe('look through front door','#front-peek',answer,under?'#front-under':'#front-behind');
    if(under)await observe('look under front door','#front-under',/前门.*(底|下)/);
    else await observe('look behind front door','#front-behind',answer);
  }

  check(await state(),314,kitchen);
  await step('n',[225,67],north,false,[229,215]);
  await point(151,139);await until(s=>!s.navigation.path.length,'走到西北房空地');
  await bag();await press(page.getByRole('button',{name:'绷带',exact:true}));await bag();
  await perform('drop bandage',()=>click('#inventory-drop'),{to:north,delta:1});
  await save('north-cloth-dropped',316,north,false,false);
  await fetch('point','point at bandage',1);
  await load(file('north-cloth-dropped'));await fetch('fetch','roadrunner, take bandage',0);

  await load(east);check(await state(),309,kitchen);
  await step('e',[438,158],eastRoom,false,[78,164]);await save('southeast-from-kitchen',310,eastRoom);
  await door(false,false);await door(false,true);
  await load(file('southeast-from-kitchen'));
  await step('open front door',[444,161],eastRoom,true);await save('front-open',311,eastRoom,true);
  await door(true,false);await door(true,true);
  await step('e',[438,142],deck,true,[117,204]);await save('deck-from-southeast',318,deck,true);
  await step('sw',[79,186],eastRoom,true,[398,175]);await save('southeast-from-deck',319,eastRoom,true);
  await step('close front door',[438,178],eastRoom);
  await step('w',[35,164],kitchen,false,[397,158]);await save('kitchen-from-southeast',321,kitchen);
}
