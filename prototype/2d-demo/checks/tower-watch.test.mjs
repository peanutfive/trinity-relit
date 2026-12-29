import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {towerWatch,watchChoices} from '../tower-watch.js';
import {towerCue} from '../tower-watch-art.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {findPath,isBlocked} from '../world.js';
import {SCENES} from '../scene-manifest.js';
import {platformSlope} from '../shack-route-layout.js';

async function entry(){
  const e=createPrologueSession();
  const lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.wear('watch');e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  await act('enter door');
  assert.deepEqual(towerWatch(e.state),{beat:0,lit:false});
  return {e,act};
}

test('同一段对话在棚屋和平台之间接续，免费读表及恢复不抢下一拍',async()=>{
  for(const commands of [
    ['wait','listen to voices','听听四周','wait','look','wait'],
    ['w','listen','look down','look southwest','查看探照灯','wait'],
    ['w','e','w','e','w','e']
  ]){
    const {e,act}=await entry();
    const start=e.state.turns;
    for(const [index,cmd] of commands.entries()){
      const beat=index+1;
      const line=await act(cmd),inside=e.state.room==='shack';
      assert.match(line,[/sharp clatter/,/Pittsburg/,/surveillance/,/Lower!/,/wind rises again/,/motor revving/][index]);
      assert.equal(e.state.turns,start+beat);
      if(index===0)assert.match(line,inside?/somebody outside/:/somebody down below/);
      if(index===2)assert.match(line,inside?/conversation outside/:/conversation below/);
      if(index===3)assert.match(line,inside?/shack is filled/:/southwest horizon/);
      if(index===5)assert.match(line,inside?/Then all is still/:/jeep appears/);
      assert.equal(towerCue(line),index===3?'beam':!inside&&index===5?'jeep':null);
      await e.deserialize(structuredClone(e.serialize()));
      assert.deepEqual(towerWatch(e.state),{beat,lit:beat>=4});
      assert.doesNotMatch(await act('time'),/shouts|clatter|voices|Pittsburg|motor/);
      assert.equal(e.state.turns,start+beat);
      const actions=watchChoices(e.state,'look');
      assert.equal(actions.some(c=>c.command==='listen'),beat<6);
      assert.equal(actions.some(c=>c.command==='examine searchlight'),beat>=4);
    }
    if(e.state.room==='shack')await act('w');
    assert.match(await act('d'),/sweating palms/);
    assert.match(await act('d'),/inch yourself downward/);
    assert.equal(towerWatch(e.state),null);assert.ok(!e.state.dead);
    assert.equal(e.state.room,'base_of_tower');
    assert.doesNotMatch(await act('u'),/sweating palms/);
    assert.doesNotMatch(await act('d'),/inch yourself downward/);
  }
});

test('灯亮前找不到光源，灯亮后照入棚屋；汽车驶离后屋内可等满一分钟',async()=>{
  const {e,act}=await entry();
  const start=e.state.turns;
  assert.match(await act('examine searchlight'),/at the moment/);
  assert.equal(e.state.turns,start);
  for(let i=0;i<4;i++)await act('wait');
  assert.match(await act('examine searchlight'),/bathes the shack/);
  await act('wait');
  assert.match(await act('listen to voices'),/can't hear/);
  assert.equal(e.state.turns,start+6);
  await act('wait');assert.equal(e.state.turns,start+10);
  assert.match(await act('listen'),/anything unusual/);
  assert.match(await act('w'),/searchlight on the southwest horizon/);
});

test('车灯远去与车队逼近不会串场，双语切页都能认出场景',()=>{
  assert.equal(towerCue('一辆吉普车驶上南边的公路。'),'jeep');
  assert.equal(towerCue('棚屋里突然亮如白昼！'),'beam');
  assert.equal(towerCue('平台上突然亮如白昼！'),'beam');
  assert.equal(towerCue('Headlights. LOTS of them, converging on the tower'),null);
  assert.equal(towerWatch({room:'shack',turns:1000,counters:{}}),null);
});

test('塔顶护栏、远光独立命中，两侧入口都能走到跟前，不会抢梯子和棚屋出口',async()=>{
  const {e,act}=await entry(),scene=SCENES.tower_platform;
  await act('w');
  const dark=getHotspots(e.state);
  assert.ok(!pointerTarget(dark,{x:68,y:79}));
  assert.equal(pointerTarget(dark,{x:204,y:97}).id,'tower:rail');
  await act('wait');await act('wait');
  assert.match(await act('examine rail'),/unusual about the rail/);
  const objects=getHotspots(e.state);
  for(const padding of [0,10]){
    for(const [x,y,id] of [[204,97,'tower:rail'],[68,79,'tower:searchlight'],[166,170,'tower_platform:passage:d'],[390,89,'tower_platform:passage:e']]){
      assert.equal(pointerTarget(objects,{x,y},padding)?.id,id);
    }
  }
  assert.ok(!pointerTarget(objects,{x:204,y:109}));
  for(const [x,y,face,cmd] of [[219,155,'up','examine rail'],[290,142,'left','examine searchlight']]){
    assert.ok(!isBlocked(scene,x,y));
    const near=nearbyTarget(objects,{x,y,face});
    assert.equal(keyboardInteraction(e.state,near).command,cmd);
    for(const from of [[347,137],[203,159]])assert.deepEqual(findPath(scene,from,[x,y]).at(-1),[x,y]);
  }
  assert.equal(watchChoices(e.state,'examine rail').length,3);
  assert.equal(nearbyTarget(objects,{x:162,y:167,face:'left'})?.label,'下梯');
  assert.equal(nearbyTarget(objects,{x:183,y:162,face:'up'})?.label,'下梯');
  assert.notEqual(nearbyTarget(objects,{x:154,y:167,face:'left'})?.label,'下梯');
  await act('wait');await act('wait');await act('d');await act('d');
  assert.equal(e.state.room,'base_of_tower');
  assert.equal(nearbyTarget(getHotspots(e.state),{x:127,y:163,face:'up'})?.label,'上梯');
});

test('塔顶观察、回屋和再出门按原有时限，免费查错不计暴露',async()=>{
  for(const [cmd,text] of [['look south',/desert that way/],['examine horizon',/Little can be seen/],
    ['look down',/width of the platform/],['examine searchlight',/bathes the tower/]]){
    const {e,act}=await entry();
    await act('w');await act('wait');await act('wait');await act('examine rail');
    const prior=e.state.turns;
    assert.match(await act('examine sky'),/can't see/);assert.equal(e.state.turns,prior);
    assert.match(await act(cmd),text);assert.equal(e.state.cnt('tower_exposure'),1);
    await act('e');await e.deserialize(e.serialize());await act('w');await act('d');await act('d');
    assert.equal(e.state.room,'base_of_tower');assert.ok(!e.state.dead);
    assert.equal(e.state.cnt('tower_exposure'),3);
  }
});

test('沿倾斜的平台持续按 A 或 D 能从抵达点走到梯口或棚屋',()=>{
  for(const [start,height,end,dir] of [[347,137,170,-1],[203,159,389,1]]){
    let y=height;
    for(let x=start;x!==end;x+=dir){
      y+=platformSlope(x,dir);
      assert.equal(isBlocked(SCENES.tower_platform,x+dir,y),false,'x='+x);
    }
    assert.ok(Math.abs(y-(dir<0?164:135))<6);
  }
});
