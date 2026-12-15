import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const yard='front_yard',bank='south_reservoir',rim='edge_reservoir',pool='reservoir',bottom='underwater';
const wall={
  [yard]:{near:[334,205],feet:[345,209],hit:[336,145]},
  [bank]:{near:[291,151],feet:[307,145],hit:[309,98]},
  [rim]:{near:[317,155],feet:[335,140],hit:[369,127]},
};
const exits={
  s:{near:[236,185],feet:[236,202],hit:[236,222]},
  d:{near:[239,185],feet:[234,197],hit:[234,222]},
  n:{near:[236,165],feet:[236,140],hit:[236,129]},
};
const wet=new Set([rim,pool,bottom]);

export async function playReservoirPlunge({device,evidence,load,state,point,until,page,click,menu,drain,records,shot,saveReload,walkWithKeys,approaches,walk}){
  const touch=device==='touch';
  let original;
  async function start(dir,name){
    const file=join(evidence,dir,device+'-'+name+'.json');
    original=JSON.parse(await readFile(file)).engine.state;
    await load(file);
    if((await state()).heldItem)await click('#clear-hand');
  }
  const save=(name,items={})=>saveReload(name,undefined,items,original);
  async function ground(at){
    await point(...at);
    await until(s=>!s.navigation.path.length,'沿实景走到操作位置');
  }
  async function frames(startRoom,label){
    const capture=async(room,delay,frame)=>{
      const scene=await until(s=>s.narrative.currentEvent==='ranch_plunge'&&s.narrative.sceneRoom===room&&s.narrative.elapsed>=delay,frame);
      assert.equal(scene.dialogue,null);assert.equal(await page.locator('#dialogue').isVisible(),false);
      await shot(label+'-'+frame);return scene.narrative.elapsed;
    };
    const motion=await until(s=>s.narrative.currentEvent==='ranch_plunge','进入水面演出');
    const duration=motion.narrative.duration;
    if(startRoom===bank)await capture(bank,duration-2.70,'steps');
    await capture(rim,duration-1.60,'push-off');
    await capture(rim,duration-1.21,'airborne');
    await capture(pool,duration-.71,'splash');
  }
  async function action(command,send,{to,next,name,answer}={}){
    const before=await state();await send();
    const after=await until(s=>s.room===(to||before.room)&&s.lastCommand===command&&s.turns===before.turns+1,command);
    assert.equal(after.score,before.score);
    assert.equal(after.desertClock.seconds-before.desertClock.seconds,15);
    const waiting=wet.has(after.room);
    assert.equal(after.roadrunner.birdRoom,waiting?bank:after.room);assert.equal(after.roadrunner.visible,!waiting);
    if(to)assert.deepEqual(after.inventory,before.inventory);
    if(command==='jump in water'){
      assert.deepEqual([after.player.x,after.player.y],[235,176]);
      await frames(before.room,name);
    }
    const lines=[];
    if(next){
      for(let i=0;i<8&&!await page.locator(next).isVisible();i++){
        const text=(await state()).dialogue?.text;if(text)lines.push(text);
        await click('#next');
      }
      assert.ok(await page.locator(next).isVisible(),next);
    }else lines.push(...await drain());
    if(answer)assert.match(lines.join(' '),answer);
    records.push({from:before.room,to:after.room,command,turn:after.turns,time:after.desertClock.display,bird:after.roadrunner.birdRoom,lines});
  }
  async function physical(obj,at,opts,command=obj.actions[0].command){
    await action(command,async()=>{
      if(touch){const hit=at?.hit||[obj.pointerShape.x,obj.pointerShape.y];await point(...hit);}
      else{
        if(at){await ground(at.near);await walkWithKeys((await state()).room,[at.feet]);}
        assert.equal((await state()).nearby,obj.label,'脚边的 '+obj.id);
        await page.keyboard.press('f');
      }
    },opts);
  }
  async function operate(id,nextCommand,{to,name,answer}={}){
    const s=await state();
    const obj=s.objects.find(o=>['examine reservoir','look in reservoir'].includes(o.actions?.[0]?.command));
    assert.ok(obj,s.room+' 实景池壁');
    await physical(obj,wall[s.room],{next:id});
    await action(nextCommand,()=>click(id),{to,name,answer});
  }
  async function travel(dir,to,at){
    const s=await state();
    const obj=s.objects.find(o=>o.actions?.[0]?.command===dir);assert.ok(obj,s.room+' '+dir);
    await physical(obj,at,{to});
  }
  async function bag(){if(touch){await menu();await click('#tab-controls');await click('#menu-bag');}else await page.keyboard.press('i');}
  async function selectGlasses(){
    await bag();const btn=page.getByRole('button',{name:'望远镜',exact:true});if(touch)await btn.tap();else await btn.click();
    assert.equal((await state()).heldItem,'binoculars');
  }
  async function returnBank(){await travel('s',rim,exits.s);await travel('d',bank,exits.d);}
  await start('t210-verified','front_yard-after-alternate-wall-route');
  await operate('#bank-touch','touch water',{answer:/够不|碰不到|摸不到/});
  await operate('#bank-climb','climb reservoir',{answer:/高|爬不上/});
  approaches[yard]={se:[[309,194],[352,213],[389,230],[424,246],[446,255],[462,267]]};
  await walk('se',bank,'nw',{moves:1});

  await start('t184t185-portrait-verified','south-bank-before-glasses');
  assert.ok(!original.visited.includes(rim)&&!original.visited.includes(pool));
  await operate('#bank-plunge','jump in water',{to:pool,name:'first-direct-plunge'});
  const firstVisit=records.at(-1).lines;
  const edgePage=firstVisit.findIndex(line=>line.includes('蓄水池边缘'));
  assert.ok(edgePage>=0&&firstVisit.findIndex(line=>line.includes('踩水'))>edgePage,'两处初访描述按经过顺序出现');
  const fresh=await save('first-direct-plunge-afloat');
  const visited=JSON.parse(await readFile(fresh)).engine.state.visited;
  assert.ok(visited.includes(rim)&&visited.includes(pool));
  await returnBank();

  await start('t184t185-portrait-verified','south-bank-after-recovery');
  assert.equal(original.itemLoc.binoculars,'inventory');
  await operate('#bank-steps','enter water',{to:rim});
  await travel('n',pool,exits.n);
  await travel('s',rim,exits.s);
  await operate('#bank-touch','touch water',{answer:/只摸到了水/});
  await operate('#bank-plunge','jump in water',{to:pool,name:'jump-from-rim'});
  await ground([283,156]);await travel('d',bottom);
  await save('dived-with-recovered-glasses');
  await ground([357,181]);await travel('u',pool);await returnBank();
  await save('ashore-with-recovered-glasses');

  const dropAt=[304,173];
  await ground(dropAt);
  const standing=(await state()).player;
  assert.ok(Math.hypot(standing.x-dropAt[0],standing.y-dropAt[1])<4,'站定在东侧路肩再放下望远镜');
  await selectGlasses();await bag();
  await action('drop binoculars',()=>click('#inventory-drop'));
  const placed=(await state()).objects.find(o=>o.itemId==='binoculars');
  assert.ok(placed&&Math.hypot(placed.x-standing.x,placed.y-standing.y)<22,'望远镜落在脚边');
  const drop=[placed.x,placed.y];
  await ground([274,150]);await shot('glasses-left-by-eastern-trail');
  await operate('#bank-plunge','jump in water',{to:pool,name:'shore-drop-then-plunge'});
  await save('swimming-with-glasses-on-shore',{binoculars:bank});await returnBank();
  const item=(await state()).objects.find(o=>o.itemId==='binoculars');assert.ok(item);
  assert.deepEqual([item.x,item.y],drop,'读档后回到南岸仍在放下处');
  records.push({dropAt:[standing.x,standing.y],dropped:drop,returned:[item.x,item.y]});
  await physical(item,{near:[274,150],feet:[item.x,item.y],hit:[item.pointerShape.x,item.pointerShape.y]},undefined,'take binoculars');
  assert.ok((await state()).inventory.includes('binoculars'));
  await save('recovered-dry-glasses');
}
