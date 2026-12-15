import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createPrologueSession} from '../engine-adapter.js';

const mill='under_windmill';
const landmarks={
  ladder:{approach:[269,178],feet:[269,164],hit:[271,119]},
  windmill:{approach:[301,181],feet:[305,179],hit:[282,39]},
  water:{approach:[216,161],feet:[215,144],hit:[82,145]},
};

export async function playUnderWindmillViews({cross,load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,watch,shot,walkWithKeys}){
  const touch=device==='touch';
  const sources=process.env.PLAYED_RIM_BANK_DIR||join(evidence,'t181-north-bank-rim-final');
  async function approach(target,landmark){
    if(touch){
      const [x,y]=target.hit,marker=(await state()).routeMarker;
      if(marker)assert.ok(x<marker.left||x>marker.left+marker.width||y<marker.top||y>marker.top+marker.height,
        '路标不能拦截实物 '+landmark.id);
      await point(x,y);
    }else{
      await point(...target.approach);await until(s=>!s.navigation.path.length,'沿实景道路靠近'+landmark.label);
      await walkWithKeys(mill,[target.feet]);
      assert.equal((await state()).nearby,landmark.label,'F 应指向'+landmark.label);
      await page.keyboard.press('f');
    }
  }
  async function use(target,command,pattern,{room=mill,focus,name}={}){
    const before=await state(),landmark=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(landmark,command+' 的实物');
    await approach(landmarks[target],landmark);
    const response=await until(s=>s.lastCommand===command&&s.room===room&&s.turns===before.turns+1&&
      (focus===undefined||s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.05),command);
    assert.equal(response.desertClock.seconds-before.desertClock.seconds,15);
    assert.deepEqual(response.inventory,before.inventory);assert.equal(response.score,before.score);
    if(focus!==undefined){
      assert.equal(await page.locator('.location').isVisible(),false);
      if(touch){
        const canvas=await page.locator('canvas').boundingBox(),dialog=await page.locator('#dialogue').boundingBox();
        assert.ok(dialog&&dialog.y>=canvas.y+canvas.height-1);
      }
    }
    if(name)await shot(name);
    const lines=await drain();assert.match(lines.join(' '),pattern);
    if(focus!==undefined)assert.equal(lines.some(l=>l.includes('调好焦距')),focus);
    assert.ok(await page.locator('.location').isVisible());
    await watch();
    records.push({input:touch?'touch':'F',target,command,room,turn:response.turns,time:response.desertClock.display,lines});
  }
  async function selectGlasses(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const item=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,'binoculars');
  }

  for(const [broken,source] of [[false,'north-bank-before-second-look'],[true,'north-bank-after-rim-and-windmill']]){
    const file=join(sources,device+'-'+source+'.json'),progress=JSON.parse(await readFile(file)).engine.state;
    await load(file);assert.equal(progress.room,'north_reservoir');
    assert.equal(progress.flags.includes('binoculars_broken'),broken);
    assert.equal(progress.itemLoc.binoculars==='inventory',broken);
    await cross('se',mill,'nw',[104,49],10,true,touch?[470,255]:[454,254],[[458,263],[464,275]]);
    if((await state()).heldItem)await click('#clear-hand');
    await use('windmill','examine windmill',broken?/破损|倾翻/:/方形/,{name:broken?'broken-windmill':'intact-windmill'});
    await use('water','examine water',/浑浊/,{name:broken?'water-after-fall':'water-before-fall'});
    if(!broken){
      await use('ladder','u',/木台|平台/,{room:'windmill',name:'climbed-to-intact-deck'});
      assert.ok((await state()).objects.some(o=>o.itemId==='binoculars'));
      continue;
    }
    await use('ladder','examine ladder',/梯/, {name:'damaged-ladder-examine'});
    const saved=await saveReload('damaged-ladder-examined',undefined,{},progress);
    // The 2D ladder performs the explicit climb. Compare the free directional
    // refusal on a separate copy of the actual save using the command parser.
    const branch=createPrologueSession(),packet=JSON.parse(await readFile(saved));
    await branch.deserialize(packet.engine);
    const lines=[];branch.ui.text=line=>lines.push(line);
    await branch.processInput('u');
    assert.equal(branch.state.room,mill);assert.equal(branch.state.turns,packet.engine.state.turns);
    assert.match(lines.join(' '),/broken|破损|坏了/);
    records.push({input:'存档独立命令分支',command:'u',room:mill,delta:0,lines});
    await use('ladder','climb ladder',/爬|攀/, {name:'damaged-ladder-climb'});
    await selectGlasses();
    await use('ladder','look at ladder through binoculars',/近了许多/,{focus:true,name:'lens-ladder'});
    await use('ladder','look at ladder through binoculars',/近了许多/,{focus:false,name:'lens-ladder-repeat'});
    await use('windmill','look at windmill through binoculars',/近了许多/,{focus:true,name:'lens-frame'});
    await use('water','look at reservoir through binoculars',/近了许多/,{focus:true,name:'lens-reservoir'});
    await saveReload('under-windmill-with-glasses',undefined,{},progress);
  }
}

export async function playLandingInspection({cross,load,saveReload,state,evidence,device,point,until,page,records,drain,shot,walkWithKeys,tick}){
  const touch=device==='touch',deck='windmill',water='reservoir',bottom='underwater';
  const file=join(process.env.PLAYED_RIM_BANK_DIR||join(evidence,'t181-north-bank-rim-final'),device+'-north-bank-before-second-look.json');
  const baseline=JSON.parse(await readFile(file)).engine.state;
  const enter={safe:[269,178],feet:[269,164],hit:[271,119]};
  const planks={safe:[235,123],feet:[236,134],hit:[240,151]};
  const below={safe:[212,98],feet:[199,90],hit:[53,111]};
  const down={safe:[285,122],feet:[299,132],hit:[313,174]};
  const grabDeck={safe:[204,114],feet:[189,112],hit:[174,110]};
  const grabBottom={safe:[290,184],feet:[309,173],hit:[320,161]};

  async function act(command,destination,cost,at,name,fall){
    const before=await state();
    const object=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(object,command+' 应有可操作实物');
    if(touch){
      const hit=at?.hit??[object.pointerShape.x,object.pointerShape.y];
      await point(...hit);
    }else{
      if(at){
        await point(...at.safe);await until(s=>!s.navigation.path.length,'沿可见地面接近'+object.label);
        await walkWithKeys(before.room,[at.feet]);
      }
      assert.equal((await state()).nearby,object.label,'F 应能选择 '+object.id);
      await page.keyboard.press('f');
    }
    const finish=await until(s=>s.lastCommand===command&&s.room===destination&&s.turns===before.turns+cost,command+' 到 '+destination);
    assert.equal(finish.desertClock.seconds-before.desertClock.seconds,cost*15);
    if(fall){
      for(const [atTime,scene] of fall){
        const frame=await until(s=>s.narrative.currentEvent==='ranch_fall'&&s.narrative.elapsed>=atTime,'跌落镜头 '+scene);
        assert.equal(frame.narrative.sceneRoom,scene);await shot(name+'-'+scene);
      }
      assert.ok(finish.flags.includes('binoculars_broken'));assert.ok(!finish.inventory.includes('binoculars'));
    }else if(name)await shot(name);
    const lines=await drain(),end=await state();
    assert.equal(end.room,destination);assert.equal(end.dead,false);
    records.push({input:touch?'touch':'F',command,from:before.room,to:destination,delta:cost,turn:end.turns,
      time:end.desertClock.display,lines});
    return lines.join(' ');
  }
  async function diveAndRetrieve(name){
    await act('d',bottom,1,null,name+'-bottom');
    const submerged=await state();
    assert.ok(submerged.objects.some(o=>o.itemId==='splinter'),'能看到随人落水的发光木片');
    assert.ok(submerged.objects.some(o=>o.itemId==='binoculars'),'水底能看见实物望远镜');
    await act('take binoculars',bottom,1,grabBottom,name+'-retrieved');
    const recovered=await state();
    assert.equal(recovered.score,submerged.score+1);assert.ok(recovered.inventory.includes('binoculars'));
    assert.ok(!recovered.objects.some(o=>o.itemId==='binoculars'));
  }

  await load(file);assert.ok((await state()).inventory.includes('splinter'));
  await cross('se',mill,'nw',[104,49],10,true,[454,254],[[458,263],[464,275]]);
  const first=await act('u',deck,1,enter,'atop-intact-landing');assert.match(first,/吱呀/);
  const atTop=await saveReload('intact-landing-before-inspection',undefined,{binoculars:'windmill'},baseline);
  assert.match(await act('examine planks',deck,1,planks,'boards-first-warning'),/呻吟/);
  assert.match(await act('look down',deck,1,below,'reservoir-second-warning'),/向下弯|下沉/);
  const sagging=await saveReload('sagging-before-collapse',undefined,{binoculars:'windmill'},baseline);
  const falling=await act('examine planks',water,1,planks,'inspection-collapse',[[.65,deck],[1.95,water]]);
  assert.match(falling,/年久腐朽[\s\S]+咔嚓|年久腐朽[\s\S]+倾翻/);
  await diveAndRetrieve('inspection');

  await load(sagging,{birdVisible:false});
  await act('d',mill,1,down,'descended-from-sagging-landing');
  await act('u',water,1,enter,'return-collapse',[[.32,mill],[1.45,deck],[2.77,water]]);
  await diveAndRetrieve('return');

  await load(atTop,{birdVisible:false});
  await act('take binoculars',water,0,grabDeck,'grab-collapse',[[.65,deck],[1.95,water]]);
  await diveAndRetrieve('grab');
}
