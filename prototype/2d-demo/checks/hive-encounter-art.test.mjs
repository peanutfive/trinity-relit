import test from 'node:test';
import assert from 'node:assert/strict';
import {beePoint,beeTarget,hiveSwarmPoint,drawHiveReach,HIVE_REACH_SECONDS} from '../hive-encounter-art.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';

const player={x:329,y:166,face:'up'};
test('巨蜂从真实巢口飞向角色；画面、点击轮廓和实际观察动作相符，靠近不会抢F',()=>{
  const start=beePoint(player,0,0),near=beePoint(player,2,Infinity);
  assert.ok(Math.hypot(start.x-341.8,start.y-87.9)<.01);
  assert.ok(Math.hypot(near.x-player.x,near.y-(player.y-23))<21);
  const object=beeTarget('under_cliff',player,near);
  assert.equal(object.actions[0].command,'examine bee');
  assert.equal(pointerTarget([object],near),object);
  assert.equal(nearbyTarget([object],player),undefined);
  for(let i=0;i<16;i++){
    assert.deepEqual(hiveSwarmPoint(player,i,2,0),start);
    assert.ok(hiveSwarmPoint(player,i,2,Infinity).x>player.x-28);
  }
});
test('伸手特写按首次被蜇或实际取得蜂蜜显示；读档后不重演，低动态时手势固定',()=>{
  const plate={},hive={};
  const art=id=>id.includes('cliff-hive')?hive:plate;
  const draw=(kind,age,still)=>{
    const ops=[],styles=[];
    const c=new Proxy({createLinearGradient(){return {addColorStop(){}};}},
      {get:(o,k)=>k in o?o[k]:(...args)=>ops.push([k,...args]),set(o,k,v){styles.push([k,v]);o[k]=v;return true;}});
    return {visible:drawHiveReach(c,kind,age,art,still),ops,styles};
  };
  assert.deepEqual(draw('honey',.02,true).ops,draw('honey',1,true).ops);
  assert.equal(draw('sting',.8,false).visible,true);
  assert.deepEqual(draw('honey',.8,false).ops.filter(([op])=>op==='drawImage').map(([,img])=>img),[plate,hive]);
  assert.ok(draw('honey',.8,false).styles.some(([,v])=>v==='#e5b44e'));
  for(const kind of ['sting','honey'])for(const age of [-1,HIVE_REACH_SECONDS,Infinity])
    assert.equal(draw(kind,age).visible,false);
  assert.equal(draw('swarm',.2).visible,false);
});
