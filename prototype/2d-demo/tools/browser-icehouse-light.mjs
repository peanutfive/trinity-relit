import assert from 'node:assert/strict';

const ice='icehouse',hall='hallway',wood='splinter';
const floorWood=s=>s.objects.find(o=>o.itemId===wood);

export async function playIcehouseLight({page,touch,entry,late,kitchen,returned,load,checkpoint,
  perform,point,until,click,press,state,tick,shot,records,menu,finishEnding}){
  let origin,pack,bird,ground;
  function check(s,turns,where,room=ice){
    assert.equal(s.room,room);assert.equal(s.turns,turns);assert.equal(s.score,origin===201?35:31);
    assert.equal(s.desertClock.seconds,4*3600+58*60+45+(turns-origin)*15);
    assert.equal(s.roadrunner.visible,bird);
    assert.deepEqual(s.inventory.filter(id=>id!==wood).sort(),pack);
    assert.equal(s.inventory.includes(wood),where==='inventory');
    const item=floorWood(s);
    assert.equal(!!item,where===ice&&room===ice);
    if(item){
      ground??=[item.x,item.y];
      assert.deepEqual([item.x,item.y],ground);
      const a=item.pointerShape,b=s.objects.find(o=>o.id==='companion:roadrunner').pointerShape;
      assert.ok(Math.hypot((a.x-b.x)/(a.rx+b.rx),(a.y-b.y)/(a.ry+b.ry))>=1,
        '木片和走鹃的触区重叠 '+JSON.stringify([a,b]));
    }
  }
  async function start(file,turns,withBird){
    const saved=await load(file),s=await state();
    origin=saved.counters.desert_clock_arrival_turn;bird=withBird;
    pack=s.inventory.filter(id=>id!==wood).sort();
    assert.equal(origin,file===kitchen?201:212);
    check(s,turns,file===kitchen?'inventory':undefined,file===kitchen?'kitchen':ice);
    records.push({file,turns,origin,bird});
  }
  async function save(name,turns,where,room){
    const saved=await checkpoint(name);
    assert.equal(saved.itemLoc.splinter,where??'japan_sandpile');
    check(await state(),turns,where,room);await shot(name);
  }
  async function shortcut(key,button){
    if(!touch)return page.keyboard.press(key);
    await menu();await click('#tab-controls');await click(button);
  }
  async function choose(selector){
    if(touch)return click(selector);
    for(let i=0;i<8;i++){
      await page.keyboard.press('Tab');
      if(await page.locator(selector+':focus').isVisible())return page.keyboard.press('f');
    }
    assert.fail('键盘无法选中 '+selector);
  }
  async function inspect(feet,tap,label){
    if(touch)return point(...tap);
    await point(...feet);
    const near=await until(s=>!s.navigation.path.length,'靠近'+label);
    assert.match(near.nearby,label);await page.keyboard.press('f');
  }
  const advance=()=>touch?click('#next'):page.keyboard.press('f');
  async function view(command,trigger,caption,next){
    const before=await state(),lines=[];
    if(typeof trigger==='string')await choose(trigger);else await trigger();
    let s=await until(v=>v.mode==='dialogue'&&v.turns===before.turns+1,command);
    check(s,before.turns+1,before.inventory.includes(wood)?'inventory':floorWood(before)&&ice);
    assert.equal(s.lastCommand,command);
    for(let i=0;i<20;i++){
      lines.push(s.dialogue.text);
      if(s.dialogue.page===s.dialogue.total)break;
      await advance();s=await state();
    }
    const buttons=await page.locator('#choices button').evaluateAll(nodes=>nodes.map(b=>b.id));
    records.push({command,turns:s.turns,player:s.player,bird:s.roadrunner.visible,lines,buttons});
    await shot(command.replaceAll(' ','-')+'-'+s.turns);
    assert.match(lines.join(''),caption);
    if(next)assert.ok(await page.locator(next).isVisible(),next);
    else await advance();
    return lines.join('');
  }
  async function cross(command,tap,to,where,arrival){
    const before=await state();await tick(550);
    const {s}=await perform(command,()=>point(...tap),{to,delta:1});
    check(s,before.turns+1,where,to);
    if(arrival)assert.deepEqual([s.player.x,s.player.y],arrival);
  }
  const light=()=>inspect([307,130],[440,67],/楼梯/);
  const look=()=>shortcut('l','#menu-look');
  const down=where=>cross('w',[118,181],ice,where,[300,154]);
  const up=where=>cross('e',[375,130],hall,where,[178,177]);
  async function floor(hasWood){
    await view('look',look,/楼梯/,'#ice-floor');
    const text=await view('look down','#ice-floor',bird?/走鹃/:/地面|地板|地上/);
    assert.equal(text.includes('木片'),hasWood);assert.equal(text.includes('走鹃'),bird);
    if(hasWood)assert.match(text,/发着光/);
  }
  async function examineWood(next){
    await view('examine splinter',async()=>{
      const item=floorWood(await state());
      if(touch)return point(item.x,item.y-7);
      const {nearby,player}=await state();
      if(!nearby?.includes('木片')){
        const dx=item.x-player.x,dy=item.y-player.y;
        const key=Math.abs(dx)>=Math.abs(dy)?(dx<0?'a':'d'):(dy<0?'w':'s');
        await page.keyboard.down(key);
        try{await until(s=>s.nearby?.includes('木片'),'接近木片');}
        finally{await page.keyboard.up(key);}
      }
      await page.keyboard.press('f');
    },/磷光/,next);
  }

  await start(entry,325,false);
  await view('look up',light,/走廊/,'#ice-stairs');
  await view('look up stairs','#ice-stairs',/看不清/);
  await view('look up',light,/走廊/,'#ice-bottom');
  await view('look under stairs','#ice-bottom',/楼梯底/);
  await view('touch wall',()=>inspect([233,103],[215,54],/墙/),/凉|湿|冷/,'#ice-ceiling');
  await view('examine ceiling','#ice-ceiling',/天花板/,'#ice-quiet');
  await view('listen to ceiling','#ice-quiet',/没有动静|安静/);
  await floor(false);await save('ice-without-wood',334);await up();

  await start(kitchen,295,true);
  await cross('open outer door',[42,172],'kitchen','inventory');
  await cross('w',[39,178],hall,'inventory',[277,174]);
  await down('inventory');await save('wood-in-icehouse',298,'inventory');
  await shortcut('i','#menu-bag');await press(page.getByRole('button',{name:'木片',exact:true}));
  await shortcut('i','#menu-bag');
  const dropped=await perform('drop splinter',()=>click('#inventory-drop'),{to:ice,delta:1});
  check(dropped.s,299,ice);await shot('wood-on-icehouse-floor');
  records.push({ground,bird:dropped.s.objects.find(o=>o.id==='companion:roadrunner'),player:dropped.s.player});
  await floor(true);await save('wood-left-behind',301,ice);
  await up(ice);await down(ice);await save('return-to-wood',303,ice);
  await examineWood('#ice-touch');await view('touch splinter','#ice-touch',/又朽又软/);
  await load(returned);check(await state(),303,ice);
  await examineWood('#ice-pickup');
  const pickup=await perform('take splinter',()=>choose('#ice-pickup'),{to:ice,delta:1});
  check(pickup.s,305,'inventory');await floor(false);await save('wood-recovered',307,'inventory');

  await start(late,335,true);await save('late-above-floor',335);
  await view('look',look,/楼梯/,'#ice-floor');
  const last=await state();
  const {s,lines}=await perform('look down',()=>choose('#ice-floor'),{to:ice,delta:0});
  assert.equal(s.mode,'ending');assert.match(lines.join(''),/裂缝/);
  await finishEnding(s,last,'last-icehouse');
}
