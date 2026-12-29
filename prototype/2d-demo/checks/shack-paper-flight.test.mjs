import {test} from 'node:test';
import assert from 'node:assert/strict';
import {doorOffer,sillDrop,castPaper,paperFrame} from '../shack-paper-flight.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';

test('投出后只有闭门留下可拾取物件，纸片在飞行中更晚落地',()=>{
  for(const id of ['paperback','slip'])for(const shut of [true,false]){
    const map={};
    const player={x:388,y:169};
    const before={room:'shack',itemLoc:{[id]:'inventory'},carrying:k=>k===id,
      visual:{player,hotspots:[]},flags:shut?['shack_door_shut']:[]};
    const aim=doorOffer(before,id);
    assert.ok(aim);
    assert.ok(!doorOffer(before,'spade'));
    assert.ok(!doorOffer({...before,carrying:()=>false},id));
    assert.ok(!castPaper(before,before,aim.command,null,12));
    const after={...before,itemLoc:{[id]:shut?'shack':'beyond_shack_door'},
      inRoom:k=>k===id&&shut,setCnt:(k,v)=>map[k]=v};
    const sill=sillDrop(before,after,aim.command);
    const cast=castPaper(before,after,aim.command,sill,12);
    const frame=t=>paperFrame(null,cast,player,12+t);
    const hand=paperFrame(aim,null,player,12);
    assert.equal(hand.x,frame(0).x);
    assert.ok(frame(.35).x>frame(0).x);
    assert.ok(frame(.35).y<hand.y);
    assert.ok(frame(.52).x>416);
    if(shut){
      assert.deepEqual(Object.values(map),[sill.x,sill.y]);
      assert.ok(!isBlocked(SCENES.shack,sill.x,sill.y));
      assert.ok(Math.hypot(sill.x-player.x,sill.y-player.y)<17);
      assert.ok(frame(.68).y>frame(.52).y);
      assert.ok(frame(.68).x<frame(.52).x);
      assert.equal(!!frame(1),id==='slip');
      const final=frame(id==='slip'?1.229:.969);
      assert.ok(Math.abs(final.y-sill.y+(id==='slip'?2.5:4.5))<.25);
    }else{
      assert.deepEqual(map,{});
      assert.equal(frame(.6).through,true);
      assert.ok(!frame(.75));
    }
    assert.ok(!frame(1.24));
  }
});

test('门边已有纸物时，另一本书退到另一侧，仍在门框外且脚边可达',()=>{
  const player={x:379,y:185};
  const before={room:'shack',itemLoc:{paperback:'inventory',slip:'shack'},
    visual:{player,hotspots:[{itemId:'slip',drawAt:[391,196]}]}};
  const after={room:'shack',flags:['shack_door_shut'],inRoom:()=>true,setCnt(){}};
  const dropped=sillDrop(before,after,'throw book through door');
  assert.ok(Math.hypot(dropped.x-391,dropped.y-196)>19);
  assert.ok(Math.hypot(dropped.x-player.x,dropped.y-player.y)<17);
  assert.ok(!isBlocked(SCENES.shack,dropped.x,dropped.y));
  assert.ok(!sillDrop(before,after,'open book'));
});
