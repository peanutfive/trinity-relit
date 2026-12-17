import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,restore,retrieveGlasses} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {desertClockView} from '../desert-clock.js';
import {millFootChoices,parseMillFoot,drawMillFoot} from '../windmill-foot.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
const room='under_windmill';

async function arrive(){
  const g=await atTower();
  g.state.take('splinter');
  for(const c of ['take ruby','run se','run se','run e','run e','run se'])await g.processInput(c);
  assert.equal(g.state.room,room);
  return g;
}
async function check(g,cmd,pattern,cost=1,to=room){
  const s=g.state,t=s.turns,stamp=desertClockView(s).seconds,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(cmd);
  assert.equal(s.room,to,cmd);assert.equal(s.turns,t+cost,cmd);
  assert.equal(desertClockView(s).seconds,stamp+cost*15);
  assert.match(lines.join(' '),pattern,cmd);
}
test('风车下看西侧水库与七面荒漠不移动，查看地面跟随走鹃与发光木片的真实位置',async()=>{
  const g=await arrive(),s=g.state;
  const objects=getHotspots(s),sand=pointerTarget(objects,{x:287,y:186});
  assert.equal(sand.id,'under_windmill:sand');
  assert.equal(nearbyTarget(objects,{x:287,y:185,face:'down'}),sand);
  for(const source of ['north_reservoir','south_reservoir']){
    const scene=SCENES[room];
    assert.ok(!isBlocked(scene,sand.x,sand.y)&&findPath(scene,scene.sourceArrivals[source],sand).length);
  }
  await check(g,keyboardInteraction(s,sand).command,/roadrunner on the ground/);
  await check(g,'examine blades',/vocabulary/,0);
  await check(g,'look under timbers',/vocabulary/,0);
  await check(g,'look in',/What do you want/,0);
  await check(g,'take spade',/already holding the spade/);
  await check(g,'drop splinter',/木片/);
  const saved=await restore(g.serialize());
  await check(saved,'低头看',/splinter \(providing light\) and a roadrunner/);
  await check(saved,'look west',/reservoir that way/);
  for(const cmd of ['look n','look south','look ne','look northwest','向东南看','look east','往西南看'])
    await check(saved,cmd,/desert that way/);
  await check(saved,'look behind reservoir',/tiptoe/);
  await check(saved,'look in reservoir',/filled to the brim/);
  await check(saved,'examine floor',/any floor/,0);
  assert.equal(saved.state.cnt('windmill_strain'),0);
});
test('梁架近看与攀梯分开，梯脚、梯后、触摸、听声均只推进一次，读档不抹去观察',async()=>{
  const g=await arrive(),s=g.state;
  const commands=input=>millFootChoices(s,input).map(c=>c.command);
  assert.ok(commands('examine windmill').includes('examine ladder'));
  assert.equal(commands('examine ladder').length,4);
  assert.deepEqual(millFootChoices({room:'windmill'},'examine ladder'),[]);
  assert.equal(parseMillFoot({room:'north_reservoir'},'touch ladder'),null);
  await check(g,'look under windmill',/unusual under the windmill/);
  const saved=await restore(g.serialize());
  await check(saved,'look under ladder',/interesting under the ladder/);
  for(const [input,expected] of [['look behind ladder',/nothing behind/],['look up',/leads up/],
      ['摸梯子',/Fiddling/],['listen to ladder',/ladder is silent/],['pull ladder',/Pulling/],
      ['push ladder',/Pushing/],['climb down ladder',/already at the bottom/],['listen to windmill',/windmill is silent/]]){
    await check(saved,input,expected);
  }
  assert.equal(saved.state.cnt('windmill_strain'),0);
  await check(saved,'use ladder',/ascend/,1,'windmill');
  assert.equal(saved.state.cnt('windmill_strain'),1);
  await check(saved,'d',/groans/);
});
test('梯下视角选择避开玩家与鸟；翻折后观察梯级不能恢复木台或移动望远镜',async()=>{
  const g=await retrieveGlasses();
  await g.processInput('run ne');
  await check(g,'look behind windmill',/nothing behind/);
  await check(g,'听木梯',/silent/);
  await check(g,'u',/broken/,0);
  await check(g,'climb ladder',/broken/);
  assert.ok(g.state.has('binoculars'));
  const calls=[];
  const ctx=new Proxy({drawImage:(...args)=>calls.push(args)},{get:(o,k)=>o[k]??(()=>{})});
  const image={naturalWidth:1440,naturalHeight:864};
  drawMillFoot(ctx,image,'touch ladder',[{kind:'companion_bird',x:404,y:98}],{x:275,y:177});
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],image);
  assert.ok(calls[0][5]<100);
});
