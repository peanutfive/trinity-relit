import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pointerTarget} from '../interaction-targets.js';
import {isBlocked} from '../world.js';
import {activeSceneLayout} from '../scene-manifest.js';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater',yard='front_yard';
const beak='roadrunner_beak',hand='inventory',bird='companion:roadrunner';
const stairsUp=[[233,151],[235,139],[235,128]],stairsDown=[[239,185],[234,197],[234,222]];
const enter=[[236,165],[236,140],[236,129]],shore=[[236,185],[236,202],[236,222]];

export async function playBirdFetch({device,evidence,state,load,saveReload,page,point,until,shot,menu,click,drain,records,walkWithKeys,walk,approaches}){
  const touch=device==='touch',file=join(evidence,'t220-verified',device+'-roadrunner-holding-ruby.json');
  const original=JSON.parse(await readFile(file)).engine.state;assert.equal(original.itemLoc.ruby,beak);assert.equal(original.itemLoc.bandage,bottom);
  await load(file);
  const save=(name,ruby,bandage)=>saveReload(name,undefined,{ruby,bandage},original);
  async function check(ruby,bandage){
    const s=await state(),npc=s.objects.find(o=>o.id===bird);
    for(const [id,where] of Object.entries({ruby,bandage})){
      const items=s.objects.filter(o=>o.itemId===id);
      assert.equal(items.length,Number(where===s.room),id+' 实景物件');
      assert.equal(s.inventory.includes(id),where===hand,id+' 背包');
      if(npc)assert.equal(npc.visualOptions.beakItem===id,where===beak,id+' 鸟喙');
    }
  }
  async function ground(p){await point(...p);await until(s=>!s.navigation.path.length,'靠近绘景中的物体');}
  async function act(commands,input,{to,cost=1,next,motion}={}){
    const before=await state();await input();
    const after=await until(s=>[commands].flat().includes(s.lastCommand)&&s.turns===before.turns+cost&&s.room===(to||before.room),String(commands));
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,cost*15);assert.equal(after.score,original.score);
    assert.equal(after.roadrunner.birdRoom,after.room===yard?yard:bank);
    assert.equal(after.roadrunner.visible,[yard,bank].includes(after.room));
    if(motion){
      const actor=(s,id)=>s.narrative.groundActors.find(o=>o.id===id);
      async function sample(label,predicate){
        const frame=await until(s=>s.narrative.currentEvent==='companion_exchange'&&predicate(s),motion+' '+label);
        assert.equal(frame.dialogue,null);assert.equal(await page.locator('#dialogue').isVisible(),false);
        await shot(motion+'-'+label);
      }
      const beakHolds=(s,id)=>actor(s,'companion:arrival')?.visualOptions.beakItem===id;
      function falling(s,id){
        const o=actor(s,'companion:exchange-'+id);return o&&o.y<o.groundY-1;
      }
      if(motion==='switch-ruby-for-bandage'){
        await sample('release-ruby',s=>falling(s,'ruby'));
        await sample('receive-bandage',s=>beakHolds(s,'bandage'));
      }else if(motion==='bring-ground-ruby'){
        await sample('release-bandage',s=>falling(s,'bandage'));
        await sample('lift-ruby',s=>beakHolds(s,'ruby'));
        await sample('deliver-ruby',s=>falling(s,'ruby'));
      }else{
        await sample('approach',s=>beakHolds(s,'bandage'));
        await sample('receive',s=>s.narrative.actorVisuals.exchangeHero&&beakHolds(s,null));
      }
    }
    const lines=[];
    if(next){
      for(let i=0;i<8&&!await page.locator(next).isVisible();i++)await click('#next');
      assert.ok(await page.locator(next).isVisible(),next);
    }else lines.push(...await drain());
    records.push({from:before.room,to:after.room,command:after.lastCommand,delta:cost,turn:after.turns,time:after.desertClock.display,lines});
    return after.lastCommand;
  }
  async function send(obj,command,spot,options){
    const s=await state();assert.ok(obj,s.room+' '+command);
    return act(command,async()=>{
      if(touch){await point(...(spot?.[2]||[obj.pointerShape.x,obj.pointerShape.y]));return;}
      if(spot){await ground(spot[0]);await walkWithKeys(s.room,[spot[1]]);}
      assert.equal((await state()).nearby,obj.label,'F 应选中'+obj.id);await page.keyboard.press('f');
    },options);
  }
  async function travel(command,to,spot){const s=await state();await send(s.objects.find(o=>o.actions?.[0]?.command===command),command,spot,{to});}
  async function approach(obj){
    if(touch)return;
    const s=await state(),layout=activeSceneLayout(s.room,s);if(s.nearby===obj.label)return;
    const sign=s.routeMarker;
    const sample=[[0,8],[-9,9],[9,9],[-13,1],[13,1],[0,14],[-15,-3],[15,-3],[0,22],[-22,12],[22,12]]
      .map(([dx,dy])=>[obj.x+dx,obj.y+dy]).find(([x,y])=>!isBlocked(layout,x,y)&&!pointerTarget(s.objects,{x,y})
        &&!(sign&&x>=sign.left&&x<=sign.left+sign.width&&y>=sign.top&&y<=sign.top+sign.height));
    if(sample)await ground(sample);if((await state()).nearby!==obj.label)await walkWithKeys(s.room,[[obj.x,obj.y]]);
  }
  async function collect(id){
    const s=await state(),obj=s.objects.find(o=>o.itemId===id);assert.ok(obj);
    await approach(obj);const picked=await send(obj,['examine '+id,'take '+id]);
    if(picked==='examine '+id){await approach(obj);await send(obj,'take '+id);}
  }
  async function offer(){
    if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');
    const item=page.getByRole('button',{name:'绷带',exact:true});if(touch)await item.tap();else await item.click();
    const obj=(await state()).objects.find(o=>o.id===bird);await approach(obj);
    await send(obj,'give bandage to roadrunner',null,{motion:'switch-ruby-for-bandage'});
    if((await state()).heldItem)await click('#clear-hand');
  }
  async function request(button,command,options){
    const obj=(await state()).objects.find(o=>o.id===bird);await approach(obj);
    await send(obj,'examine roadrunner',null,{next:button});await act(command,()=>click(button),options);
  }
  await travel('u',rim,stairsUp);await travel('n',pool,enter);await ground([277,157]);await travel('d',bottom);
  await collect('bandage');await ground([357,181]);await travel('u',pool);
  await travel('s',rim,shore);await travel('d',bank,stairsDown);await check(beak,hand);
  await save('before-offering-bandage',beak,hand);await offer();await check(bank,beak);
  const exchanged=await save('shore-ruby-bird-bandage',bank,beak);
  const position=async id=>{const o=(await state()).objects.find(o=>o.itemId===id);return [o.x,o.y];};
  const firstDrop=await position('ruby');
  approaches[bank]={nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]]};
  approaches[yard]={se:[[309,194],[352,213],[389,230],[424,246],[446,255],[462,267]]};
  await walk('nw',yard,'se',{moves:1});await check(bank,beak);
  await request('#bird-take-bandage','take bandage from roadrunner',{motion:'taking-bandage-in-yard'});
  await check(bank,hand);await save('front-yard-with-bandage',bank,hand);
  await walk('se',bank,'nw',{moves:1});
  assert.deepEqual(await position('ruby'),firstDrop,'前院往返后原宝石还在南岸原处');
  await collect('ruby');await check(hand,hand);
  await save('both-recovered-after-return',hand,hand);

  await load(exchanged);await check(bank,beak);
  await request('#bird-request-ruby','ask roadrunner for ruby',{cost:0,motion:'bring-ground-ruby'});
  await check(bank,bank);
  const s=await state(),a=s.objects.find(o=>o.itemId==='ruby'),b=s.objects.find(o=>o.itemId==='bandage');
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>12,'绷带与红宝石要能分别拾取');
  const settled=s.objects.find(o=>o.id===bird);
  for(const item of [a,b]){
    assert.ok(Math.hypot(item.x-settled.x,item.y-settled.y)>=18,'鸟不能盖住地上物 '+item.itemId);
    assert.ok(Math.hypot(item.x-s.player.x,item.y-s.player.y)>=18,'人物不能盖住地上物 '+item.itemId);
  }
  await shot('both-gifts-before-stepping-aside');
  const side=[[274,150],[302,170],[189,163],[348,141],[122,165]].find(([x,y])=>
    [a,b,settled].every(o=>Math.hypot(x-o.x,y-o.y)>50)&&!pointerTarget(s.objects,{x,y},{padding:10}));
  assert.ok(side);await ground(side);
  assert.equal((await state()).turns,s.turns);
  await shot('separate-bandage-and-ruby');await save('two-gifts-on-the-bank',bank,bank);
  assert.deepEqual(await position('ruby'),[a.x,a.y]);assert.deepEqual(await position('bandage'),[b.x,b.y]);
  await collect('bandage');await check(bank,hand);await collect('ruby');await check(hand,hand);
  await save('both-recovered-after-fetch',hand,hand);
}
