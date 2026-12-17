import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {landingChoices,parseTowerView} from '../tower-landing.js';
import {cableAt} from '../tower-landing-art.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';
import {TOWER_ENDING} from '../tower-ladder.js';
import {headlightsBounds} from '../tower-lights-art.js';

test('车灯近景避开不同站位、画幅下人物的头部',()=>{
  for(const portrait of [false,true])for(let px=125;px<=450;px++){
    const {x,w}=headlightsBounds(portrait,px);
    assert.ok(x+w<=px-16||x>=px+16);
  }
});

async function land(){
  let save;
  const e=createPrologueSession({onAutosave:value=>{save=value;}}),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  e.state.turns=211;
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  for(const cmd of ['enter door','wait','wait','wait','wait','wait','w','d'])await act(cmd);
  assert.equal(e.state.room,'tower_landing');assert.equal(e.state.turns,219);
  assert.equal(e.state.cnt('tower_exposure'),2);
  return {e,act,save:()=>save};
}

test('塔梯绳缆隔着梯台，可见不可取，听声或伸手都过一拍；离开后不泄漏到棚屋',async()=>{
  const {e,act,save}=await land(),first=save();
  for(const [cmd,line] of [['examine ropes',/sway back and forth/],['查看缆绳',/来回摇晃/],
    ['pull cable',/out of your reach/],['拿绳子',/够不到/],['listen to cable',/silent/],
    ['look ne',/mountains/],['向南看',/desert that way/],['look southwest',/searchlight/],
    ['examine searchlight',/bathes the tower/],['look down',/fifty feet/]]){
    await e.deserialize(first);
    const carried=e.state.inventoryList().map(item=>item.id);
    assert.match(await act(cmd),line);
    assert.equal(e.state.turns,220);
    assert.deepEqual(e.state.inventoryList().map(item=>item.id),carried);
    assert.equal(e.state.cnt('tower_exposure'),3);
    await e.deserialize(save());await act('d');
    assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
  }
  assert.equal(parseTowerView({room:'shack'},'pull cable'),null);
});

test('观察不到的钢梁与平台不消耗时间；第二次观察会被发现',async()=>{
  const {e,act,save}=await land();
  await act('look down');
  for(const cmd of ['查看钢梁','examine platform','examine sky']){
    assert.match(await act(cmd),/can't see/);
    assert.equal(e.state.cnt('tower_exposure'),3);assert.equal(e.state.turns,220);
  }
  const checkpoint=save();
  assert.match(await act('listen to cable'),/Headlights/);
  assert.ok(e.state.hasFlag(TOWER_ENDING));assert.equal(e.state.turns,220);
  assert.deepEqual(save(),checkpoint);
  assert.deepEqual(landingChoices(e.state,'examine ropes'),[]);
  await e.deserialize(checkpoint);await act('d');
  assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
});

test('梯台上缆绳、栏边和远光可分别走近，两侧梯子仍可用',async()=>{
  const {e}=await land(),s=e.state,objects=getHotspots(s);
  for(const [x,y,face,command] of [[97,93,'left','examine ropes'],[263,123,'up','look down'],
    [173,85,'up','examine searchlight'],[150,225,'down','d'],[412,105,'up','u']]){
    const obj=pointerTarget(objects,{x,y},10);
    assert.ok(obj,command);
    const near=nearbyTarget(objects,{x:obj.x,y:obj.y,face});
    assert.equal(keyboardInteraction(s,near)?.command,command);
    for(const from of [[355,182],[198,200]]){
      assert.deepEqual(findPath(SCENES.tower_landing,from,[obj.x,obj.y]).at(-1),[obj.x,obj.y]);
    }
  }
  const run={x:101,lean:-14,phase:.72};
  for(let t=0;t<12;t+=.1){
    assert.equal(cableAt(run,0,t),101);
    for(const y of [30,93,160,216])assert.equal(pointerTarget(objects,{x:cableAt(run,y,t),y}).id,'landing:cables');
  }
});
