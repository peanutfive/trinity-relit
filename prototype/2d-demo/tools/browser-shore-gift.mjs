import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {activeSceneLayout} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {pointerTarget} from '../interaction-targets.js';

const bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater',yard='front_yard',deck='front_deck';
const beak='roadrunner_beak',ruby='ruby',bird='companion:roadrunner';
const up=[[233,151],[235,139],[235,128]],down=[[239,185],[234,197],[234,222]];
const enter=[[236,165],[236,140],[236,129]],shore=[[236,185],[236,202],[236,222]];

export async function playShoreGift({device,evidence,state,load,saveReload,page,point,until,shot,menu,click,drain,records,walkWithKeys,walk,approaches}){
  const touch=device==='touch',file=join(evidence,'t218-verified',device+'-ordinary-return-to-bank.json');
  const original=JSON.parse(await readFile(file)).engine.state;
  assert.equal(original.room,bank);assert.equal(original.itemLoc.ruby,bottom);
  await load(file);const save=(name,location)=>saveReload(name,undefined,{ruby:location},original);
  async function ground(at){await point(...at);await until(s=>!s.navigation.path.length,'走近地面位置');}
  async function useBag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function equip(){
    if((await state()).heldItem===ruby)return;
    await useBag();const b=page.getByRole('button',{name:'红宝石',exact:true});if(touch)await b.tap();else await b.click();
  }
  async function locations(where){
    const s=await state(),item=s.objects.filter(o=>o.itemId===ruby),npc=s.objects.find(o=>o.id===bird);
    assert.equal(item.length,Number(where===s.room));
    assert.equal(s.roadrunner.rubyInBeak,where===beak);
    assert.equal(s.inventory.includes(ruby),where==='inventory');
    if(npc)assert.equal(npc.visualOptions.beakItem===ruby,where===beak);
    if([rim,pool,bottom].includes(s.room))assert.equal(npc,undefined);
  }
  async function act(commands,input,{to,next,cost=1,motion}={}){
    const before=await state();await input();const allowed=[commands].flat();
    const after=await until(s=>allowed.includes(s.lastCommand)&&s.room===(to||before.room)&&s.turns===before.turns+cost,allowed.join('/'));
    assert.equal(after.score,original.score);assert.equal(after.desertClock.seconds-before.desertClock.seconds,cost*15);
    const outdoor=[bank,yard,deck].includes(after.room);
    assert.equal(after.roadrunner.visible,outdoor);assert.equal(after.roadrunner.birdRoom,outdoor?after.room:bank);
    if(motion){
      const pose=s=>s.narrative.currentEvent==='companion_exchange'
        &&s.narrative.groundActors.find(o=>o.id==='companion:arrival')?.visualOptions;
      const dropping=after.lastCommand==='ask roadrunner for ruby',giving=after.lastCommand==='give ruby to roadrunner';
      async function sample(label,predicate){
        const event=await until(s=>pose(s)&&predicate(s,pose(s)),'拍摄 '+motion+' '+label);
        assert.equal(event.dialogue,null);assert.equal(await page.locator('#dialogue').isVisible(),false);
        await shot(motion+'-'+label);
      }
      if(dropping){
        const gem=s=>s.narrative.groundActors.find(o=>o.id==='companion:exchange-ruby'&&o.itemId==='ruby');
        await sample('fall',s=>gem(s)&&gem(s).y<gem(s).groundY-1);
        await sample('ground',s=>gem(s)&&gem(s).y>=gem(s).groundY-.1);
      }else{
        await sample('reach',(s,b)=>s.narrative.actorVisuals.exchangeHero?.actionProgress>.22&&b.carrying!==giving);
        await sample('transfer',(s,b)=>s.narrative.actorVisuals.exchangeHero?.actionProgress>.2&&b.carrying===giving);
      }
    }
    const lines=[];
    if(next){
      for(let i=0;i<8&&!await page.locator(next).isVisible();i++){
        const current=(await state()).dialogue?.text;if(current)lines.push(current);await click('#next');
      }
      assert.ok(await page.locator(next).isVisible(),next);
    }else lines.push(...await drain());
    records.push({command:after.lastCommand,from:before.room,to:after.room,turn:after.turns,delta:cost,time:after.desertClock.display,lines});
    return after.lastCommand;
  }
  async function physical(obj,commands,spot,opts){
    const s=await state();assert.ok(obj,s.room+' '+commands);
    return act(commands,async()=>{
      if(touch){await point(...(spot?.[2]||[obj.pointerShape.x,obj.pointerShape.y]));return;}
      if(spot){
        if(Math.hypot(s.player.x-spot[1][0],s.player.y-spot[1][1])>3){
          await ground(spot[0]);await walkWithKeys(s.room,[spot[1]]);
        }
      }
      assert.equal((await state()).nearby,obj.label,'用 F 选中'+obj.id);await page.keyboard.press('f');
    },opts);
  }
  async function travel(command,to,at){
    const s=await state();await physical(s.objects.find(o=>o.actions?.[0]?.command===command),command,at,{to});
  }
  async function gather(){
    let s=await state();const item=s.objects.find(o=>o.itemId===ruby);assert.ok(item);
    const nearby=s.room===bottom?[201,130]:[item.x+13,item.y+10];
    const spot=[nearby,[item.x,item.y],[item.pointerShape.x,item.pointerShape.y]];
    const result=await physical(item,['take ruby','examine ruby'],spot);
    if(result==='examine ruby'){s=await state();await physical(s.objects.find(o=>o.itemId===ruby),'take ruby',spot);}
    await locations('inventory');
  }
  async function address(command,opts){
    const s=await state(),b=s.objects.find(o=>o.id===bird);assert.ok(b);
    if(!touch&&[yard,deck].includes(s.room)){
      // Both the southeastern exit and this moving bird accept clicks. Stand on exposed ground before F.
      if(s.nearby!==b.label){
        const layout=activeSceneLayout(s.room,s),sign=s.routeMarker;
        const options=[[0,8],[-8,6],[8,6],[-12,1],[12,1],[0,13],[-10,10],[10,10],[-13,-3],[13,-3]];
        const foot=options.map(([dx,dy])=>[b.x+dx,b.y+dy]).find(([x,y])=>!isBlocked(layout,x,y)
          &&!pointerTarget(s.objects,{x,y})
          &&!(sign&&x>=sign.left&&x<=sign.left+sign.width&&y>=sign.top&&y<=sign.top+sign.height));
        assert.ok(foot,s.room+' 应能在鸟旁踩地');await ground(foot);
        if((await state()).nearby!==b.label)await walkWithKeys(s.room,[[b.x,b.y]]);
      }
      await physical(b,command,null,opts);return;
    }
    const near=[b.x+(b.x>240?-12:12),b.y+11];
    await physical(b,command,[near,[b.x,b.y],[b.pointerShape.x,b.pointerShape.y]],opts);
  }
  async function give(name){
    await equip();await address('give ruby to roadrunner',{motion:name});await locations(beak);
    if((await state()).heldItem)await click('#clear-hand');
  }
  async function refer(button,command,options={}){
    await address('examine roadrunner',{next:button});await act(command,()=>click(button),options);
  }
  await travel('u',rim,up);await travel('n',pool,enter);await ground([277,157]);await travel('d',bottom);
  await gather();await ground([357,181]);await travel('u',pool);
  await travel('s',rim,shore);await travel('d',bank,down);await locations('inventory');await save('shore-with-recovered-ruby','inventory');
  await give('shore-giving-ruby');const carried=await save('roadrunner-holding-ruby',beak);
  await refer('#bird-inspect-ruby','examine ruby');await locations(beak);
  await refer('#bird-request-ruby','ask roadrunner for ruby',{cost:0,motion:'bird-dropping-ruby'});await locations(bank);
  await save('requested-ruby-on-shore',bank);await gather();await save('picked-up-requested-ruby','inventory');

  await load(carried);await locations(beak);
  await travel('u',rim,up);await travel('n',pool,enter);await ground([277,157]);await travel('d',bottom);
  await locations(beak);await ground([357,181]);await travel('u',pool);await travel('s',rim,shore);await travel('d',bank,down);
  await locations(beak);await refer('#bird-take-ruby','take ruby from roadrunner',{motion:'shore-taking-ruby'});await locations('inventory');

  await load(carried);
  approaches[bank]={nw:[[100,143],[80,118],[62,92],[49,69],[40,48],[29,20]]};
  await walk('nw',yard,'se',{moves:1});await locations(beak);await save('front-yard-bird-with-ruby',beak);
  await refer('#bird-take-ruby','take ruby from roadrunner',{motion:'front-yard-taking-ruby'});await locations('inventory');
  await give('front-yard-regifting-ruby');await act('w',()=>point(142,113),{to:deck});await locations(beak);
  await refer('#bird-take-ruby','take ruby from roadrunner',{motion:'front-deck-taking-ruby'});await locations('inventory');
  await save('front-deck-ruby-recovered','inventory');
}
