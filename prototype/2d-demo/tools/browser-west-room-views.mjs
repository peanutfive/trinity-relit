import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const spare='spare_room',northwest='nw_room',yard='back_yard';
const passages={
  [spare]:{s:[[230,235],[230,270],northwest,[232,97]],w:[[82,163],[49,146],yard,[368,158]]},
  [northwest]:{n:[[232,95],[232,55],spare,[231,230]]},
  [yard]:{e:[[371,164],[409,147],spare,[93,163]]},
};

export async function playWestRoomViews({load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,shot,walkWithKeys}){
  const touch=device==='touch';
  const source=join(process.env.PLAYED_SPARE_DIR||join(evidence,'t198-final'),device+'-first-spare-room.json');
  const baseline=JSON.parse(await readFile(source)).engine.state;
  assert.equal(baseline.room,spare);assert.equal(baseline.itemLoc.binoculars,'inventory');
  const checkpoint=(name,items={})=>saveReload(name,undefined,items,baseline);
  async function action(command,input,{to,foot,name,focus,answer}={}){
    const start=await state(),endRoom=to??start.room;
    await input();
    const after=await until(s=>s.room===endRoom&&s.lastCommand===command&&s.turns===start.turns+1,command);
    assert.equal(after.desertClock.seconds-start.desertClock.seconds,15);
    assert.equal(after.score,start.score);assert.equal(after.roadrunner.visible,true);
    if(foot)assert.deepEqual([after.player.x,after.player.y],foot);
    if(focus!==undefined){
      await until(s=>s.narrative.currentEvent==='ranch_focus'&&s.narrative.elapsed>=1,'实际镜头');
      assert.equal(await page.locator('.location').isVisible(),false);
    }
    if(name)await shot(name);
    const lines=await drain();
    if(answer)assert.match(lines.join(' '),answer);
    if(focus!==undefined){
      assert.match(lines.join(' '),/近了许多/);
      assert.equal(lines.some(l=>l.includes('调好焦距')),focus);
    }
    records.push({room:start.room,to:endRoom,command,turn:after.turns,lines});return lines;
  }
  async function ground(at){
    await point(...at);await until(s=>!s.navigation.path.length,'走到实物附近');
  }
  async function road(dir){
    const before=await state(),[near,hit,to,foot]=passages[before.room][dir];
    const screen=before.room===spare&&dir==='w'||before.room===yard&&dir==='e';
    await action(dir,async()=>{
      if(screen)await point(...hit);
      else{
        await ground(near);if(touch)await point(...hit);else await walkWithKeys(before.room,[hit]);
      }
    },{to,foot});
    assert.deepEqual((await state()).inventory,before.inventory);
  }
  async function use(command,{feet,hit,near},options={}){
    const before=await state(),target=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(target,before.room+' 可见目标 '+command);
    return action(command,async()=>{
      if(touch){await point(...hit);return;}
      await ground(near||feet);
      if(near)await walkWithKeys(before.room,[feet]);
      assert.equal((await state()).nearby,target.label,command);await page.keyboard.press('f');
    },options);
  }
  async function bag(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');
  }
  async function equip(){
    if((await state()).heldItem==='binoculars')return;
    await bag();const lens=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await lens.tap();else await lens.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function clear(){if((await state()).heldItem)await click('#clear-hand');}
  async function toggle(noun,flag,open,hit){
    await clear();assert.equal((await state()).flags.includes(flag),!open);
    await action((open?'open ':'close ')+noun,()=>point(...hit));
    assert.equal((await state()).flags.includes(flag),open);
  }

  await load(source);await clear();await road('s');await checkpoint('first-northwest-room');
  await ground([230,151]);await equip();await bag();
  await action('drop binoculars',()=>click('#inventory-drop'));
  await road('n');const outside=await checkpoint('spare-with-glasses-next-door',{binoculars:northwest});
  await load(outside);await road('s');

  const floor={feet:[309,219],hit:[309,237]};
  await use('examine kitchen',{feet:[186,229],hit:[200,252]},{answer:/看不清|远/});
  const contents=await use('examine floor',floor,{name:'northwest-floor-after-return'});
  const listing=contents.find(l=>l.includes('望远镜'));assert.ok(listing);
  assert.equal(listing.match(/望远镜/g)?.length,1);assert.equal(listing.match(/走鹃/g)?.length,1);
  const glasses=(await state()).objects.find(o=>o.itemId==='binoculars');
  const {x,y,pointerShape}=glasses;
  await use('take binoculars',{feet:[x,y],hit:[pointerShape.x,pointerShape.y],near:[x+18,y+12]});
  const empty=await use('examine floor',floor,{answer:/走鹃/});
  assert.doesNotMatch(empty.join(' '),/望远镜/);await road('n');await checkpoint('returned-from-northwest');

  await load(source);await clear();
  const screen='back_yard_screen_door_open',iron='back_yard_iron_gate_open';
  await toggle('screen door',screen,true,[52,155]);await road('w');const arrived=await checkpoint('first-back-yard');
  const points={
    house:{feet:[367,108],hit:[433,84]},wall:{feet:[239,58],hit:[237,29]},
    hallway:{feet:[287,211],hit:[312,232]},gate:{feet:[142,73],hit:[90,31]},
    'screen door':{feet:[368,133],hit:[395,125]},
  };
  for(const noun of Object.keys(points)){
    const bare={wall:'stone wall',gate:'iron gate'}[noun]??noun;
    await use('examine '+bare,points[noun]);
  }
  await load(arrived);
  for(const noun of Object.keys(points)){
    await equip();await use('look at '+noun+' through binoculars',points[noun],{focus:true,name:'yard-lens-'+noun.replace(' ','-')});
  }
  await checkpoint('surveyed-back-yard');await load(arrived);
  await toggle('iron gate',iron,true,[90,53]);await equip();
  await use('look at gate through binoculars',{feet:[142,73],hit:[121,38]},{focus:true,name:'yard-open-iron-gate-lens'});
  await toggle('iron gate',iron,false,[121,61]);
  await toggle('screen door',screen,false,[395,151]);await checkpoint('both-doors-closed');
  await equip();
  await use('look at screen door through binoculars',{feet:[368,133],hit:[408,122]},{focus:true,name:'yard-closed-screen-lens'});
  await toggle('screen door',screen,true,[408,150]);await road('e');await checkpoint('returned-through-screen');
}
