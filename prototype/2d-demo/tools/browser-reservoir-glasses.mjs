import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater';
const shore=[[236,185],[236,202],[236,222]],entry=[[236,165],[236,140],[236,129]];
const concrete=[[291,151],[307,145],[309,98]],reflection=[[71,100],[58,83],[26,85]];
const submerged=[[290,184],[309,173],[320,161]];

export async function playReservoirGlasses({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys}){
  const touch=device==='touch';let original;
  async function start(name){
    const file=join(evidence,'t214-verified',device+'-'+name+'.json');
    original=JSON.parse(await readFile(file)).engine.state;
    assert.equal(original.itemLoc.binoculars,'inventory');
    await load(file,{birdVisible:original.room===bank});
    if((await state()).heldItem)await click('#clear-hand');
  }
  const save=(name,location)=>saveReload(name,undefined,{binoculars:location},original);
  async function ground(at){await point(...at);await until(s=>!s.navigation.path.length,'走近实物');}
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){if((await state()).heldItem==='binoculars')return;await bag();const b=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await b.tap();else await b.click();}
  async function act(command,input,{to,choice,pattern,name,warning}={}){
    const before=await state();await input();
    const after=await until(s=>s.lastCommand===command&&s.room===(to||before.room)&&s.turns===before.turns+1,command);
    assert.equal(after.score,before.score);assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
    assert.equal(after.roadrunner.birdRoom,bank);assert.equal(after.roadrunner.visible,after.room===bank);
    const lines=[];
    if(choice){
      for(let i=0;i<8&&!await page.locator(choice).isVisible();i++)await click('#next');
      assert.ok(await page.locator(choice).isVisible(),choice);
    }else{
      if(warning){
        await until(s=>s.mode==='dialogue'&&!s.narrative.busy,'登岸返池后的反馈');
        for(let i=0;i<8;i++){
          const current=await state();if(current.dialogue?.text.includes('快憋不住气'))break;
          assert.ok(current.dialogue);lines.push(current.dialogue.text);await click('#next');
        }
        assert.match((await state()).dialogue?.text||'',/快憋不住气/);
        await shot('warning-after-leaving-the-rim');
      }
      lines.push(...await drain());
    }
    if(pattern)assert.match(lines.join(' '),pattern);
    if(name)await shot(name);
    records.push({from:before.room,to:after.room,command,turn:after.turns,time:after.desertClock.display,lines});
    return lines;
  }
  async function physical(command,at,opts){
    const s=await state(),o=s.objects.find(obj=>obj.actions?.some(a=>a.command===command));assert.ok(o,s.room+' '+command);
    await act(command,async()=>{
      if(touch)await point(...(at?.[2]||[o.pointerShape.x,o.pointerShape.y]));
      else{
        if(at){await ground(at[0]);await walkWithKeys(s.room,[at[1]]);}
        assert.equal((await state()).nearby,o.label);await page.keyboard.press('f');
      }
    },opts);
  }
  await start('glasses-back-on-south-bank');
  await equip();await bag();const strap=page.getByRole('button',{name:'挂上望远镜',exact:true});
  await act('wear binoculars',()=>touch?strap.tap():strap.click());await save('glasses-worn-on-bank','worn');
  await equip();await bag();await act('put binoculars in water',()=>click('#inventory-sink-glasses'));
  await save('glasses-sunk-from-shore',bottom);
  assert.ok(!(await state()).inventory.includes('binoculars'));
  assert.ok(!(await state()).objects.some(o=>o.itemId==='binoculars'));
  const wall=(await state()).objects.find(o=>o.actions?.some(a=>['look in reservoir','examine reservoir'].includes(a.command)));
  await physical(wall.actions[0].command,concrete,{choice:'#bank-plunge'});
  await act('jump in water',()=>click('#bank-plunge'),{to:pool});
  await ground([278,155]);await physical('d',null,{to:bottom,name:'sunk-glasses-on-bottom'});
  assert.ok((await state()).objects.some(o=>o.itemId==='binoculars'));
  await physical('take binoculars',submerged);
  assert.ok((await state()).inventory.includes('binoculars'));
  await ground([357,181]);await physical('u',null,{to:pool});
  await save('recovered-previously-worn-glasses','inventory');

  await start('afloat-with-glasses');
  await physical('examine water',reflection,{choice:'#pool-breath'});
  await act('hold breath',()=>click('#pool-breath'),{pattern:/深深吸了/});
  await physical('s',shore,{to:rim});await save('holding-breath-on-rim','inventory');
  await physical('n',entry,{to:pool,pattern:/快憋不住气了/,warning:true});
  await save('afloat-after-breath-warning','inventory');
}
