import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const hall='hallway',sw='sw_yard',se='se_yard',west='sw_ranch',east='se_ranch';
const scenes={
  [sw]:{pair:west,wall:[[260,189],[263,226]],handle:[[108,202],[98,157]],gate:[102,201],dir:'sw'},
  [west]:{pair:sw,wall:[[304,187],[304,123]],handle:[[256,109],[242,71]],gate:[246,105],dir:'ne'},
  [se]:{pair:east,wall:[[236,189],[239,229]],handle:[[393,193],[311,166]],gate:[375,200],dir:'se'},
  [east]:{pair:se,wall:[[64,157],[81,119]],handle:[[219,81],[171,77]],gate:[207,89],dir:'nw'},
};
const walls={
  [sw]:[260,189],[se]:[236,189],[west]:[304,187],[east]:[64,157],
};
const walks={
  [hall]:{s:[[236,232],[236,273],sw,[201,91]]},
  [sw]:{e:[[421,92],[465,92],se,[60,144]],n:[[201,82],[201,51],hall,[235,235]]},
  [se]:{w:[[34,149],[16,144],sw,[425,99]]},
};

export async function playYardCrossing({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys,tick}){
  const touch=device==='touch',file=join(process.env.PLAYED_HALL_DIR||join(evidence,'t206-final'),device+'-hall-with-glasses-in-hand.json');
  const baseline=JSON.parse(await readFile(file)).engine.state;
  assert.equal(baseline.room,hall);assert.equal(baseline.itemLoc.binoculars,'inventory');
  const save=(name,items={})=>saveReload(name,undefined,items,baseline);
  const gateOpen=s=>s.room===sw||s.room===west?s.flags.includes('sw_yard_iron_gate_open'):!s.flags.includes('se_yard_iron_gate_closed');
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){if((await state()).heldItem==='binoculars')return;
    await bag();const item=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await item.tap();else await item.click();}
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function ground(p){await point(...p);await until(s=>!s.navigation.path.length,'在正常地面停下');}
  async function perform(command,send,{to,foot,choice,animation}={}){
    const before=await state();await send();
    const end=await until(s=>s.room===(to??before.room)&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(end.score,before.score);assert.equal(end.desertClock.seconds-before.desertClock.seconds,15);
    assert.equal(end.roadrunner.birdRoom,end.room);
    if(to)assert.deepEqual(end.inventory,before.inventory);
    if(foot)assert.deepEqual([end.player.x,end.player.y],foot);
    if(animation){
      assert.equal(end.narrative.currentEvent,'ranch_wall_vault');
      assert.equal(end.narrative.sceneRoom,before.room);
      assert.equal(gateOpen(end),gateOpen(before));
      assert.deepEqual([end.player.x,end.player.y],walls[to]);
      assert.equal(end.player.facing,[sw,se].includes(to)?'up':'down');
      assert.equal(end.navigation.arrival.entrance,null);
      const moving=await until(s=>s.narrative.currentEvent==='ranch_wall_vault','翻墙演出开始');
      // The last steps on the landing side have fixed lengths. The run-up varies with where F or touch began.
      const afterCut={[west]:1.09,[sw]:.71,[east]:.775,[se]:.806};
      const cut=moving.narrative.duration-afterCut[to];
      for(const [phase,sec,area] of [['brace',cut-.22,before.room],['land',cut+.19,to]]){
        const event=await until(s=>s.narrative.currentEvent==='ranch_wall_vault'&&s.narrative.elapsed>=sec,'翻墙 '+phase);
        assert.equal(event.narrative.sceneRoom,area);
        assert.equal(event.dialogue,null);
        await shot(animation+'-'+phase);records.push({animation,phase,seconds:event.narrative.elapsed,room:area});
      }
    }
    const lines=[];
    if(choice){
      const button=page.locator(choice);
      for(let i=0;i<8;i++){
        const s=await state();if(s.dialogue?.text)lines.push(s.dialogue.text);
        if(await button.isVisible())break;await click('#next');
      }
      const label=await button.innerText();assert.match(label,/翻|越/);assert.doesNotMatch(label,/西南|东南|院内|院外/);
    }else lines.push(...await drain());
    records.push({command,from:before.room,to:end.room,turn:end.turns,time:end.desertClock.display,lines});
  }
  async function walk(dir){
    const before=await state(),[near,hit,to,foot]=walks[before.room][dir];
    await perform(dir,async()=>{await ground(near);if(touch)await point(...hit);else await walkWithKeys(before.room,[hit]);},{to,foot});
  }
  async function toggle(desired){
    await clear();const s=await state(),side=scenes[s.room];assert.equal(gateOpen(s),!desired);
    await perform((desired?'open':'close')+' iron gate',()=>point(...side.handle[desired?0:1]));
    assert.equal(gateOpen(await state()),desired);await tick(550);
  }
  async function through(){
    const s=await state(),side=scenes[s.room];assert.ok(gateOpen(s));
    await perform(side.dir,()=>point(...side.gate),{to:side.pair});
  }
  async function closed(){
    const before=await state(),inside=before.room===sw;assert.ok(!gateOpen(before));
    if(touch)await point(...(inside?[63,234]:[416,234]));
    else await walkWithKeys(before.room,inside?[[99,211],[83,222]]:[[352,181],[375,200],[395,221]]);
    await until(s=>!s.navigation.path.length,'沿路走向关着的铁门');
    const after=await state();assert.equal(after.turns,before.turns);assert.equal(after.room,before.room);
    records.push({closedGate:before.room,turn:after.turns});
  }
  async function vault(name){
    await clear();const s=await state(),side=scenes[s.room],[feet,hit]=side.wall;
    const wall=s.objects.find(o=>o.actions?.some(a=>a.command==='examine wall'));assert.ok(wall);
    await perform('examine wall',async()=>{
      if(touch)await point(...hit);
      else{await ground(feet);assert.equal((await state()).nearby,wall.label);await page.keyboard.press('f');}
    },{choice:'#wall-vault'});
    await perform('jump over wall',()=>click('#wall-vault'),{to:side.pair,animation:name});
  }
  async function recover(){
    const s=await state(),item=s.objects.find(o=>o.itemId==='binoculars');assert.ok(item);
    await perform('take binoculars',async()=>{
      if(touch)await point(item.pointerShape.x,item.pointerShape.y);else{
        await ground([item.x+18,item.y+12]);await walkWithKeys(s.room,[[item.x,item.y]]);
        assert.equal((await state()).nearby,item.label);await page.keyboard.press('f');
      }
    });
  }

  await load(file);await clear();await walk('s');const atWest=await save('southwest-yard-from-hall');
  await walk('e');const atEast=await save('southeast-from-west');await walk('w');await walk('n');
  for(const [start,inside,initial] of [[atWest,sw,false],[atEast,se,true]]){
    await load(start);assert.equal(gateOpen(await state()),initial);
    if(!initial)await closed();
    await ground(inside===sw?[216,152]:[196,144]);await equip();await bag();
    await perform('drop binoculars',()=>click('#inventory-drop'));
    await vault(inside+'-default-out');assert.ok(!(await state()).inventory.includes('binoculars'));
    const outside=await save(inside+'-outside-glasses-left-behind',{binoculars:inside});
    await load(outside);await vault(inside+'-default-in');await recover();await save(inside+'-glasses-recovered');
    await load(start);await toggle(!initial);
    if(initial)await closed();
    await vault(inside+'-toggled-out');await vault(inside+'-toggled-in');
    if(initial)await toggle(true);
    await through();await through();await save(inside+'-returned-through-iron-gate');
  }
  await walk('w');await walk('n');await save('hall-after-both-yards');
}
