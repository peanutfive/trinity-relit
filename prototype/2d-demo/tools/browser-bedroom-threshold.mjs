import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const bedroom='bedroom',spare='spare_room',bath='bathroom';
const floor={
  [bedroom]:[[104,241],[104,255]],[spare]:[[311,225],[311,243]],[bath]:[[314,201],[315,219]],
};
const routes={
  [bedroom]:{w:[[76,157],[39,157],spare,[383,148]]},
  [spare]:{e:[[382,147],[423,146],bedroom,[78,156]],n:[[228,83],[228,45],bath,[236,202]]},
  [bath]:{s:[[235,213],[236,242],spare,[228,83]]},
};
export async function playBedroomThreshold({load,saveReload,state,evidence,device,point,until,page,click,menu,records,drain,shot,walkWithKeys}){
  const touch=device==='touch',source=join(process.env.PLAYED_BEDROOM_DIR||join(evidence,'t196-final'),device+'-inside-bedroom-from-yard.json');
  const baseline=JSON.parse(await readFile(source)).engine.state;
  assert.equal(baseline.room,bedroom);assert.equal(baseline.itemLoc.binoculars,'inventory');
  const save=(name,items={})=>saveReload(name,undefined,items,baseline);
  async function reach(before,command,room=before.room){
    const after=await until(s=>s.room===room&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);assert.equal(after.score,before.score);
    return after;
  }
  async function act(command,feet,hit,{near=feet,pattern,screenshot,choice,mouse=false}={}){
    const before=await state(),object=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(object,before.room+' 应能 '+command);
    if(touch||mouse)await point(...hit);
    else{
      await point(...near);await until(s=>!s.navigation.path.length,'走到'+object.label+'附近');
      if(near!==feet)await walkWithKeys(before.room,[feet]);
      assert.equal((await state()).nearby,object.label);await page.keyboard.press('f');
    }
    let after=await reach(before,command);if(screenshot)await shot(screenshot);
    let lines;
    if(choice){
      for(let i=0;i<8&&!await page.locator(choice.id).isVisible();i++)await click('#next');
      assert.ok(await page.locator(choice.id).isVisible(),choice.id);
      await click(choice.id);after=await reach(after,choice.command);lines=await drain();
      records.push({room:before.room,command:choice.command,turn:after.turns,lines});
    }else lines=await drain();
    if(pattern)assert.match(lines.join(' '),pattern);
    records.push({room:before.room,command,turn:after.turns,lines});return lines;
  }
  async function road(dir){
    const before=await state(),[near,end,to,foot]=routes[before.room][dir];
    await point(...near);await until(s=>!s.navigation.path.length,'接近门槛');
    if(touch)await point(...end);else await walkWithKeys(before.room,[end]);
    const after=await reach(before,dir,to);assert.deepEqual([after.player.x,after.player.y],foot);
    assert.deepEqual(after.inventory,before.inventory);await drain();records.push({from:before.room,command:dir,to,turn:after.turns});
  }
  async function openBag(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
  }
  async function floorBranch(start){
    const {room}=await state();
    await point(235,151);await until(s=>!s.navigation.path.length,'在中央地面停下');
    await openBag();const glass=page.getByRole('button',{name:'望远镜',exact:true});
    if(touch)await glass.tap();else await glass.click();
    await openBag();const before=await state();await click('#inventory-drop');
    await reach(before,'drop binoculars');await drain();records.push({room,command:'drop binoculars'});
    const occupied=await act('examine floor',...floor[room],{screenshot:room+'-floor-with-glasses'});
    const listing=occupied.find(l=>l.includes('望远镜'));assert.ok(listing,room+' 地板应显示实物');
    assert.equal(listing.match(/望远镜/g)?.length,1);assert.equal(listing.match(/走鹃/g)?.length,1);
    await save(room+'-with-glasses-on-floor',{binoculars:room});
    const item=(await state()).objects.find(o=>o.itemId==='binoculars');assert.ok(item);
    const at=[item.x,item.y],hit=[item.pointerShape.x,item.pointerShape.y];
    await act('take binoculars',at,hit,{near:[item.x+18,item.y+12]});
    const clear=await act('examine floor',...floor[room]);
    assert.ok(clear.some(l=>l.includes('走鹃')));assert.doesNotMatch(clear.join(' '),/望远镜/);
    assert.ok((await state()).inventory.includes('binoculars'));
    await load(start);
  }

  await load(source);
  if((await state()).heldItem)await click('#clear-hand');
  await floorBranch(source);
  await act('examine corner',[137,110],[121,87],{near:[149,126],pattern:/浅|矩形|床垫/,screenshot:'bedroom-faded-mark'});
  await act('close outside door',[419,177],[441,145],{mouse:true});
  assert.ok(!(await state()).flags.includes('ne_yard_outside_door_open'));
  await save('bedroom-with-shut-door');
  await road('w');const inSpare=await save('first-spare-room');
  await floorBranch(inSpare);
  await act('examine bedroom',[390,126],[414,112]);
  await act('examine bathroom',[257,77],[253,40]);
  await road('n');const inBath=await save('first-bathroom');
  await floorBranch(inBath);
  await act('examine sink',[215,111],[199,78],{choice:{id:'#basin-under',command:'look under sink'},pattern:/异样|特别/});
  await act('examine sink',[215,111],[199,78],{choice:{id:'#basin-listen',command:'listen to sink'},pattern:/声|静/});
  await road('s');await road('e');
  assert.ok(!(await state()).flags.includes('ne_yard_outside_door_open'));
  await save('returned-bedroom');
}
