import assert from 'node:assert/strict';
import test from 'node:test';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {millDeckChoices,landingPoint,landingDetail} from '../landing-glass.js';
import {desertClockView} from '../desert-clock.js';

async function arrive(){
  const g=await atTower();
  g.state.take('splinter');
  for(const c of ['take ruby','run se','run se','run e','run e','run se','u'])await g.processInput(c);
  assert.equal(g.state.room,'windmill');
  assert.equal(g.state.cnt('windmill_strain'),1);
  return g;
}
async function check(g,command,pressure,cost=1,room='windmill'){
  const s=g.state,t=s.turns,start=desertClockView(s).seconds,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(command);
  assert.equal(s.turns,t+cost,command);
  assert.equal(desertClockView(s).seconds,start+15*cost,command);
  assert.equal(s.cnt('windmill_strain'),pressure,command);
  assert.equal(s.room,room,command);
  return lines.join(' ');
}
test('目镜到镜筒均能直接触及，放大观察时挂带与镜片共用相同边界',async()=>{
  const g=await arrive(),targets=getHotspots(g.state);
  for(const [x,y,id] of [[176,101,'ranch:item:binoculars'],[169,107,'ranch:item:binoculars'],
    [177,110,'ranch:item:binoculars'],[179,123,'windmill:strap'],[186,127,'windmill:strap']]){
    assert.equal(pointerTarget(targets,{x,y},{padding:10}).id,id);
    for(const [top,bottom] of [[0,288],[0,101],[155,288]]){
      const view=landingDetail('examine binoculars',{x:201},[top,bottom]);
      assert.ok(view.y>top && view.y+view.h<bottom);
      const mapped=landingPoint(view,{x:view.x+(x-view.sx)*view.scale,y:view.y+(y-view.sy)*view.scale});
      assert.equal(pointerTarget(targets,mapped).id,id);
      assert.equal(landingPoint(view,{x:view.x-2,y:view.y+1}),null);
    }
  }
  assert.equal(landingPoint(landingDetail('examine planks',{x:210}),{x:371,y:76}),null);
});

test('木台的挂带和镜筒可分别靠近和点选，伸手只触发一次翻折',async()=>{
  const g=await arrive(),s=g.state,objects=getHotspots(s);
  const loop=pointerTarget(objects,{x:185,y:125}),body=pointerTarget(objects,{x:174,y:110});
  assert.equal(loop.id,'windmill:strap');assert.equal(body.itemId,'binoculars');
  assert.equal(nearbyTarget(objects,{x:201,y:126,face:'left'}),loop);
  assert.equal(nearbyTarget(objects,{x:189,y:112,face:'left'}),body);
  const cmd=keyboardInteraction(s,loop).command;
  assert.equal(cmd,'examine binoculars');
  assert.match(await check(g,cmd,2),/strap/);
  const [strap,take]=millDeckChoices(s,cmd);
  assert.equal(take.command,keyboardInteraction(s,body).command);
  assert.match(await check(g,strap.command,3),/firmly attached/);
  assert.equal(s.itemAt('binoculars'),'windmill');
  assert.deepEqual(millDeckChoices(s,strap.command),[take]);
  assert.match(await check(g,take.command,4,0,'reservoir'),/CRACK/);
  assert.equal(s.itemAt('binoculars'),'underwater');assert.ok(!s.has('strap'));
  assert.deepEqual(millDeckChoices(s,cmd),[]);
  await check(g,'d',4,1,'underwater');
  assert.ok(!getHotspots(s).some(o=>o.id===loop.id));
  const score=s.score;
  await check(g,take.command,4,1,'underwater');
  assert.equal(s.score,score+1);
});
test('倾听一次经历两道警告，撤回梯下存读后再登依然会落水',async()=>{
  const g=await arrive();
  assert.match(await check(g,'倾听木板',3),/moan.*sagging/s);
  await check(g,'d',3,1,'under_windmill');
  const saved=await restore(g.serialize());
  assert.match(await check(saved,'u',4,1,'reservoir'),/CRACK/);
  assert.equal(saved.state.itemAt('binoculars'),'underwater');
  assert.equal(saved.state.itemAt('ruby'),'underwater');
});
test('找不到的镜片与边缘不计时，先看木板再听会在同回合坠落',async()=>{
  const g=await arrive();
  for(const c of ['examine lens','examine edge','drop binoculars'])await check(g,c,1,0);
  await check(g,'examine platform',2);
  const listen=millDeckChoices(g.state,'examine planks')[0];
  assert.match(await check(g,listen.command,4,1,'reservoir'),/sagging.*CRACK/s);
});
