import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {towerGroundView} from '../tower-frame-art.js';
import {pointerTarget} from '../interaction-targets.js';
import {companionHotspots} from '../roadrunner-layout.js';
import {sandApproach,sandForecast,isRanchTrail,needsSprint} from '../ranch-exploration.js';

test('低头时箱子、鸟和远处散落物都能落在对白以外，同一坐标可以反投回原物件',()=>{
  const bird={kind:'companion_bird',x:182,y:177,drawAt:[166,180]};
  const props=[bird,{itemId:'bandage',x:273,y:262},{itemId:'ruby',x:65,y:55}];
  for(const range of [[0,288],[0,148],[122,288]]){
    const v=towerGroundView([...props,{kind:'ladder'}],range);
    assert.deepEqual(v.props,props);
    for(const obj of [...props,{x:205,y:172}]){
      const [px,py]=obj.drawAt||[obj.x,obj.y];
      const x=v.x+v.zoom*px,y=v.y+v.zoom*py;
      assert.ok(x>0&&x<480);
      assert.ok(y-(obj===bird?23:18)*v.zoom>=range[0] && y+3*v.zoom<=range[1]);
      assert.ok(Math.abs((y-v.y)/v.zoom-py)<1e-8);
    }
  }
  assert.deepEqual(towerGroundView([bird]),towerGroundView([bird],[0,212]));
});

test('鸟身仍有触屏余量，脚下可走的路不触发观察',async()=>{
  const {state:s}=await atTower();
  s.chapter='ranch';
  s.setFlag('roadrunner_entered_white_door');
  s.setFlag('roadrunner_at_your_side');
  for(const [room,index,x,y] of [['nw_ranch',3,107,87],['back_yard',15,83,108]]){
    s.room=room;s.setCnt('roadrunner_room',index);
    s.setCnt('runner_foot_x_'+room,x);s.setCnt('runner_foot_y_'+room,y);
    const bird=companionHotspots(s,SCENES[room]).find(o=>o.kind==='companion_bird');
    assert.deepEqual(bird.drawAt,[x,y]);
    const pick=(dx,dy)=>pointerTarget([bird],{x:x+dx,y:y+dy},{padding:10});
    assert.equal(pick(0,-9),bird);
    assert.equal(pick(15,-9),bird);
    assert.equal(pick(0,2),bird);
    assert.ok(!pick(0,3));
  }
});

test('浅坑和牧场西北之间两端先靠近再确认，腕表估算区分单程和往返',async()=>{
  const {state:s}=await atTower();
  s.wear('watch');
  for(const [room,dir,target,start,stop] of [
    ['shallow_crater','se','nw_ranch',[42,140],[388,252]],
    ['nw_ranch','nw','shallow_crater',[255,208],[50,50]],
  ]){
    s.room=room;
    const e=sceneExits(room,s).find(o=>o.dir===dir);
    assert.equal(e.target,target);
    assert.ok(isRanchTrail(room,e));
    const approach=sandApproach(room,e,{x:start[0],y:start[1]});
    assert.deepEqual(approach,{x:stop[0],y:stop[1]});
    assert.equal(sandApproach(room,e,approach,approach,dir),null);
    assert.equal(isRanchTrail(room,{...e,locked:true}),false);
    assert.equal(isRanchTrail(room,{...e,possibleTargets:[target]}),false);
    for(const [remaining,description] of [[40,/步行 5分/],[30,/至少跑一程/],[24,/来回都得赶路/],[19,/来不及折返/],[9,/赶路也来不及/]]){
      s.turns=s.counters.desert_clock_arrival_turn+124-remaining;
      assert.match(sandForecast(s,e,false,false),description);
      assert.equal(needsSprint(s,e),remaining>=10&&remaining<30);
    }
  }
});
