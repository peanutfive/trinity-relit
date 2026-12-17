import assert from 'node:assert/strict';
import {pointerTarget} from '../interaction-targets.js';
import {isBlocked} from '../world.js';
import {activeSceneLayout} from '../scene-manifest.js';

const room='bathroom',sink='ranch_basin',beak='roadrunner_beak',hand='inventory';
const bowl={feet:[215,111],hit:[199,78]};
export async function playBasinFetch({start,save,load,state,action,inspect,equip,clear,click,shot,point,page,device,menu,until,
  toggle,pass,crossRooms,towardBedroom,walk,approaches,walkWithKeys}){
  const touch=device==='touch';
  const origin=await start('t224-bandage','before-offering-bandage','south_reservoir');
  assert.equal(origin.itemLoc.ruby,beak);assert.equal(origin.itemLoc.bandage,hand);
  const initialized=Object.hasOwn(origin.itemLoc,'knife')?{}:{knife:'cupboard'};
  const checkpoint=(name,binoculars,bandage,ruby=beak)=>save(name,{...initialized,binoculars,bandage,ruby});
  async function select(item){
    if(item==='binoculars')return equip();
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const button=page.getByRole('button',{name:'绷带',exact:true});
    if(touch)await button.tap();else await button.click();
  }
  async function deposit(id){
    await select(id);
    const fixture=(await state()).objects.find(o=>o.kind==='ranch_sink');
    await useObject(fixture,'put '+id+' in sink',{lost:[id]},bowl.hit);await clear();
  }
  async function takeFromBowl(button,command,gained){
    await clear();await inspect('examine sink',bowl.feet,bowl.hit,{next:button});
    await action(command,()=>click(button),{gained});
  }
  async function useObject(obj,command,options,hit){
    assert.ok(obj,command);
    const before=await state(),layout=activeSceneLayout(room,before);
    await action(command,async()=>{
      if(touch)return point(...(hit||[obj.pointerShape.x,obj.pointerShape.y]));
      if(before.nearby!==obj.label){
        const close=[[0,10],[-10,11],[10,11],[14,5],[-14,5],[0,17]].map(([dx,dy])=>[obj.x+dx,obj.y+dy])
          .find(([x,y])=>!isBlocked(layout,x,y)&&!pointerTarget(before.objects,{x,y}));
        if(close){await point(...close);await until(s=>!s.navigation.path.length,'靠近'+obj.label);}
        if((await state()).nearby!==obj.label)await walkWithKeys(room,[[obj.x,obj.y]]);
      }
      assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');
    },options);
  }
  async function tellBird(id){
    await clear();const s=await state(),bird=s.objects.find(o=>o.id==='companion:roadrunner');
    const next='#bird-basin-'+id;await useObject(bird,'examine roadrunner',{next});
    const capture=async()=>{
      for(const [name,match] of [
        ['reaching-the-basin',bird=>bird.pose==='offer'&&bird.y<84&&bird.bend>.65&&!bird.beakItem],
        ['bandage-in-beak',bird=>bird.y<85&&bird.beakItem==='bandage'],
        ['hopping-down-with-bandage',bird=>bird.pose==='basin_leap'&&bird.beakItem==='bandage'&&bird.y<92],
      ]){
        const frame=await until(s=>{
          const bird=s.narrative.groundActors.find(o=>o.id==='companion:arrival')?.visualOptions;
          return s.narrative.currentEvent==='companion_exchange'&&bird&&match(bird);
        },name);
        assert.equal(frame.dialogue,null);await shot(name);
      }
    };
    await action('roadrunner, take '+id,()=>click(next),{cost:0,animation:id==='bandage'?capture:undefined,
      caption:id==='bandage'?/绷带/:/叼不住|太大/});
  }
  async function recover(id){
    const loose=async()=>(await state()).objects.find(o=>o.itemId===id);
    if(!(await state()).observed.includes((await loose()).id))await useObject(await loose(),'examine '+id);
    await useObject(await loose(),'take '+id,{gained:[id]});
  }

  approaches.south_reservoir={...approaches.south_reservoir,nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]]};
  await walk('nw','front_yard','se',{moves:1});
  await action('w',()=>point(142,113),{to:'front_deck'});
  if(!(await state()).flags.includes('front_deck_left_door_open'))await toggle(true);
  await pass();await crossRooms([...towardBedroom.slice(0,3),['n',room,[228,83],[228,45]]]);
  const entry=await checkpoint('early-bathroom-with-bandage',hand,hand);
  await deposit('binoculars');await deposit('bandage');
  const full=await checkpoint('loaded-basin-before-fetch',sink,sink);
  await takeFromBowl('#basin-empty','empty sink',['bandage']);
  await checkpoint('only-glasses-in-basin',sink,hand);
  await load(full);await takeFromBowl('#basin-take-all','take all from sink',['binoculars','bandage']);
  await checkpoint('both-hand-retrieved-from-basin',hand,hand);
  await load(full);await tellBird('binoculars');await checkpoint('bird-refused-glasses',sink,sink);
  await tellBird('bandage');await checkpoint('both-gifts-on-bathroom-floor',sink,room,room);
  const s=await state(),items=['ruby','bandage'].map(id=>s.objects.filter(o=>o.itemId===id));
  assert.deepEqual(items.map(group=>group.length),[1,1]);
  const [[a],[b]]=items;assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>12,'两件落地物应能分别选取');
  await shot('bird-and-two-gifts-on-floor');
  await recover('bandage');await recover('ruby');await checkpoint('recovered-bathroom-gifts',sink,hand,hand);

  await load(entry);await deposit('bandage');await deposit('binoculars');
  await takeFromBowl('#basin-empty','empty sink',['binoculars']);
  await checkpoint('only-bandage-in-reversed-basin',hand,sink);
}
