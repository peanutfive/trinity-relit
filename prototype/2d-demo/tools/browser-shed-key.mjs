import assert from 'node:assert/strict';

const room='tower_roadside_shed',key='key_padlock',view='look at shelter through binoculars';
const floor=s=>s.objects.filter(o=>o.itemId===key);
const feet=o=>o.drawAt??[o.x,o.y];
export async function playShedKey({page,touch,entry,seen,load,checkpoint,point,until,state,tick,
  shot,records,click,press,perform,menu,finishEnding,watch}){
  async function look(){
    if(touch)return point(404,120);
    if((await state()).nearby!=='覆土掩体')await point(370,157);
    await until(s=>!s.navigation.path.length&&s.nearby==='覆土掩体','靠近掩体');
    await page.keyboard.press('f');
  }
  async function keyOnLock(name,available){
    await tick(590);await shot(name+'-case');
    const silver=await page.locator('canvas').evaluate(canvas=>{
      const z=canvas.width/480;
      const rgba=canvas.getContext('2d').getImageData(158*z,82*z,14*z,18*z).data;
      let n=0;
      for(let i=0;i<rgba.length;i+=4)
        if(rgba[i+2]>108&&Math.abs(rgba[i]-rgba[i+2])<43)n++;
      return n;
    });
    records.push({name,silver});assert.equal(silver>0,available,'钢钥匙应只在取回前留在挂锁上');
  }
  async function lens(name,turn,available){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:'望远镜',exact:true}));
    if(turn>289){
      const before=await state(),end=await perform(view,look,{delta:0,to:room});
      assert.ok(end.s.flags.includes('desert_time_terminal_river'));
      assert.doesNotMatch(end.lines.join(''),/钢钥匙/);
      await finishEnding(end.s,before,name);check(await state(),289,true);return;
    }
    await look();
    let s=await until(v=>v.mode==='dialogue',view);
    assert.equal(s.lastCommand,view);assert.equal(s.turns,turn);assert.equal(s.score,available?34:38);
    const lines=[];
    while(s.mode==='dialogue'){
      lines.push(s.dialogue.text);
      if(s.dialogue.text.includes('长木箱'))await keyOnLock(name,available);
      if(s.dialogue.page===s.dialogue.total)break;
      await click('#next');s=await state();
    }
    records.push({name,turn,lines});
    assert.match(lines.join(''),/长木箱/);assert.equal(lines.join('').includes('钢钥匙'),available);
    for(const action of ['ask','point'])assert.equal(await page.locator('#shed-key-'+action).isVisible(),available);
    await shot(name+'-last');
    if(!available)await click('#next');
  }
  function check(s,turn,held){
    assert.equal(s.room,room);assert.equal(s.turns,turn);assert.equal(s.score,held?38:37);
    assert.equal(s.desertClock.seconds,19740+15*(turn-286));
    assert.equal(s.inventory.filter(i=>i===key).length,Number(held));
    assert.equal(floor(s).length,held?0:1);assert.ok(s.roadrunner.visible);
    assert.ok(s.inventory.includes('binoculars'));
  }
  async function save(name,turn,held){
    const before=await state();check(before,turn,held);
    const data=await checkpoint(name),after=await state();
    assert.equal(data.itemLoc[key],held?'inventory':room);check(after,turn,held);
    assert.deepEqual(floor(before).map(feet),floor(after).map(feet));
    assert.ok(!after.heldItem);await shot(name);return after;
  }
  async function flight(name){
    const times=[];
    for(const f of [.16,.52,.76,.88]){
      const s=await until(v=>v.narrative.currentEvent==='companion_steel'&&
        v.narrative.elapsed>=f*v.narrative.duration,'走鹃取钥匙 '+f);
      const actors=s.narrative.groundActors,bird=actors.find(o=>o.kind==='companion_bird');
      times.push({t:s.narrative.elapsed,actors});
      await shot(name+'-flight-'+Math.round(f*100));
      assert.equal(s.dialogue,null);
      assert.ok(s.narrative.hiddenKinds.includes('companion_bird'));
      assert.ok(s.narrative.hiddenKinds.includes(key));
      if(f===.52)assert.ok(!bird);
      if(f===.76)assert.equal(bird?.visualOptions.beakItem,key);
      if(f===.88){
        assert.ok(!bird.visualOptions.beakItem);
        assert.equal(actors.filter(o=>o.itemId===key).length,1);
        assert.ok(s.player.x-bird.x>=18,'放下钥匙时走鹃不得藏在身后');
      }
    }
    records.push({name,times});
  }
  for(const name of ['ask','point','resume']){
    const pointing=name==='point',initial=name==='resume'?287:286,turn=initial+(pointing?2:1);
    const original=await load(name==='resume'?seen:entry);
    assert.equal(original.turns,initial);assert.equal(original.score,initial===286?31:34);
    await lens(name,initial+1,true);
    const command=pointing?'point at key':'ask roadrunner for key';
    await perform(command,async()=>{
      await click(pointing?'#shed-key-point':'#shed-key-ask');await flight(name);
    },{to:room,delta:pointing?1:0});
    const s=await save(name+'-key-on-ground',turn,false),item=floor(s)[0],[x,y]=feet(item);
    records.push({name,at:[x,y],player:feet(s.player)});
    assert.ok(s.player.x-x>=13,'钢钥匙被遮住');
    await perform('take steel key',async()=>{
      if(touch)return point(x,y);
      await page.keyboard.down('a');
      try{await until(v=>v.nearby===item.label,'走近钢钥匙');}finally{await page.keyboard.up('a');}
      await page.keyboard.press('f');
    },{delta:1,to:room,screenshot:name+'-take'});
    await save(name+'-key-held',turn+1,true);await watch(19740+15*(turn+1-286));
    await lens(name+'-after',turn+2,false);
  }
}
