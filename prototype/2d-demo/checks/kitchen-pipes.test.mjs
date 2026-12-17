import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {pipeChoices,pipeCommand,pipeFall,slidePose,parseKitchenPipes} from '../kitchen-pipes.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {SCENES} from '../scene-manifest.js';
import {drawStoryProp} from '../prologue-art.js';

async function start(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'ranch',roomCandidates:['kitchen']});
  async function run(cmd,cost=1){
    const turn=e.state.turns;
    lines.length=0;await e.processInput(cmd);
    assert.equal(e.state.turns-turn,cost,cmd);
    assert.equal(e.state.room,'kitchen');
    return lines.join(' ');
  }
  return {s:e.state,run,e};
}

test('厨房墙上的两处炉管共用反馈，观察与工具视野分开，旧存档站位仍能互动',async()=>{
  const {s,run}=await start();
  const objects=getHotspots(s),pipes=pointerTarget(objects,{x:107,y:45});
  assert.equal(pipes.kind,'ranch_pipes');
  assert.equal(pointerTarget(objects,{x:128,y:72}),pipes);
  assert.equal(nearbyTarget(objects,{x:116,y:96,face:'down'}),pipes);
  assert.equal(keyboardInteraction(s,pipes).command,'examine stove pipes');
  assert.equal(keyboardInteraction(s,pipes,{observed:new Set([pipes.id])}).command,'take stove pipes');
  assert.equal(parseKitchenPipes(s,'look at stove pipes through binoculars'),null);
  assert.equal(parseKitchenPipes({room:'hallway'},'look under pipes'),null);
  assert.match(await run('examine stove pipes'),/nothing unusual in the stove pipes/);
  assert.equal(pipeChoices(s,'examine stove pipes').length,3);
  assert.match(await run('查看炉管'),/nothing interesting/);
  assert.match(await run('look under pipes'),/extraordinary under/);
  assert.match(await run('look behind stove pipes'),/nothing behind/);
  assert.match(await run('倾听炉管'),/silent/);
  assert.match(await run('take stove pipes'),/firmly attached/);
  assert.match(await run('look under cupboard'),/special under the cupboard/);
});

test('炉管放置区分未拿、口袋、容不下和没有支点，不误改物品位置',async()=>{
  const {s,run}=await start();
  assert.match(await run('put steak knife in pipes',0),/not holding a steak knife/);
  s.toPocket('bandage');
  assert.match(await run('把绷带放进炉管'),/pocket/);
  assert.ok(s.inPocket('bandage'));
  for(const id of ['spade','splinter','cage']){
    s.take(id);
    assert.match(await run(pipeCommand(s,id)),/too narrow/);
    assert.ok(s.carrying(id));
  }
  assert.match(await run('put splinter on pipes'),/no good surface/);
  assert.ok(s.carrying('splinter'));
});

test('绷带滑落只有一个可见落点，跳过动画和恢复存档均能拾回',async()=>{
  const {s,e,run}=await start();
  s.take('bandage');
  const pipes=getHotspots(s).find(o=>o.kind==='ranch_pipes');
  const {command,hint}=keyboardInteraction(s,pipes,{heldItem:'bandage'});
  assert.equal(hint,'试着放入');
  const before={...s.serialize(),visual:{player:{x:117,y:105,face:'up'},hotspots:getHotspots(s)}};
  assert.match(await run(command),/slides off/);
  rememberIndoorDrops(before,s,SCENES.kitchen);
  const fall=pipeFall(before,s,command,20);
  const cloth=state=>getHotspots(state).filter(o=>o.itemId==='bandage');
  assert.equal(cloth(s).length,1);
  const [item]=cloth(s),mid=slidePose(fall,item,20.5);
  assert.ok(mid.y>77&&mid.y<item.y);
  assert.equal(slidePose(fall,item,21),null);
  assert.equal(s.cnt('bandage_floor_x_kitchen'),item.x);
  assert.equal(s.cnt('bandage_floor_y_kitchen'),item.y);
  assert.equal(keyboardInteraction(s,item).command,'take bandage');
  await e.deserialize(e.serialize());
  assert.deepEqual(cloth(e.state).map(o=>[o.x,o.y]),[[item.x,item.y]]);
  assert.match(await run('put bandage in pipes',0),/not holding a bandage/);
  assert.match(await run('take bandage'),/pick up the bandage/);
  assert.equal(cloth(e.state).length,0);
});

test('牛排刀、螺丝刀从炉管落下后可拾回，柜中首次得分不会重复',async()=>{
  const {s,run}=await start();
  await run('take steak knife');
  s.take('screwdriver');
  const score=s.score;
  for(const id of ['knife','screwdriver']){
    assert.match(await run(pipeCommand(s,id)),/lands at your feet/);
    assert.ok(s.inRoom(id));
    const object=getHotspots(s).find(o=>o.itemId===id);
    assert.match(await run(keyboardInteraction(s,object).command),/pick up/);
    assert.ok(s.carrying(id));
  }
  await run('put knife in pipes');
  assert.match(await run('take steak knife'),/pick up the steak knife/);
  assert.equal(s.score,score);
});

test('佩戴和手持的表都会滑落，口袋里的表不会；离开厨房后看不到表，回来可以戴回',async()=>{
  const {s,e,run}=await start();
  s.wear('watch');
  const before=s.serialize();
  const input=pipeCommand(s,'watch');
  assert.equal(input,'put wristwatch in stove pipes');
  assert.match(await run(input),/taking off the wristwatch first.*wristwatch slides off/s);
  assert.ok(s.inRoom('watch'));
  s.setCnt('ranch_floor_kitchen_watch_x',142);
  s.setCnt('ranch_floor_kitchen_watch_y',109);
  assert.equal(pipeFall(before,s,input,1).id,'watch');
  const target=getHotspots(s).find(o=>o.itemId==='watch');
  assert.deepEqual([target.x,target.y],[142,109]);
  const stamps=[];
  const ctx=new Proxy({fillRect(...coords){stamps.push(coords);}},{get:(o,k)=>o[k]??(()=>{})});
  drawStoryProp(ctx,target,s,0);
  assert.ok(stamps.length>=5,'地面上的表带、表盘和数字都要绘制');
  assert.equal(keyboardInteraction(s,target).command,'take watch');
  await e.processInput('open outer door');
  await e.processInput('w');
  assert.equal(s.room,'hallway');
  assert.equal(s.itemAt('watch'),'kitchen');
  assert.equal(getHotspots(s).some(o=>o.itemId==='watch'),false);
  await e.processInput('e');
  assert.match(await run('take watch'),/pick up the wristwatch/);
  await run('put watch in pocket');
  assert.match(await run(input),/pocket/);
  assert.ok(s.inPocket('watch'));
  await run('take watch');
  assert.doesNotMatch(await run(input),/taking off/);
  await run('take watch');
  await run('wear watch');
  assert.ok(s.wearing('watch'));
});

test('炉管先取下衣物再判断是否能塞入，同一回合内只变更相关物件',async()=>{
  const {s,run}=await start();
  s.wear('shroud');s.take('bandage');
  await run('wear bandage');
  assert.match(await run(pipeCommand(s,'shroud')),/taking off the burial shroud first.*too narrow/s);
  assert.ok(s.carrying('shroud')&&s.wearing('bandage'));
  await run('wear shroud');
  assert.match(await run('把绷带放进炉管'),/taking off the bandage first.*bandage slides off/s);
  assert.ok(s.inRoom('bandage')&&s.wearing('shroud'));
  await run('take bandage');
  assert.ok(s.carrying('bandage'));
  assert.match(await run('put shroud on stove pipes'),/taking off.*no good surface/s);
  assert.ok(s.carrying('shroud'));
});
