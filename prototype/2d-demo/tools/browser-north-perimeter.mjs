import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const yard='back_yard',west='nw_ranch',east='ne_ranch';
const iron='back_yard_iron_gate_open';
const landmarks={
  [yard]:{path:[[177,185],[175,205]],gate:[[142,73],[90,31],[121,38]]},
  [west]:{road:[[81,72],[75,63]],gate:[[205,112],[229,122],[254,126]]},
  [east]:{road:[[101,89],[98,81]],wall:[[163,94],[157,121]],house:[[242,205],[95,187]],
    reservoir:[[271,182],[322,180]]},
};

export async function playNorthPerimeter({device,evidence,load,saveReload,state,page,point,until,tick,shot,menu,click,drain,records,cross}){
  const touch=device==='touch';
  const yardFile=join(process.env.PLAYED_BACK_YARD_DIR||join(evidence,'t200-final'),device+'-first-back-yard.json');
  const shoreFile=join(process.env.PLAYED_NORTH_BANK_DIR||join(evidence,'t180-north-bank-focus-final'),device+'-north-bank-water-focused.json');
  const yardBase=JSON.parse(await readFile(yardFile)).engine.state;
  const shoreBase=JSON.parse(await readFile(shoreFile)).engine.state;
  const save=(name,base=yardBase)=>saveReload(name,undefined,{},base);
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');
    const item=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await item.tap();else await item.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function turn(command,send,{to,focus,name,foot}={}){
    const before=await state();await send();
    const after=await until(s=>s.lastCommand===command&&s.room===(to??before.room)&&s.turns===before.turns+1,command);
    assert.equal(after.score,before.score);assert.deepEqual(after.inventory,before.inventory);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);assert.equal(after.roadrunner.birdRoom,after.room);
    if(foot)assert.deepEqual([after.player.x,after.player.y],foot);
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.12,'镜中实景');
      assert.ok(!(await page.locator('.location').isVisible()));
    }
    if(name)await shot(name);
    const lines=await drain();
    if(focus!==undefined){assert.match(lines.join(' '),/近了许多/);assert.equal(lines.some(l=>l.includes('调好焦距')),focus);}
    records.push({room:before.room,to:after.room,command,turn:after.turns,time:after.desertClock.display,lines});return lines;
  }
  async function observe(noun,focus,name){
    if(focus!==undefined)await equip();else await clear();
    const before=await state(),[feet,closed,open]=landmarks[before.room][noun];
    const hit=noun==='gate'&&before.flags.includes(iron)?open:closed;
    const command=focus!==undefined?'look at '+noun+' through binoculars':'examine '+(noun==='gate'?'iron gate':noun);
    const target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,before.room+' '+command);
    return turn(command,async()=>{
      if(touch)await point(...hit);else{
        await point(...feet);await until(s=>!s.navigation.path.length,'靠近地标');
        assert.equal((await state()).nearby,target.label);await page.keyboard.press('f');
      }
    },{focus,name});
  }
  async function gate(verb){
    const before=await state(),inside=before.room===yard,open=before.flags.includes(iron);
    await clear();
    if(verb==='cross'){
      assert.ok(open);return turn(inside?'nw':'se',()=>point(...(inside?[88,54]:[230,132])),{
        to:inside?west:yard,foot:inside?[200,110]:[120,92],
      });
    }
    const hit=inside?(open?[121,61]:[90,53]):(open?[254,142]:[229,135]);
    assert.equal(verb==='open',!open);await turn(verb+' iron gate',()=>point(...hit));
    assert.equal((await state()).flags.includes(iron),verb==='open');
  }
  await load(yardFile);assert.equal((await state()).room,yard);
  await observe('gate',true,'closed-gate-from-yard');await gate('open');
  await observe('gate',false,'open-gate-from-yard');await gate('cross');
  const outer=await save('outside-back-gate');
  await observe('gate',false,'same-gate-from-outside');await gate('close');
  assert.ok(!(await state()).exits.some(e=>e.dir==='se'&&!e.locked));
  if(!touch){
    const before=await state();await point(207,119);await until(s=>!s.navigation.path.length,'靠近关闭铁门');
    await page.keyboard.down('d');await page.keyboard.down('s');try{await tick(650);}
    finally{await page.keyboard.up('s');await page.keyboard.up('d');}
    const after=await state();assert.equal(after.room,west);assert.equal(after.turns,before.turns);
  }
  await observe('gate',false,'closed-gate-from-outside');await gate('open');await gate('cross');
  await observe('gate',false,'inside-regained-focus');await save('returned-through-back-gate');
  await load(yardFile);await observe('path',true,'back-yard-path');await gate('open');await gate('cross');
  await observe('road',true,'paved-road-differs-from-yard-path');
  await load(outer);

  await load(shoreFile);assert.equal((await state()).room,'north_reservoir');
  await cross('w',east,'e',[422,97],10,true,[52,91],[[35,90],[16,89]]);
  const atEast=await save('first-northeast-perimeter',shoreBase);
  await observe('road',true,'northeast-road');
  await cross('w',west,'e',[424,88],10,true,[51,88],[[35,88],[16,88]]);
  await observe('road',false,'northwest-same-road');
  const atWest=await save('northwest-perimeter-focused',shoreBase);
  await observe('road',false);
  await cross('e',east,'w',[57,88],10,true,[426,88],[[446,88],[464,88]]);
  await observe('road',false,'returned-road-in-focus');await save('returned-northeast-perimeter',shoreBase);
  await load(atWest);
  await cross('e',east,'w',[57,88],20,false,[426,88],[[446,88],[464,88]]);
  await observe('road',false);
  await load(atEast);
  for(const noun of ['road','house','wall','reservoir'])await observe(noun,undefined,'bare-northeast-'+noun);
  for(const noun of ['house','wall','reservoir'])await observe(noun,true,'lens-northeast-'+noun);
}
