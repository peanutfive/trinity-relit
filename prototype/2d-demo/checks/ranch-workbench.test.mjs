import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getRanchHotspots} from '../ranch-actions.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {benchChoices} from '../ranch-workbench.js';
import {paperRollMotion,paperRollPose} from '../ranch-workbench-art.js';
import {createNarrativeDirector} from '../narrative.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';

async function enter(safe=true){
  const g=createPrologueSession();
  await g.transitionChapter({to:'ranch',roomCandidates:['front_yard']});
  for(const flag of ['roadrunner_entered_white_door','roadrunner_at_your_side','cottage_magpie_escaped',
    'cottage_cage_rules','cage_has_lemming','tundra_lemming_rules'])g.state.setFlag(flag);
  g.state.take('cage');g.state.placeItem('lemming','cage');
  const act=async(command,cost=1)=>{
    const t=g.state.turns,lines=[];
    g.ui.text=g.ui.system=text=>lines.push(text);
    await g.processInput(command);
    assert.equal(g.state.turns-t,cost,command);
    return lines.join(' ');
  };
  for(const command of ['w','open right door','nw'])await act(command);
  if(safe)for(const command of ['n','close door','open cage','open door','s'])await act(command);
  return {g,act};
}
const tool='screwdriver';
const snapshot=(s,player)=>({...s.serialize(),visual:{player,hotspots:getRanchHotspots(s),effects:true}});

test('工作台挡住脚步，桌面与桌身能分别走到，靠近两扇窗和北门仍能辨认',async()=>{
  const {g}=await enter(),s=g.state,scene=activeSceneLayout(s.room,s),objects=getRanchHotspots(s);
  assert.ok(isBlocked(scene,301,90));
  for(const [x,y,cmd] of [[280,80,'examine workbench'],[301,70,'examine paper'],[125,37,'examine window'],[354,37,'examine window'],[237,58,'n']]){
    const target=pointerTarget(objects,{x,y},{padding:8});
    assert.equal(resolveInteraction(s,target),cmd);
    assert.ok(findPath(scene,scene.spawn,target).length,cmd);
    if(cmd==='examine workbench'||cmd==='examine paper')
      assert.equal(nearbyTarget(objects,{x:target.x,y:target.y,face:'up'}).id,target.id);
  }
  assert.equal(objects.some(o=>o.itemId===tool),false);
  assert.equal(benchChoices(s,'examine workbench')[0].command,'examine paper');
  assert.equal(benchChoices(s,'examine paper')[0].command,'look under paper');
});

test('纸角、拿纸和搜桌共用一次发现，首次捡起才得分，放下、进出口袋和存读都不再计分',async()=>{
  const {g,act}=await enter(),score=g.state.score;
  for(const cmd of ['take screwdriver','examine screwdriver'])assert.match(await act(cmd,0),/see any screwdriver/);
  const base=g.serialize();
  for(const cmd of ['take paper','move paper','search workbench','掀开纸角','look under paper']){
    await g.deserialize(structuredClone(base));
    assert.match(await act(cmd),/rolls out/);
    assert.equal(g.state.score,score);assert.ok(g.state.inRoom(tool));
    assert.match(await act('look under paper'),/again/);
    assert.match(await act('take screwdriver'),/went up by 1 point/);
    assert.equal(g.state.score,score+1);
    await act('put screwdriver in pocket');assert.ok(g.state.inPocket(tool));
    await g.deserialize(structuredClone(g.serialize()));
    assert.match(await act('put screwdriver in pocket'),/already in your pocket/);
    assert.match(await act('drop screwdriver'),/out of your pocket first/);
    assert.ok(g.state.inPocket(tool));
    await act('take screwdriver from pocket');assert.ok(g.state.carrying(tool));
    await act('drop screwdriver');assert.ok(g.state.inRoom(tool));
    assert.doesNotMatch(await act('take screwdriver'),/went up/);
    await act('n');await act('drop screwdriver');await act('s');
    assert.match(await act('search workbench'),/again/);
    assert.equal(g.state.itemAt(tool),'closet');assert.equal(g.state.score,score+1);
  }
});

test('掀纸后先滚到脚边再停在可见落点，跳过、关闭动效与重读不会再演一次',async()=>{
  const {g,act}=await enter(),s=g.state,scene=activeSceneLayout(s.room,s);
  const player={x:279,y:127,face:'up'},a=snapshot(s,player);
  await act('look under paper');rememberIndoorDrops(a,s,scene);
  const b=snapshot(s,player),m=paperRollMotion(a,b);
  assert.ok(Math.abs(m.end.x-player.x)>=18||m.end.y>player.y+2);
  assert.equal(resolveInteraction(s,m.end),'take screwdriver');
  assert.equal(paperRollPose(m,.02),null);
  const foot=paperRollPose(m,.68/m.duration),last=paperRollPose(m,1);
  assert.ok(Math.abs(foot.x-player.x)<=3.01&&Math.abs(foot.y-player.y+2)<.01);
  assert.deepEqual([last.x,last.y],[m.end.x,m.end.y-2]);
  assert.equal(paperRollMotion(b,b),null);
  assert.equal(paperRollMotion(a,{...b,visual:{...b.visual,effects:false}}),null);
  for(const skip of [false,true]){
    const dir=createNarrativeDirector();dir.onCommand(a,b,'look under paper');
    const event=dir.getState(b);
    assert.equal(event.currentEvent,'ranch_paper_roll');assert.equal(event.hidePlayer,false);
    assert.ok(event.hiddenKinds.includes(tool));
    if(skip)dir.skip();else dir.update(m.duration+.1);
    assert.ok(!dir.getState(b).hiddenKinds.includes(tool));
  }
});

test('遇蛇时不能靠工作台连续追问推迟危险',async()=>{
  const {g,act}=await enter(false);
  assert.match(await act('examine workbench'),/strikes your ankle/);
  assert.deepEqual(benchChoices(g.state,'examine workbench'),[]);
});

test('工作台与桌上的纸共用物位，桌脚和口袋各自独立，进出壁橱与存读不复制笼子',async()=>{
  const {g,act}=await enter();
  const intent=(id,x,y)=>{
    const target=pointerTarget(getRanchHotspots(g.state,{heldItem:id}),{x,y},{padding:8});
    return resolveInteraction(g.state,target,{heldItem:id});
  };
  await act('look under paper');await act('take screwdriver');await act('put screwdriver in pocket');
  assert.equal(intent(tool,280,80),'examine workbench');
  assert.match(await act('put screwdriver on paper'),/out of your pocket first/);
  assert.ok(g.state.inPocket(tool));
  await act('take screwdriver from pocket');
  assert.equal(intent(tool,280,80),'put screwdriver on workbench');
  assert.match(await act(intent(tool,280,80)),/on the brown paper/);
  assert.match(await act('put screwdriver on paper',0),/not holding/);
  assert.match(await act('drop screwdriver',0),/not holding/);
  assert.match(await act('take screwdriver from workbench'),/isn't on the workbench/);
  assert.match(await act('examine screwdriver'),/ordinary screwdriver/);
  assert.equal(intent('cage',301,70),'put cage on paper');
  await act(intent('cage',301,70));
  const score=g.state.score;
  await act('n');await g.deserialize(structuredClone(g.serialize()));await act('s');
  for(const id of [tool,'cage']){
    assert.equal(g.state.itemAt(id),'assembly_paper');
    assert.ok(!getRanchHotspots(g.state).some(o=>o.itemId===id));
  }
  assert.match(await act('examine workbench'),/birdcage, a screwdriver and bits/);
  assert.doesNotMatch(await act('look down'),/screwdriver|birdcage/);
  assert.match(await act('take cage'),/off the brown paper/);
  assert.match(await act('从纸上取回螺丝刀'),/off the brown paper/);
  assert.ok(g.state.carrying(tool)&&g.state.carrying('cage'));
  assert.equal(g.state.score,score);
});

test('批量拿起先取纸面再取地面，无论批量或单拿，螺丝刀只得一次分',async()=>{
  const {g,act}=await enter(),s=g.state,score=s.score;
  assert.match(await act('take all'),/referring/);
  assert.ok(!s.itemAt(tool));
  await act('put cage on workbench');await act('look under paper');
  assert.match(await act('take all from workbench'),/referring/);
  assert.match(await act('take all from paper'),/birdcage: Taken/);
  assert.ok(s.inRoom(tool));assert.equal(s.score,score);
  await act('put cage on table');
  assert.match(await act('take all'),/birdcage: Taken.*screwdriver: Taken.*up by 1/s);
  assert.equal(s.score,score+1);
  await act('drop screwdriver');
  assert.match(await act('examine floor'),/roadrunner and a screwdriver/);
  assert.doesNotMatch(await act('take all'),/went up/);
  for(const id of ['bandage','splinter'])s.take(id);
  for(const cmd of ['put screwdriver on workbench','put cage on paper','drop bandage','drop splinter'])await act(cmd);
  assert.match(await act('look down'),/roadrunner, a splinter \(providing light\) and a bandage/);
  assert.match(await act('take all'),/birdcage: Taken.*screwdriver: Taken.*splinter: Taken.*bandage: Taken/s);
  assert.equal(s.score,score+1);
});

test('多件收取逐项检查重量，过重物留在纸上，后面较轻的物品仍可拿起',async()=>{
  const {g,act}=await enter(),s=g.state;
  for(const id of s.inventoryList().map(item=>item.id))s.drop(id);
  for(const id of ['watch','shroud','cage','spade','splinter','bandage','screwdriver','ruby']){
    s.take(id);await act('put '+id+' on paper');
  }
  assert.match(await act('examine paper'),/ruby, a screwdriver, a bandage, a splinter \(providing light\), a spade, a birdcage, a burial shroud, a wristwatch/);
  assert.match(await act('take all from paper'),/burial shroud: Your load is too heavy.*wristwatch: Taken/s);
  assert.equal(s.itemAt('shroud'),'assembly_paper');assert.ok(s.carrying('watch'));
});

test('连续掀纸沿用原版的四次轮换，存读不中断，中文和物位一致',async()=>{
  const {g,act}=await enter();
  await act('look under paper');
  for(const word of ['interesting','extraordinary','special','unusual','interesting']){
    const reply=await act('look under paper');
    assert.ok(reply.includes('nothing '+word+'.'));
    assert.match(reply,/你又掀起牛皮纸，没发现什么/);
    await g.deserialize(structuredClone(g.serialize()));
    assert.ok(g.state.inRoom(tool));
  }
});
