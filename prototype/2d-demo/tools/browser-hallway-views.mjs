import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const hall='hallway',kitchen='kitchen',back='back_yard',yard='sw_yard',ice='icehouse';
const motions={
  [yard]:{n:[[201,82],[201,51],hall,[235,235]]},
  [hall]:{n:[[237,58],[237,17],back,[236,231]],s:[[236,232],[236,273],yard,[201,91]]},
  [back]:{s:[[235,237],[235,272],hall,[237,61]]},
};
export async function playHallwayViews({load,saveReload,state,evidence,device,point,until,page,click,records,drain,shot,walkWithKeys,watch,tick}){
  const touch=device==='touch',file=join(process.env.PLAYED_SW_YARD_DIR||join(evidence,'t192-southwest-yard-verified'),device+'-inside-southwest-yard.json');
  const baseline=JSON.parse(await readFile(file)).engine.state;
  assert.equal(baseline.room,yard);assert.equal(baseline.itemLoc.splinter,'underwater');
  async function finish(before,command,to=before.room,cost=1){
    const after=await until(s=>s.lastCommand===command&&s.room===to&&s.turns===before.turns+cost,command);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,cost*15);
    assert.equal(after.score,before.score);assert.deepEqual(after.inventory,before.inventory);
    return after;
  }
  async function road(dir){
    const before=await state(),[near,end,to,landing]=motions[before.room][dir];
    await point(...near);
    await until(s=>!s.navigation.path.length,'走到路口附近 '+dir);
    if(touch)await point(...end);else await walkWithKeys(before.room,[end]);
    const after=await finish(before,dir,to);assert.deepEqual([after.player.x,after.player.y],landing);
    await drain();records.push({from:before.room,command:dir,to,turn:after.turns});
  }
  async function act(command,feet,hit,{to,pattern,name,choice}={}){
    const before=await state(),object=before.objects.find(o=>o.actions?.some(a=>a.command===command));
    assert.ok(object,before.room+' 应能 '+command);
    if(touch)await point(...hit);
    else{
      const passageApproach={
        hallway:{w:[170,177],e:[290,178]},icehouse:{e:[313,155]},kitchen:{w:[70,184]},
      };
      const approach=passageApproach[before.room]?.[command]||feet;
      await point(...approach);
      await until(s=>!s.navigation.path.length,'走到'+object.label+'旁');
      if(approach!==feet)await walkWithKeys(before.room,[feet]);
      const here=await until(()=>true,'门槛结算');
      if(here.room===before.room&&here.turns===before.turns){
        assert.equal(here.nearby,object.label,object.id);
        await page.keyboard.press('f');
      }
    }
    const after=await finish(before,command,to);if(name)await shot(name);
    let lines;
    if(choice){
      while(!(await page.getByRole('button',{name:choice.label}).isVisible())&&(await state()).mode==='dialogue'){
        await click('#next');
      }
      const button=page.getByRole('button',{name:choice.label});
      assert.ok(await button.isVisible(),'门上的主动观察选项');
      if(touch)await button.tap();else await button.click();
      await finish(after,choice.command);lines=await drain();assert.match(lines.join(' '),choice.text);
      records.push({room:before.room,command:choice.command,lines});
    }else lines=await drain();
    if(pattern)assert.match(lines.join(' '),pattern);
    records.push({room:before.room,command,to:after.room,turn:after.turns,lines});
  }

  async function tryShutDoor(){
    const before=await state(),fromHall=before.room===hall,dir=fromHall?'e':'w';
    assert.ok(!before.flags.includes('hallway_outer_door_open'));
    assert.ok(!before.objects.some(o=>o.id.endsWith('outer-door:opening')));
    if(touch)await point(...(fromHall?[347,196]:[16,211]));
    else await walkWithKeys(before.room,[fromHall?[319,179]:[43,185]]);
    await tick(900);
    const after=await state();assert.equal(after.room,before.room);assert.equal(after.turns,before.turns);
    assert.ok(!after.flags.includes('hallway_outer_door_open'));
    records.push({room:before.room,attempt:dir,passable:false,delta:0});
  }
  await load(file);if((await state()).heldItem)await click('#clear-hand');
  await road('n');
  if(process.argv.includes('--icehouse-views')){
    await act('examine darkness',[180,124],[115,123],{pattern:/傻瓜.+窃笑/,name:'hall-darkness'});
    await act('examine stairs',[163,146],[138,143],{pattern:/楼梯|台阶|阶梯/,name:'hall-stairs'});
    await act('w',[140,177],[118,181],{to:ice});
    assert.ok(!(await state()).inventory.some(id=>id==='splinter'||id==='lantern'));
    await saveReload('icehouse-without-light-source',undefined,{},baseline);await watch();
    await act('look up',[307,130],[440,67],{pattern:/走廊/,name:'daylight-above-stairs'});
    await act('touch wall',[215,104],[215,54],{pattern:/凉|湿|冷/,name:'icehouse-cold-wall'});
    await act('e',[333,152],[375,130],{to:hall});
  }else{
    const peek={label:/透过门看/,command:'look through outer door',text:/关/};
    const listen={label:/贴近听|听听/,command:'listen to outer door',text:/声|静/};
    await saveReload('hallway-entry',undefined,{},baseline);
    await act('examine outer door',[275,137],[318,138],{choice:peek,name:'hall-outer-door'});
    await act('examine outer door',[275,137],[318,138],{choice:listen});
    await act('open outer door',[300,171],[321,163]);
    await act('e',[319,178],[320,160],{to:kitchen});
    await act('close outer door',[71,163],[52,168]);
    const kitchenItems=baseline.itemLoc.knife===undefined?{knife:'cupboard'}:{};
    await saveReload('kitchen-outer-door-shut',undefined,kitchenItems,baseline);
    await tryShutDoor();
    await act('examine outer door',[90,155],[41,150],{choice:peek,name:'kitchen-outer-door'});
    await act('open outer door',[65,183],[42,172]);
    await act('w',[44,185],[39,178],{to:hall});
    await act('examine outer door',[275,137],[307,131],{choice:{...peek,text:/看不清|难以看清/}});
    await act('close outer door',[291,165],[307,165]);
    await tryShutDoor();
    await road('n');await saveReload('through-to-back-yard',undefined,kitchenItems,baseline);
    await road('s');
  }
  await road('s');await watch();
}
