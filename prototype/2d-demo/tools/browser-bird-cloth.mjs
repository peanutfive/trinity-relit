import assert from 'node:assert/strict';
import {pointerTarget} from '../interaction-targets.js';
import {isBlocked} from '../world.js';
import {activeSceneLayout} from '../scene-manifest.js';

const room='bathroom',beak='roadrunner_beak',hand='inventory',sink='ranch_basin';
const show='show bandage to roadrunner',pointAt='point at bandage',fetch='roadrunner, take bandage';
const bird=s=>s.objects.find(o=>o.id==='companion:roadrunner');
const loose=(s,id)=>s.objects.find(o=>o.itemId===id);
export async function playBirdCloth({start,save,load,state,action,clear,click,shot,page,device,point,
  until,menu,walkWithKeys}){
  const touch=device==='touch';
  async function check(name,bandage,ruby){
    const file=await save(name,{bandage,ruby});
    const s=await state();
    for(const [id,where] of Object.entries({bandage,ruby})){
      assert.equal(s.objects.filter(o=>o.itemId===id).length,Number(where===room),id);
      assert.equal(s.inventory.includes(id),where===hand);
      assert.equal(bird(s).visualOptions.beakItem===id,where===beak);
    }
    if(bandage===room&&ruby===room){
      const a=loose(s,'bandage'),b=loose(s,'ruby');
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>12,'红宝石与灰布应有不同落点');
    }
    return file;
  }
  async function interact(obj){
    assert.ok(obj);
    if(touch)return point(obj.pointerShape.x,obj.pointerShape.y);
    const s=await state();
    if(s.nearby!==obj.label){
      const scene=activeSceneLayout(room,s);
      // Reapproach from below, where the bird used to settle inside the south threshold.
      const feet=[[0,10],[-10,11],[10,11],[14,5],[-14,5],[0,17]].map(([dx,dy])=>[obj.x+dx,obj.y+dy])
        .find(([x,y])=>!isBlocked(scene,x,y)&&!pointerTarget(s.objects,{x,y}));
      if(feet){await point(...feet);await until(s=>!s.navigation.path.length,'靠近'+obj.label);}
      if((await state()).nearby!==obj.label)await walkWithKeys(room,[[obj.x,obj.y]]);
    }
    assert.equal((await state()).nearby,obj.label);await page.keyboard.press('f');
  }
  function capture(name,match){
    return async()=>{
      const s=await until(s=>s.narrative.currentEvent==='companion_exchange'&&
        match(s.narrative.groundActors.find(o=>o.id==='companion:arrival')?.visualOptions,
          s.narrative.groundActors.find(o=>o.id==='companion:exchange-bandage')),name);
      assert.equal(s.dialogue,null);await shot(name);
      if(name==='showing-cloth-without-giving'||name==='pointing-at-cloth-in-sink'){
        const actor=s.narrative.groundActors.find(o=>o.id==='companion:arrival');
        assert.ok(Math.abs(actor.x-s.player.x)>=18,'展示与指向时主角不能遮住鸟喙');
      }
    };
  }
  async function ask(cmd,opts={}){
    await clear();
    const next=cmd===show?'#bird-show-bandage':cmd===pointAt?'#bird-point-bandage':'#bird-fetch-bandage';
    await action('examine roadrunner',async()=>interact(bird(await state())),{next});
    if(cmd===show)await shot('cloth-in-hand-choices');
    await action(cmd,()=>click(next),{...opts,cost:cmd===fetch?0:1});
  }
  async function give(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}
    else await page.keyboard.press('i');
    const cloth=page.getByRole('button',{name:'绷带',exact:true});
    if(touch)await cloth.tap();else await cloth.click();
    await action('give bandage to roadrunner',async()=>interact(bird(await state())),{lost:['bandage'],
      animation:capture('bird-receives-cloth',b=>b?.beakItem==='bandage')});
  }
  async function take(id){
    const obj=loose(await state(),id);
    if(!(await state()).observed.includes(obj.id))await action('examine '+id,()=>interact(obj));
    await action('take '+id,async()=>interact(loose(await state(),id)),{gained:[id]});
  }

  await start('t240-polish','bathroom-before-porcelain',room);
  await ask(show,{caption:/歪|侧|偏/,animation:capture('showing-cloth-without-giving',
    (b,strip)=>b?.beakItem==='ruby'&&b.headTilt<-.24&&strip?.itemId==='bandage')});
  await check('cloth-still-held',hand,beak);
  await give();await check('cloth-in-beak',beak,room);
  await ask(pointAt,{caption:/绷带/});
  const both=await check('cloth-and-ruby-dropped',room,room);await shot('cloth-and-ruby-apart');
  await ask(pointAt,{caption:/绷带/});await check('pointed-cloth-returned',room,room);
  await load(both);
  await ask(fetch,{caption:/绷带/,animation:capture('bird-brings-loose-cloth',b=>b?.beakItem==='bandage')});
  await check('ordered-cloth-returned',room,room);

  await start('t234-final','both-gifts-on-bathroom-floor',room,sink);
  await ask(fetch,{caption:/绷带/});await check('old-floor-cloth-returned',room,room);
  await take('bandage');await take('ruby');await check('both-gifts-recovered',hand,hand);

  await start('t234-final','loaded-basin-before-fetch',room,sink);
  await ask(pointAt,{caption:/歪|侧|偏/,animation:capture('pointing-at-cloth-in-sink',
    (b,strip)=>b?.beakItem==='ruby'&&b.headTilt<-.24&&!strip)});
  await check('pointed-cloth-still-in-sink',sink,beak);
}
