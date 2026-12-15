import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const corner='se_ranch',southwest='sw_ranch',bank='south_reservoir';
const views={
  house:{feet:[137,146],hit:[96,49],answer:/土坯|铁皮/},
  wall:{feet:[64,157],hit:[81,119],answer:/三四英尺|三四尺/},
  gate:{feet:[198,145],hit:[182,89],answer:/门.{0,8}开/},
  path:{feet:[308,160],hit:[311,128],answer:/石墙|围墙|小路/},
};

const westViews={
  house:{feet:[368,184],hit:[377,53]},wall:{feet:[304,187],hit:[304,123]},
  path:{feet:[253,190],hit:[251,200]},gate:{feet:[195,137],hit:[243,101]},
};

const innerWestViews={
  house:{feet:[275,91],hit:[282,40]},wall:{feet:[260,189],hit:[263,226]},
  path:{feet:[326,135],hit:[326,111]},gate:{feet:[142,161],hit:[86,172]},
};

export async function playSoutheastScenery({cross,load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,shot,walkWithKeys}){
  const touch=device==='touch';
  const westward=process.argv.includes('--southwest-scenery');
  const inWestYard=process.argv.includes('--southwest-yard');
  const source=inWestYard?join(process.env.PLAYED_SOUTHWEST_DIR||join(evidence,'t191-southwest-scenery-final'),device+'-southwest-before-local-views.json'):westward?join(process.env.PLAYED_SOUTHEAST_DIR||join(evidence,'t189-southeast-played'),device+'-southeast-arrival.json'):join(process.env.PLAYED_SOUTH_BANK_DIR||join(evidence,'t184t185-portrait-verified'),device+'-south-bank-after-recovery.json');
  const baseline=JSON.parse(await readFile(source)).engine.state;
  assert.equal(baseline.room,inWestYard?southwest:westward?corner:bank);assert.equal(baseline.itemLoc.binoculars,'inventory');
  const west=()=>cross('w',corner,'e',[419,136],10,true,[55,167],['a']);
  const east=()=>cross('e',bank,'w',[58,168],10,true,[424,136],['d']);
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const glasses=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await glasses.tap();else await glasses.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function observe(noun,{lens=false,change=false,suffix=''}={}){
    if(lens)await equip();
    const before=await state(),v=(before.room==='sw_yard'?innerWestViews:before.room===southwest?westViews:views)[noun];
    const command=lens?'look at '+noun+' through binoculars':'examine '+noun;
    const target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,command+' 的现场目标');
    let hit=v.hit;
    if(noun==='gate'&&before.room==='sw_yard'&&!before.flags.includes('sw_yard_iron_gate_open'))hit=[100,195];
    if(noun==='gate'&&before.room===southwest&&before.flags.includes('sw_yard_iron_gate_open'))hit=[230,83];
    if(touch)await point(...hit);
    else{
      await point(...v.feet);
      await until(s=>!s.navigation.path.length&&s.nearby===target.label,'走到'+target.label+'的观察位置');
      await page.keyboard.press('f');
    }
    const response=await until(s=>s.room===before.room&&s.lastCommand===command&&s.turns===before.turns+1&&
      (!lens||s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05),command);
    assert.equal(response.desertClock.seconds-before.desertClock.seconds,15);
    assert.deepEqual(response.inventory,before.inventory);assert.equal(response.score,before.score);
    if(lens)assert.equal(await page.locator('.location').isVisible(),false);
    await shot((lens?'focused-':'observed-')+noun+suffix);
    const lines=await drain();assert.match(lines.join(' '),lens?/近了许多/:v.answer);
    if(lens)assert.equal(lines.some(line=>line.includes('调好焦距')),change);
    assert.equal((await state()).mode,'exploring');
    records.push({command,input:touch?'touch':'F',room:before.room,turn:response.turns,time:response.desertClock.display,lines});
  }

  await load(source);
  if(inWestYard){
    async function door(command,hit,feet,destination){
      if((await state()).heldItem)await click('#clear-hand');
      const before=await state(),obj=before.objects.find(o=>o.actions?.some(a=>a.command===command));
      assert.ok(obj,before.room+' 有实物动作 '+command);
      if(touch)await point(...hit);
      else{
        const at=before.room===southwest?[211,128]:[133,178];
        await point(...at);await until(s=>!s.navigation.path.length,'沿路面接近西南门');
        await walkWithKeys(before.room,[feet]);
        const positioned=await until(()=>true,'等门槛通行动作结算');
        if(positioned.room===before.room&&positioned.turns===before.turns){
          assert.equal(positioned.nearby,obj.label);await page.keyboard.press('f');
        }
      }
      const after=await until(s=>s.lastCommand===command&&s.room===destination&&s.turns===before.turns+1,command);
      assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
      assert.equal(after.score,before.score);assert.deepEqual(after.inventory,before.inventory);
      const lines=await drain();records.push({from:before.room,command,to:destination,turn:after.turns,lines});
    }
    assert.ok(!(await state()).flags.includes('sw_yard_iron_gate_open'));
    await observe('gate',{lens:true,change:true,suffix:'-outside-shut'});
    await door('open iron gate',[256,109],[225,121],southwest);
    await door('ne',[246,105],[242,112],'sw_yard');
    await saveReload('inside-southwest-yard',undefined,{},baseline);
    await observe('gate',{lens:true,suffix:'-inside-same-gate'});
    await observe('house',{lens:true,change:true,suffix:'-inside'});
    await observe('path',{lens:true,change:true,suffix:'-inside'});
    await observe('wall',{lens:true,change:true,suffix:'-inside'});
    await door('close iron gate',[98,157],[109,178],'sw_yard');
    const shut=await state();assert.ok(!shut.flags.includes('sw_yard_iron_gate_open'));
    assert.ok(!shut.objects.some(o=>o.id.endsWith('iron-gate:opening')));
    if(touch)await point(63,234);
    else await walkWithKeys('sw_yard',[[99,211],[83,222]]);
    await until(s=>!s.navigation.path.length,'走向关上的西南铁门');
    const blocked=await state();
    assert.equal(blocked.room,'sw_yard');assert.equal(blocked.turns,shut.turns);
    records.push({from:'sw_yard',attempt:'sw',passable:false,delta:0});
    await observe('gate',{lens:true,change:true,suffix:'-inside-shut'});
    await door('open iron gate',[108,202],[115,187],'sw_yard');
    await door('sw',[102,201],[99,211],southwest);
    await observe('gate',{lens:true,suffix:'-outside-same-gate'});
    return;
  }
  if(westward){
    async function runWest(){
      const bird=(await state()).objects.find(o=>o.kind==='roadrunner'||o.id==='companion:roadrunner')?.pointerShape;
      const near=[[54,163],[42,170],[43,157],[62,171]].find(([x,y])=>
        !bird||Math.hypot((x-bird.x)/(bird.rx+10),(y-bird.y)/(bird.ry+10))>1);
      assert.ok(near,'西行路面应有可避开走鹃的落步点');
      return cross('w',southwest,'e',[423,189],10,true,near,['a']);
    }
    const runEast=()=>cross('e',corner,'w',[56,163],10,true,[427,189],['d']);
    await observe('wall',{lens:true,change:true,suffix:'-southeast'});
    await runWest();
    await shot('west-road-arrival');
    const arrival=await saveReload('southwest-before-local-views',undefined,{},baseline);
    await observe('wall',{lens:true,suffix:'-southwest'});
    await observe('house',{lens:true,change:true});
    await observe('path',{lens:true,change:true});
    await runEast();
    await observe('path',{lens:true,suffix:'-southeast-same-path'});
    await load(arrival);
    await observe('gate',{lens:true,change:true,suffix:'-southwest-shut'});
    assert.ok(!(await state()).flags.includes('sw_yard_iron_gate_open'));
    await runEast();
    await observe('gate',{lens:true,change:true,suffix:'-southeast-open'});
    await runWest();
    await observe('gate',{lens:true,change:true,suffix:'-southwest-again'});
    return;
  }
  await west();
  const arrived=await state();
  assert.ok(arrived.roadrunner.visible);assert.ok(!arrived.objects.some(o=>o.actions?.some(a=>/examine (water|reservoir)/.test(a.command))));
  await shot('eastern-approach');await saveReload('southeast-arrival',undefined,{},baseline);
  if((await state()).heldItem)await click('#clear-hand');
  for(const noun of Object.keys(views))await observe(noun);
  for(const noun of ['wall','gate','path','house'])await observe(noun,{lens:true,change:true});
  const saved=await saveReload('southeast-house-focus',undefined,{},baseline);
  const restored=JSON.parse(await readFile(saved)).engine.state;
  assert.equal(restored.counters.binoculars_shore_target,3);
  await observe('house',{lens:true,suffix:'-after-reload'});
  await east();await west();
  await observe('house',{lens:true,suffix:'-after-bank-roundtrip'});
}

export async function playSoutheastGate({load,saveReload,state,evidence,device,point,until,page,click,records,drain,shot,walkWithKeys,tick}){
  const touch=device==='touch', yard='se_yard', closed='se_yard_iron_gate_closed';
  const source=join(process.env.PLAYED_SOUTHEAST_DIR||join(evidence,'t189-southeast-played'),device+'-southeast-arrival.json');
  const baseline=JSON.parse(await readFile(source)).engine.state;
  const sides={
    [corner]:{feet:[225,124],opened:[171,77],shut:[219,81],approach:[232,116],dir:'nw',lip:[207,89],keys:[[223,110],[216,102],[207,89]],inside:[340,179]},
    [yard]:{feet:[349,183],opened:[311,166],shut:[393,193],approach:[353,171],dir:'se',lip:[375,200],keys:[[351,182],[362,189],[375,200]],inside:[230,119]},
  };
  async function operate(open){
    const before=await state(),side=sides[before.room],command=(open?'open':'close')+' iron gate';
    assert.equal(before.flags.includes(closed),open);
    const handle=before.objects.find(o=>o.actions?.some(a=>a.command===command));assert.ok(handle,command);
    if(touch)await point(...(open?side.shut:side.opened));
    else{
      if(before.room===yard)await walkWithKeys(yard,[[335,170],side.feet]);
      else{await point(...side.feet);await until(s=>!s.navigation.path.length,'走到院外门把手');}
      assert.equal((await state()).nearby,handle.label);
      await page.keyboard.press('f');
    }
    const after=await until(s=>s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(after.room,before.room);assert.equal(after.flags.includes(closed),!open);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);assert.deepEqual(after.inventory,before.inventory);
    const lines=await drain();await tick(650);await shot(before.room+(open?'-opened':'-closed'));
    records.push({room:before.room,command,turn:after.turns,lines});
  }
  async function nudge(through){
    const before=await state(),side=sides[before.room],other=before.room===yard?corner:yard;
    assert.equal(before.flags.includes(closed),!through);
    const exit=before.exits.find(e=>e.dir===side.dir);if(through)assert.ok(exit&&!exit.locked);
    if(!through)assert.ok(!exit||exit.locked,'关闭的门不能提供可走出口');
    if(!touch)await walkWithKeys(before.room,[side.approach]);
    const atGate=await state();assert.equal(atGate.room,before.room);assert.equal(atGate.turns,before.turns);
    if(touch)await point(...(through?side.lip:before.room===yard?[416,234]:[202,61]));
    else await walkWithKeys(before.room,side.keys);
    if(through){
      const after=await until(s=>s.room===other,'穿过敞开的门');
      assert.equal(after.turns,before.turns+1);assert.equal(after.lastCommand,side.dir);
      assert.deepEqual([after.player.x,after.player.y],side.inside);
      assert.equal(after.navigation.arrival.fromRoom,before.room);assert.deepEqual(after.inventory,before.inventory);
      await drain();
    }else{
      await tick(840);const after=await state();
      assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
      assert.ok(after.flags.includes(closed));
      await drain();
    }
    records.push({from:before.room,attempt:side.dir,to:(await state()).room,passable:through});
  }

  await load(source);if((await state()).heldItem)await click('#clear-hand');
  assert.equal((await state()).room,corner);
  for(const side of [corner,yard]){
    assert.equal((await state()).room,side);
    if(side===yard){
      const before=await state();
      if(touch)await point(326,181);
      else{
        await walkWithKeys(yard,[[325,168],[306,166]]);
        const gate=before.objects.find(o=>o.actions?.some(a=>a.command==='examine gate'));
        assert.ok(gate);await until(s=>!s.navigation.path.length&&s.nearby===gate.label,'靠近院内门叶');await page.keyboard.press('f');
      }
      await until(s=>s.lastCommand==='examine gate'&&s.turns===before.turns+1,'查看院内门叶');
      const lines=await drain();assert.match(lines.join(' '),/门.{0,9}开/);records.push({room:side,command:'examine gate',lines});
    }
    await operate(false);await nudge(false);
    await saveReload(side+'-gate-closed',undefined,{},baseline);
    assert.ok((await state()).flags.includes(closed));
    await operate(true);await nudge(true);
  }
  assert.equal((await state()).room,corner);
  await saveReload('outside-after-gate-roundtrip',undefined,{},baseline);
}
