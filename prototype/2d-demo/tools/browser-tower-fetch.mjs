import assert from 'node:assert/strict';

const room='base_of_tower',names={ruby:'红宝石',bandage:'绷带'};
const feet=o=>o.drawAt??[o.x,o.y];
const bird=s=>s.objects.find(o=>o.kind==='companion_bird');
function checkBird(player,runner){
  const [x,y]=feet(runner);
  assert.ok(Math.abs(x-player.x)>=14||y>=player.y+12||y<=player.y-60,'走鹃被披肩遮住');
}
const spots=(s,ids)=>ids.map(id=>{
  const items=s.objects.filter(o=>o.itemId===id);assert.equal(items.length,1,id);return feet(items[0]);
});

export async function playTowerFetch({page,touch,entry,loose,load,point,until,state,shot,records,
  checkpoint,perform,watch,menu,click,press}){
  async function give(id,from,name){
    assert.equal((await state()).turns,from);
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    await press(page.getByRole('button',{name:names[id],exact:true}));
    const runner=bird(await state());
    if(touch)await point(runner.pointerShape.x,runner.pointerShape.y);
    else{
      await point(runner.x+2,runner.y+10);
      const near=await until(s=>!s.navigation.path.length,'从下方接近走鹃');
      assert.equal(near.nearby,'走鹃');await page.keyboard.press('f');
    }
    const s=await until(v=>v.mode==='dialogue','走鹃接过物品');
    assert.equal(s.lastCommand,'give '+id+' to roadrunner');
    assert.equal(s.turns,from+1);assert.equal(bird(s).visualOptions.beakItem,id);
    assert.ok(!s.inventory.includes(id));await shot(name+'-choices');
    records.push({name,from,command:s.lastCommand,bird:feet(bird(s)),player:feet(s.player)});
  }
  async function frame(name,id,held){
    const s=await until(v=>v.narrative.groundActors.some(o=>held?
      o.id==='companion:arrival'&&o.visualOptions.beakItem===id:o.id==='companion:exchange-'+id),name);
    const actors=s.narrative.groundActors,runner=actors.find(o=>o.id==='companion:arrival');
    const item=actors.find(o=>o.itemId===id);
    assert.equal(s.dialogue,null);assert.equal(runner.visualOptions.beakItem===id,held);
    records.push({name,t:s.narrative.elapsed,id,held,runner:feet(runner),item:item&&feet(item)});
    await shot(name);
    checkBird(s.player,runner);
  }
  async function save(name,ids,turn,origin){
    const s=await state(),positions=spots(s,ids);
    const saved=await checkpoint(name),after=await state();
    assert.equal(saved.turns,turn);assert.equal(saved.score,30);assert.equal(saved.room,room);
    assert.equal(after.desertClock.seconds,19740+15*(turn-286));
    assert.deepEqual(spots(after,ids),positions);assert.deepEqual(feet(bird(after)),feet(bird(s)));
    assert.ok(!bird(after).visualOptions.beakItem&&!after.roadrunner.rubyOnBox);
    checkBird(after.player,bird(after));
    for(const id of Object.keys(names))assert.equal(saved.itemLoc[id],ids.includes(id)?room:'inventory');
    records.push({name,ids,positions,origin,player:feet(s.player),bird:feet(bird(s))});await shot(name);
    for(const [x,y] of positions){
      assert.ok(Math.abs(x-s.player.x)>=12||y>s.player.y+8,'物件被角色遮挡');
      assert.ok(Math.hypot(x-bird(s).x,y-bird(s).y)>8,'物件叠在走鹃上');
    }
    if(origin)for(const [x,y] of [origin,positions[0]])
      assert.ok(Math.hypot(x-positions[1][0],y-positions[1][1])>=12,'旧物压住目标原位或新落点');
    await watch(after.desertClock.seconds);
  }
  for(const id of Object.keys(names))for(const mode of ['beak','point','fetch']){
    const direct=mode==='beak',order=mode==='fetch';
    const other=direct?id:id==='ruby'?'bandage':'ruby',name=mode+'-'+id;
    const file=direct?entry:loose(id),saved=await load(file);
    assert.equal(saved.itemLoc[id],direct?'inventory':room);
    await give(other,direct?286:287,name);
    const origin=direct?null:spots(await state(),[id])[0];
    const command=order?'roadrunner, take '+id:'point at '+id;
    const {lines}=await perform(command,async()=>{
      await click('#bird-'+(order?'fetch':'point')+'-'+id);
      if(!direct){
        await frame(name+'-release',other,false);
        await frame(name+'-carry',id,true);
      }
      await frame(name+'-drop',id,false);
      await until(s=>s.mode==='dialogue',command);
    },{to:room,delta:order?0:1,screenshot:name+'-reply'});
    assert.ok(lines.join('').includes(names[id]));
    await save(name+'-returned',direct?[id]:[id,other],direct||order?288:289,origin);
  }
}
