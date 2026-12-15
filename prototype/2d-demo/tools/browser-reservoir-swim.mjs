import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const pool='reservoir',bottom='underwater',rim='edge_reservoir',bank='south_reservoir';
const shore={near:[236,185],feet:[236,202],hit:[236,222]};
const stairs={near:[239,185],feet:[234,197],hit:[234,222]};
const reflection={near:[71,100],feet:[58,83],hit:[26,85]};
const glow={near:[282,104],feet:[300,86],hit:[300,86]};

export async function playReservoirSwim({device,evidence,load,state,point,until,page,click,drain,shot,saveReload,walkWithKeys,records}){
  const touch=device==='touch';
  let original;
  async function start(name){
    const file=join(evidence,'t212-verified',device+'-'+name+'.json');
    original=JSON.parse(await readFile(file)).engine.state;
    await load(file,{birdVisible:false});
    assert.equal((await state()).roadrunner.birdRoom,bank);
  }
  const save=name=>saveReload(name,undefined,{},original);
  async function ground(target){
    const before=await state();await point(...target);
    const end=await until(s=>s.room===before.room&&!s.navigation.path.length,'游到'+target);
    assert.equal(end.turns,before.turns);
  }
  async function checkFrame(room,elapsed,name){
    const frame=await until(s=>s.narrative.currentEvent==='ranch_swim'&&s.narrative.sceneRoom===room&&s.narrative.elapsed>=elapsed,name);
    assert.equal(frame.dialogue,null);assert.equal(await page.locator('#dialogue').isVisible(),false);
    await shot(name);return frame.narrative.elapsed;
  }
  async function physical(command,{to,spot,landing,scene,pattern,button,next}={}){
    const before=await state(),dest=to||before.room;
    const object=before.objects.find(o=>o.actions?.[0]?.command===command);
    assert.ok(object||button,before.room+' '+command);
    if(spot&&!touch){await ground(spot.near);await walkWithKeys(before.room,[spot.feet]);}
    const start=await state();
    if(button)await click(button);
    else if(touch)await point(...(spot?.hit||[object.pointerShape.x,object.pointerShape.y]));
    else{assert.equal(start.nearby,object.label,'F命中'+object.id);await page.keyboard.press('f');}
    const end=await until(s=>s.room===dest&&s.lastCommand===command&&s.turns===before.turns+1,'实景操作'+command);
    assert.equal(end.score,before.score);assert.equal(end.desertClock.seconds-before.desertClock.seconds,15);
    assert.deepEqual(end.inventory,before.inventory);
    assert.equal(end.roadrunner.birdRoom,bank);assert.equal(end.roadrunner.visible,dest===bank);
    if(to){
      const target=landing||[start.player.x,start.player.y];
      assert.deepEqual([end.player.x,end.player.y],target,'从实际脚点完成转场');
    }
    if(scene){
      const shoreExit=to===rim;
      await checkFrame(before.room,shoreExit ? .08 : .35,scene+'-departure');
      if(shoreExit){
        const cut=await until(s=>s.narrative.currentEvent==='ranch_swim'&&s.narrative.sceneRoom===rim,'切到岸沿');
        await checkFrame(rim,cut.narrative.elapsed+.16,scene+'-brace');
        await checkFrame(rim,cut.narrative.elapsed+.46,scene+'-pull-up');
      }else await checkFrame(dest,1,scene+'-arrival');
    }
    const lines=[];
    if(next){
      for(let i=0;i<8&&!await page.locator(next).isVisible();i++)await click('#next');
      assert.ok(await page.locator(next).isVisible(),next);
    }else lines.push(...await drain());
    if(pattern)assert.match(lines.join(' '),pattern);
    if(dest===bottom){
      assert.ok((await state()).objects.some(o=>o.actions?.[0]?.command==='look up'),'有光时可辨上方水纹');
      await shot(scene?scene+'-lit-water':'underwater-after-inspection');
    }
    records.push({from:before.room,to:dest,command,turn:end.turns,time:end.desertClock.display,
      start:[start.player.x,start.player.y],arrival:[end.player.x,end.player.y],bird:end.roadrunner.birdRoom,lines});
  }
  async function ashore(name){
    await physical('s',{spot:shore,to:rim,landing:[237,158],scene:name+'-shore'});
    await physical('d',{spot:stairs,to:bank,landing:[236,166],pattern:/台阶/});
    await save(name+'-back-on-south-bank');
  }
  await start('first-direct-plunge-afloat');
  assert.equal(original.itemLoc.splinter,'inventory');assert.equal(original.itemLoc.binoculars,'windmill');
  await ground([277,157]);
  await physical('d',{to:bottom,scene:'lit-splinter-dive'});await save('submerged-with-splinter');
  await physical('look up',{spot:glow,pattern:/往上看/});
  await ground([283,156]);await physical('u',{to:pool,scene:'rise-with-splinter'});
  await ashore('intact-landing');

  await start('dived-with-recovered-glasses');
  assert.equal(original.itemLoc.splinter,bottom);assert.equal(original.itemLoc.binoculars,'inventory');
  const submerged=await state();assert.ok(submerged.objects.some(o=>o.itemId==='splinter'));
  await ground([347,181]);await physical('u',{to:pool,scene:'rise-with-glasses'});
  await save('afloat-with-glasses');
  await physical('examine water',{spot:reflection,next:'#pool-dive'});
  await physical('dive',{button:'#pool-dive',to:bottom,scene:'return-to-bottom-light'});
  await ground([148,96]);await physical('u',{to:pool,scene:'surface-away-from-lamp'});
  await ashore('glasses');
}
