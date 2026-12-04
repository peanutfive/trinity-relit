import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {isBlocked,isSegmentWalkable} from '../world.js';
import {beginGardenLemmingFlight,gardenLemmingPose} from '../garden-lemming-flight.js';

const start=6;
function encounter(room,{player,x,y,open=false}={}){
  const side=room==='cottage'?'front':'back';
  const object={id:'cottage:cage',x,y,visualOptions:{art:{x,y:y-11}}};
  const before={room,turns:90,itemLoc:{lemming:'cage',cage:x?room:'inventory'},
    visual:{player:player??{x:342,y:202,face:'left'},hotspots:x?[object]:[]},
    flags:open?['cottage_'+side+'_open']:[]};
  const after={...before,itemLoc:{...before.itemLoc,lemming:'destroyed'},turns:91};
  const flight=beginGardenLemmingFlight(before,after,SCENES[room],start);
  return {before,after,flight,pose:t=>gardenLemmingPose(flight,room,start+t)};
}

test('旅鼠从返园玩家手边落地，走到关闭的后门前，顶开门后越门消失',()=>{
  const {flight,pose}=encounter('herb_garden');
  assert.equal(flight.side,'back');
  assert.equal(pose(0).phase,'release');
  assert.deepEqual([pose(0).x,pose(0).y],[330,189]);
  assert.equal(pose(.25).phase,'run');
  assert.equal(pose(.25).doorHeldClosed,true);
  const contact=pose(flight.runEnd+.04),pressed=pose(flight.runEnd+.23);
  assert.equal(contact.phase,'nudge');
  assert.ok(pressed.x<contact.x && pressed.x>46);
  assert.equal(pressed.y,169);
  assert.equal(pressed.doorHeldClosed,true);
  const past=pose(flight.passStart+.15);
  assert.equal(past.phase,'pass');
  assert.equal(past.doorHeldClosed,false);
  assert.ok(past.x<47 && past.y<169);
  assert.equal(pose(flight.duration+.001),null);
});

test('畦间落地鸟笼从笼口出发，沿真实泥土绕过多块药畦；敞开的门不按暂停',()=>{
  const {flight,pose}=encounter('herb_garden',{x:345,y:110,open:true});
  assert.deepEqual([pose(0).x,pose(0).y],[349,103]);
  assert.ok(flight.route.length>2);
  const ground={...SCENES.herb_garden,footprint:{rx:2.3,ry:1.1}};
  for(let i=1;i<flight.route.length;i++)
    assert.ok(isSegmentWalkable(ground,flight.route[i-1],flight.route[i]));
  for(let t=.24;t<flight.runEnd;t+=.013){
    const p=pose(t);
    assert.ok(!isBlocked(ground,p.x,p.y));
    assert.equal(p.doorHeldClosed,false);
  }
  assert.equal(flight.runEnd,flight.passStart);
  assert.equal(pose(flight.passStart+.01).phase,'pass');
});

test('小屋后门附近的鸟笼走铁锅朝向玩家的一面，再穿过左侧前门',()=>{
  for(const options of [{player:{x:422,y:150,face:'left'}},{x:402,y:162,open:true}]){
    const {flight,pose}=encounter('cottage',options);
    assert.equal(flight.side,'front');
    let passesPot=false;
    const ground={...SCENES.cottage,footprint:{rx:2.3,ry:1.1}};
    for(let t=.24;t<flight.runEnd;t+=.012){
      const p=pose(t);
      assert.ok(!isBlocked(ground,p.x,p.y));
      if(p.x>204 && p.x<275){
        passesPot=true;
        assert.ok(p.y>175,'旅鼠跑在锅足前方');
      }
    }
    assert.ok(passesPot);
    assert.ok(pose(flight.passStart+.18).x<16);
  }
});

test('减少动态时留下门槛静帧；读档、跨房、未逃、无笼或重复动作均不会重演',()=>{
  const {before,after,flight}=encounter('cottage',{x:402,y:162});
  const still=t=>gardenLemmingPose(flight,'cottage',start+t,true);
  assert.deepEqual(still(.02),still(.4));
  assert.equal(still(.56),null);
  assert.equal(gardenLemmingPose(flight,'herb_garden',start),null);
  for(const [a,b] of [[before,before],[after,{...after,turns:92}],[before,{...after,room:'bluff'}],
    [{...before,itemLoc:{lemming:'cage',cage:'bluff'}},after]])
    assert.equal(beginGardenLemmingFlight(a,b,SCENES.cottage,start),null);
});

test('前后门都只在鼻尖顶门的最后 0.18 秒平滑打开，已开的门全程保持敞开',()=>{
  for(const room of ['herb_garden','cottage']){
    const {flight,pose}=encounter(room);
    const {passStart}=flight;
    const before=pose(passStart-.19),early=pose(passStart-.14),late=pose(passStart-.04);
    assert.equal(before.doorOpenness,0);
    assert.equal(late.phase,'nudge');
    assert.ok(0<early.doorOpenness && early.doorOpenness<late.doorOpenness && late.doorOpenness<1);
    assert.equal(pose(passStart+.001).doorOpenness,1);
    const open=encounter(room,{open:true});
    for(let t=0;t<open.flight.duration;t+=.05)assert.equal(open.pose(t).doorOpenness,1);
  }
});
