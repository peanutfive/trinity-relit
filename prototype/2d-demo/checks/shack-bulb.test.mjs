import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {bulbOn,bulbHotspots,bulbChoices,parseBulb} from '../shack-bulb.js';
import {bulbMotion,bulbFrame} from '../shack-bulb-art.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {towerWatch} from '../tower-watch.js';

async function enter(){
  const e=createPrologueSession(),lines=[];
  e.ui.text=e.ui.system=t=>lines.push(t);
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  const act=async command=>{lines.length=0;await e.processInput(command);return lines.join('\n');};
  await act('enter door');
  return {e,act};
}

test('棚屋的开关和远方探照灯相互独立。亮灯、重复开关、触碰和存档不丢回合',async()=>{
  const {e,act}=await enter();
  const entry=e.state.turns;
  assert.equal(bulbOn(e.state),false);
  assert.match(await act('拉动灯链'),/begins to glow/);
  assert.match(await act('look'),/sullen glow\. You can see an exit/);
  assert.match(await act('turn on light'),/already on/);
  const fourth=await act('look');
  assert.match(fourth,/shack is filled with light/);assert.doesNotMatch(fourth,/harsh light/);
  assert.equal(towerWatch(e.state).lit,true);
  assert.match(await act('look'),/sullen glow; harsh light/);
  assert.match(await act('touch bulb'),/swings back and forth/);
  const save=e.serialize();
  await act('w');assert.equal(parseBulb(e.state,'touch bulb'),null);
  await act('e');assert.ok(bulbOn(e.state));
  assert.match(await act('关灯'),/bulb goes out/);
  assert.match(await act('turn off bulb'),/already off/);
  assert.match(await act('look'),/dark light bulb hangs from the ceiling; harsh light/);
  assert.equal(e.state.turns,entry+11);
  await e.deserialize(save);
  assert.equal(e.state.turns,entry+6);assert.ok(bulbOn(e.state));
  assert.match(await act('examine the chain'),/60-watt/);
  assert.match(await act('take bulb'),/leave it alone/);
  assert.match(await act('pull chain'),/goes out/);assert.ok(!bulbOn(e.state));
});

test('灯泡与灯链分开命中，键盘和触屏都可重复观察或操作',()=>{
  const s={room:'shack'},targets=bulbHotspots();
  for(const [x,y,stand,face,command] of [[240,62,217,'right','examine bulb'],[251,87,273,'left','pull chain']]){
    const target=pointerTarget(targets,{x,y},10);
    assert.ok(Math.abs(target.x-251)-target.radius>=14,'从任一侧接近，帽檐应当避开垂下的灯链');
    assert.equal(nearbyTarget(targets,{x:stand,y:156,face}),target);
    assert.equal(resolveInteraction(s,target,{observed:new Set([target.id])}),command);
  }
  assert.deepEqual(bulbChoices(s,'examine bulb').map(a=>a.command),['pull chain','touch bulb']);
  assert.deepEqual(bulbChoices(s,'pull chain'),[]);
});

test('摆动改变方向再衰减停止，静态模式与恢复时不重演拉灯动作',()=>{
  const before={room:'shack',turns:8,flags:[]},after={...before,turns:9,flags:['shack_bulb_lit']};
  const switchOn=bulbMotion(before,after,'pull chain',2);
  assert.equal(bulbFrame(after,switchOn,2.2).pulling,true);
  assert.equal(bulbFrame(after,switchOn,3).pulling,false);
  const touch=bulbMotion(after,{...after,turns:10},'touch bulb',4);
  const angle=t=>bulbFrame(after,touch,4+t).angle;
  assert.ok(angle(.18)>0&&angle(.54)<0&&angle(.95)<angle(.18));
  assert.equal(angle(3),0);
  assert.equal(bulbFrame(after,null,5).angle,0);
  assert.equal(bulbFrame({room:'tower_platform'},touch,5),null);
});
