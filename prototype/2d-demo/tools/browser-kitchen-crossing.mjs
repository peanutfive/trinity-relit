import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const southeast='se_room',kitchen='kitchen',northwest='nw_room',hall='hallway',ice='icehouse';
const openFlag='hallway_outer_door_open';
const floors={
  [southeast]:[[155,226],[155,246]],[kitchen]:[[160,226],[159,248]],[northwest]:[[309,219],[309,237]],
  [hall]:[[258,208],[260,223]],[ice]:[[250,202],[253,220]],
};
const travel={
  [southeast]:{w:[kitchen,[78,164],[35,164],[397,158]]},
  [kitchen]:{n:[northwest,[225,103],[225,67],[229,215]],e:[southeast,[394,158],[438,158],[78,164]],
    w:[hall,null,[39,178],[277,174]]},
  [northwest]:{s:[kitchen,[229,219],[229,255],[225,107]]},
  [hall]:{w:[ice,null,[118,181],[300,154]],e:[kitchen,null,[320,160],[85,185]]},
  [ice]:{e:[hall,null,[375,130],[178,177]]},
};
export async function playKitchenCrossing({device,evidence,load,saveReload,state,page,point,until,shot,menu,click,drain,records,walkWithKeys,watch}){
  const touch=device==='touch';
  const file=join(process.env.PLAYED_SOUTHEAST_ROOM_DIR||join(evidence,'t204-portrait'),device+'-first-southeast-room-from-deck.json');
  const base=JSON.parse(await readFile(file)).engine.state;
  assert.equal(base.room,southeast);assert.equal(base.itemLoc.splinter,'underwater');assert.equal(base.itemLoc.binoculars,'inventory');
  let currentBaseline=base;
  const save=(name,items={})=>saveReload(name,undefined,items,currentBaseline);
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){if((await state()).heldItem==='binoculars')return;
    await bag();const item=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await item.tap();else await item.click();}
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function ground(at){await point(...at);await until(s=>!s.navigation.path.length,'站到观察位置');}
  async function action(command,send,{to,foot,focus,name,pattern}={}){
    const before=await state();await send();
    const after=await until(s=>s.room===(to??before.room)&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(after.roadrunner.birdRoom,after.room);assert.equal(after.score,before.score);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
    if(to){assert.deepEqual(after.inventory,before.inventory);assert.deepEqual([after.player.x,after.player.y],foot);}
    if(focus!==undefined){await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1.1,'举镜');
      assert.equal(await page.locator('.location').isVisible(),false);}
    if(name)await shot(name);
    if(command==='examine stove pipes'){
      const choice=page.locator('#pipes-listen');
      for(let i=0;i<6&&!await choice.isVisible();i++)await click('#next');
      assert.ok(await choice.isVisible());
      records.push({from:before.room,to:after.room,command,turn:after.turns,lines:[(await state()).dialogue.text]});
      return action('listen to stove pipes',()=>click('#pipes-listen'),{pattern:/动静|声|静/});
    }
    const lines=await drain();
    if(pattern)assert.match(lines.join(' '),pattern);
    if(focus!==undefined){assert.match(lines.join(' '),/近了许多/);assert.equal(lines.some(l=>l.includes('调好焦距')),focus);}
    records.push({from:before.room,to:after.room,command,turn:after.turns,time:after.desertClock.display,lines});return lines;
  }
  async function move(dir){
    const before=await state(),[to,near,hit,foot]=travel[before.room][dir];
    await action(dir,async()=>{
      if(!near){await point(...hit);return;}
      await ground(near);if(touch)await point(...hit);else await walkWithKeys(before.room,[hit]);
    },{to,foot});
  }
  async function interact(command,[feet,hit,approach],options){
    const before=await state(),obj=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(obj,before.room+' '+command);
    return action(command,async()=>{
      if(touch){await point(...hit);return;}
      await ground(approach||feet);if(approach)await walkWithKeys(before.room,[feet]);
      assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');
    },options);
  }
  async function observe(noun,position,focus,name){
    if(focus===undefined)await clear();else await equip();
    return interact(focus===undefined?'examine '+noun:'look at '+noun+' through binoculars',position,{focus,name});
  }
  async function floor(focus,name){return observe('floor',floors[(await state()).room],focus,name);}
  async function door(focus){
    const s=await state(),inside=s.room===kitchen,open=s.flags.includes(openFlag);
    return observe('outer door',inside?[[90,155],open?[51,147]:[41,150]]:[[275,137],open?[307,131]:[318,138]],
      focus,(inside?'kitchen':'hall')+'-outer-door-'+(open?'open':'closed'));
  }

  await load(file);await clear();
  await action('close front door',()=>point(438,178));
  await floor(true,'floor-southeast');await move('w');
  // First visit may register the kitchen contents. Preserve all positions from this visit at later checkpoints.
  const added=base.itemLoc.knife===undefined?{knife:'cupboard'}:{};
  const first=await save('kitchen-first-arrival',added);currentBaseline=JSON.parse(await readFile(first)).engine.state;
  assert.ok(!(await state()).flags.includes(openFlag));
  await floor(false,'floor-kitchen-continued');await move('n');await floor(false,'floor-northwest-continued');
  await move('s');await floor(false);await move('e');await floor(false);await move('w');
  const pipes=[[117,97],[107,45]];
  await observe('stove pipes',pipes,undefined,'bare-stove-pipes');await observe('stove pipes',pipes,true,'stove-pipes-lens');
  await load(first);await door(true);await clear();
  await action('open outer door',()=>point(42,172));await move('w');await save('hall-with-glasses-in-hand');await door(false);
  await floor(true,'hall-floor');await observe('stairway',[[163,146],[138,142]],true,'downward-stairs');
  await move('w');assert.ok(!(await state()).inventory.some(id=>id==='splinter'||id==='lantern'));
  const lastStair=await save('first-icehouse-without-light');await watch();
  await observe('stairway',[[307,130],[440,70]],false,'icehouse-same-stairs');
  await observe('wall',[[233,103],[232,57]],true,'damp-wall');
  await floor(true,'icehouse-floor');await load(lastStair);
  await floor(true);await ground([243,163]);await bag();await action('drop binoculars',()=>click('#inventory-drop'));
  await move('e');const onLanding=await save('hall-with-glasses-downstairs',{binoculars:ice});
  await load(onLanding);await move('w');
  const mentioned=(await floor(undefined,'loose-glasses-in-icehouse')).find(l=>l.includes('望远镜'));
  assert.ok(mentioned);assert.equal(mentioned.match(/望远镜/g)?.length,1);assert.equal(mentioned.match(/走鹃/g)?.length,1);
  const item=(await state()).objects.find(o=>o.itemId==='binoculars');assert.ok(item);
  await interact('take binoculars',[[item.x,item.y],[item.pointerShape.x,item.pointerShape.y],[item.x+18,item.y+12]]);
  const after=await floor();assert.match(after.join(' '),/走鹃/);assert.doesNotMatch(after.join(' '),/望远镜/);
  await save('icehouse-with-glasses-recovered');await move('e');await move('e');await move('e');
  await save('returned-southeast-room');
}
