import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {shoreChoices} from '../reservoir-observation.js';
import {getHotspots} from '../interaction-catalog.js';
import {desertClockView} from '../desert-clock.js';
import {skyFrame} from '../desert-flare-art.js';
import {drawShoreDetail} from '../north-bank-art.js';

async function play(g,input,room,pattern,cost=1){
  const s=g.state,t=s.turns,clock=desertClockView(s).seconds,score=s.score,lines=[];
  g.ui.text=g.ui.system=line=>lines.push(line);
  await g.processInput(input);
  assert.equal(s.room,room,input);
  assert.equal(s.turns,t+cost,input);
  assert.equal(desertClockView(s).seconds,clock+cost*15);
  assert.equal(s.score,score);
  if(pattern)assert.match(lines.join(' '),pattern);
}
for(const [room,out,back] of [['north_reservoir','ne','sw'],['south_reservoir','se','nw']]){
  test(room+' 从前院抵达，风车和远处的梯子都不能从岸边直接攀爬',async()=>{
    const g=await atTower();
    for(const input of ['take ruby','run se','run se','run e','s','se','nw','w','e'])await g.processInput(input);
    assert.equal(g.state.room,'front_yard');
    assert.deepEqual(shoreChoices(g.state,'examine windmill'),[]);
    await play(g,out,room);
    const h=await restore(g.serialize()),s=h.state;
    const spots=getHotspots(s);
    const mill=spots.find(o=>o.id===room+':view-windmill'),pool=spots.find(o=>o.id===room+':view-water');
    assert.ok(mill.faceAt[0]>mill.x);
    assert.equal(pool.faceAt[1]>pool.y,room==='north_reservoir');
    assert.equal(shoreChoices(s,'examine windmill').length,3);
    await play(h,'look behind windmill',room,/nothing behind/);
    await play(h,'look under windmill',room,/under the windmill/);
    await play(h,shoreChoices(s,'look under windmill')[0].command,room,/ladder leads up/);
    await play(h,shoreChoices(s,'examine ladder')[0].command,room,/couldn't do that/);
    await play(h,'listen to windmill',room,/windmill is silent/);
    await play(h,'看池壁后面',room,/tiptoe/);
    await play(h,'look under reservoir',room,/tiptoe/);
    await play(h,'闻池水',room,/smells just like/);
    await play(h,shoreChoices(s,'examine water')[0].command,room,/reservoir is silent/);
    if(out==='se')await play(h,'look under stairway',room,/bottom of the stairway/);
    await play(h,back,'front_yard');
  });
}

test('池水与第三道亮光的近景避开两岸的人物和随行鸟',()=>{
  for(const portrait of [true,false]){
    for(const [room,x,y,bx,by] of [['north_reservoir',215,106,68,184],['south_reservoir',181,159,64,99]]){
      const rects=[];
      const c=new Proxy({fillRect:(...rect)=>rects.push(rect)},{get:(o,k)=>o[k]??(()=>{})});
      drawShoreDetail(c,{room},{naturalWidth:480},'examine water',portrait,[{kind:'companion_bird',x:bx,y:by}],{x,y});
      const [left,top,w,h]=rects[0];
      assert.ok(left+w<480&&top+h<288);
      for(const [u,v] of [[x,y],[bx,by]])assert.ok(u<left-12||u>left+w+12||v>top+h+20);
      const sky=skyFrame(portrait,{x,y});
      assert.ok(sky.x>x+14||sky.x+sky.w<x-14||sky.y+sky.h<y-40);
    }
  }
});
