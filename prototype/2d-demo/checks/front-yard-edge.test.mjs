import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {desertClockView} from '../desert-clock.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {SCENES} from '../scene-manifest.js';
import {isBlocked} from '../world.js';
import {atYardPool,parseYardEdge,yardEdgeChoices,yardRampSlope,tiptoe,drawYardDetail} from '../front-yard-edge.js';

async function yard(){
  const g=await atTower();
  for(const c of ['take ruby','run se','run se','run e','s','se','nw','w','e'])await g.processInput(c);
  assert.equal(g.state.room,'front_yard');
  return g;
}
async function check(g,cmd,pattern,turns=1,room='front_yard'){
  const replies=[],s=g.state,t=s.turns,stamp=desertClockView(s).seconds;
  const items=s.inventoryList(),score=s.score;
  g.ui.text=g.ui.system=line=>replies.push(line);
  await g.processInput(cmd);
  assert.match(replies.join(' '),pattern,cmd);
  assert.equal(s.room,room);assert.equal(s.turns,t+turns);
  assert.equal(desertClockView(s).seconds,stamp+15*turns);
  assert.equal(s.score,score);assert.deepEqual(s.inventoryList(),items);
}

test('从前院看混凝土池壁，水面和池内各有近景，直接向东遇阻不扣时间',async()=>{
  const g=await yard(),s=g.state,spots=getHotspots(s);
  for(const [x,y,id] of [[336,145,'reservoir'],[403,125,'water']]){
    const hit=pointerTarget(spots,{x,y});
    assert.equal(hit.id,'front_yard:'+id);
    assert.ok(hit.faceAt[1]<hit.y-30);
    assert.equal(nearbyTarget(spots,{...hit,face:'up'}).id,hit.id);
  }
  await check(g,'e',/blocks your path/,0);
  await check(g,'examine reservoir',/concrete sides/);
  for(const [cmd,pattern] of [['examine reservoir',/filled to the brim/],['look in reservoir',/stand on tiptoe/],['examine water',/silent/]]){
    const [choice]=yardEdgeChoices(s,cmd);
    assert.ok(atYardPool(cmd));await check(g,choice.command,pattern);
  }
  const saved=await restore(g.serialize());
  for(const cmd of ['look under reservoir','look behind reservoir','往水里看'])await check(saved,cmd,/tiptoe/);
  await check(saved,'smell water',/smells just like/);
  await check(saved,'touch water',/couldn't do that/);
  await check(saved,'climb reservoir',/too high/);
  await check(saved,'jump in water',/too high/);
});

test('站在坡底往上望、俯看下沿和上坡回看，用同一段路，动作不串房',async()=>{
  const g=await yard();
  await check(g,'look up ramp',/Little can be seen/);
  await check(g,'看坡底',/already at the bottom/);
  await check(g,'look under deck',/under the deck/);
  await check(g,'touch ramp',/Fiddling/);
  await check(g,'look behind house',/behind the ranch house/);
  await check(g,'w',/ascend/ ,1,'front_deck');
  assert.equal(parseYardEdge(g.state,'look under ramp'),null);
  await check(g,'look under ramp',/Little can be seen/,1,'front_deck');
  await check(g,'e',/descend/);
  await check(g,'look under ramp',/bottom of the ramp/);
});

test('连续水平输入沿木坡升降，经过坡道口不穿墙，不改变主路上的方向',async()=>{
  const g=await yard(),spots=getHotspots(g.state),scene=SCENES.front_yard;
  for(const step of [.48,1.45,3.2]){
    let x=183,y=124;
    for(const dx of [-1,1]){
      const seen=new Set();
      while(dx<0?x>118:x<183){
        const dy=yardRampSlope(x,y,dx),scale=step/Math.hypot(dx,dy);
        x+=dx*scale;y+=dy*scale;
        assert.equal(isBlocked(scene,x,y),false,[x,y].join(','));
        seen.add(nearbyTarget(spots,{x,y,face:dx<0?'left':'right'})?.id);
      }
      assert.ok(seen.has('front_yard:passage:w'));
      if(dx<0)assert.ok(seen.has('front_yard:deck'));
    }
  }
  for(const [x,y] of [[224,120],[183,86],[156,153],[185,205]])assert.equal(yardRampSlope(x,y,-1),0);
});

test('水面近景和人物错开，关闭特效时取景固定',()=>{
  const clips=[],ctx=new Proxy({translate:(x,y)=>clips.push([x,y])},{get:(o,k)=>o[k]??(()=>{})});
  const plate={naturalWidth:960};
  drawYardDetail(ctx,plate,'examine water',.52,false);
  drawYardDetail(ctx,plate,'examine water',2,false);
  assert.deepEqual(clips[1],clips[3]);
  assert.ok(clips[0][0]+150<180);
  drawYardDetail(ctx,plate,'examine water',.52,true);
  assert.ok(clips[5][1]>clips[1][1]);
  assert.equal(tiptoe(0),0);assert.equal(tiptoe(.52),1);assert.equal(tiptoe(2),0);
});
