import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {shackDoorOpen,parseShackDoor} from '../shack-door.js';
import {doorPoint,doorDetail,doorHit,slamAt,slamFrame} from '../shack-door-art.js';
import {towerWatch} from '../tower-watch.js';
import {getHotspots} from '../interaction-catalog.js';
import {resolveInteraction} from '../interaction-intent.js';
import {cycleGardenTarget} from '../garden-interaction.js';

async function play(save){
  const lines=[];
  const g=createPrologueSession();
  if(!save){
    await g.transitionChapter({to:'islet',roomCandidates:['islet']});
    g.state.setFlag('river_ferry_crossed');setShadowSymbol(g.state,7);
    await g.processInput('enter door');
  }else await g.deserialize(structuredClone(save));
  const s=g.state;
  g.ui.text=g.ui.system=t=>lines.push(t);
  const act=async(cmd,ticks,reply)=>{
    const start=s.turns,points=s.score;
    lines.length=0;
    await g.processInput(cmd);
    assert.equal(s.turns-start,ticks,cmd);
    assert.equal(s.score,points);
    if(reply)assert.match(lines.join(''),reply,cmd);
  };
  return {g,s,act};
}

test('走近白门免费截断原动作。走动和有意推门在闭门后各有原来的时间',async()=>{
  const {g}=await play(),start=g.serialize();
  for(const first of ['e','in','enter door','open door','close door','push door','pull door','approach door','touch door','靠近白门','推门']){
    const {g,s,act}=await play(start);
    await act(first,0,/slams shut/);
    assert.equal(shackDoorOpen(s),false);
    const loaded=await play(g.serialize());
    await loaded.act('e',0,/door is closed/);
    await loaded.act('in',0,/door is closed/);
    await loaded.act('enter door',1,/door is closed/);
    await loaded.act('open door',1,/budge/);
    await loaded.act('close door',1,/already closed/);
    await loaded.act('touch door',1,/Fiddling/);
    assert.equal(shackDoorOpen(loaded.s),false);
  }
});

test('门扇与球面各自只触发一次，查看不关门，扫光后重试不会跳过塔边对话',async()=>{
  for(const late of [false,true]){
    const {s,act}=await play();
    await act('examine door',1,/open white door/);
    await act('look through door',1,/Little can be seen/);
    assert.equal(shackDoorOpen(s),true);
    if(late){
      await act('examine device',0,/Melville/);
      await act('listen to door',1,/white door is silent/);
      await act('wait',1,/filled with light/);
    }
    await act('e',0,/slams shut/);
    if(!late)await act('examine sphere',0,/Melville/);
    await act('look through door',1,/white door is closed/);
    if(!late){
      await act('查看门下',1,/under the white door/);
      await act('听白门',1,/white door is silent/);
    }
    assert.equal(towerWatch(s).beat,5);
    await act('out',1);
    assert.equal(s.room,'tower_platform');
    assert.equal(parseShackDoor(s,'look through door'),null);
    await act('d',1);await act('d',1);
    assert.equal(s.room,'base_of_tower');
    assert.ok(!s.dead);
  }
});

test('门轴固定，门先转后落灰，读档、收声和二次推门都不能回放合门',async()=>{
  const {s,act}=await play();
  const open=s.serialize();
  const targets=getHotspots(s),entry=targets.find(o=>o.id==='shack:white-door');
  assert.equal(resolveInteraction(s,entry),'e');
  const alt=cycleGardenTarget(targets,entry,entry.id);
  assert.equal(resolveInteraction(s,alt),'examine door');
  await act('e',0);
  const motion=slamAt(open,s,12);
  assert.equal(slamAt(s,s,22),undefined);
  assert.equal(slamFrame(null,12),null);
  const parts=[.01,.22,.4,.48,.6,.9].map(t=>slamFrame(motion,12+t));
  for(const frame of parts)assert.deepEqual(doorPoint(frame.closed,0,1),[456,190]);
  assert.equal(parts[0].closed,0);
  assert.ok(parts[1].closed>0&&parts[2].closed>parts[1].closed);
  assert.equal(parts[2].hit,0);
  assert.ok(parts[4].hit>0&&parts[4].pose.offsetX<0);
  assert.equal(parts[5].closed,1);
  assert.equal(slamFrame(motion,13.2),null);
  for(const open of [true,false]){
    const view=doorDetail('examine door',[0,124],open);
    const area=(x,y)=>doorHit(view,{x:view.x+(x-view.cx)*view.scale,y:view.y+(y-view.cy)*view.scale});
    assert.equal(area(449,136),'listen');
    assert.equal(area(424,open?135:158),'sill');
    assert.equal(area(410,128),undefined);
  }
});
