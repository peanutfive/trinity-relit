import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {setShadowSymbol} from '../islet-shadow.js';
import {parseShackFixture,fixtureChoices} from '../shack-fixture-story.js';
import {fixtureView,fixtureHit} from '../shack-fixture-art.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {towerWatch} from '../tower-watch.js';

async function arrive(){
  const e=createPrologueSession();
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  e.state.setFlag('river_ferry_crossed');setShadowSymbol(e.state,7);
  await e.processInput('enter door');
  assert.equal(e.state.room,'shack');
  return e;
}

test('棚屋内观察球体仅首次引文免费，照明和存读不改变观察结果',async()=>{
  for(const lamp of [false,true]){
    const e=await arrive();
    const turn=e.state.turns;
    const score=e.state.score;
    if(lamp)await e.processInput('pull chain');
    const lines=[];
    e.ui.text=e.ui.system=t=>lines.push(t);
    await e.processInput(lamp?'查看球面':'examine metal sphere');
    assert.match(lines.join(''),/Melville/);
    assert.equal(e.state.turns,turn+Number(lamp));
    const again=createPrologueSession();
    await again.deserialize(e.serialize());
    again.ui.text=again.ui.system=t=>lines.push(t);
    lines.length=0;
    for(const cmd of [lamp?'examine the shell of the sphere':'examine surface','examine box','examine panel','turn screws']){
      await again.processInput(cmd);
    }
    assert.doesNotMatch(lines.join(''),/Melville/);
    assert.match(lines.join(''),/four screws/);
    assert.match(lines.join(''),/your fingers/);
    assert.equal(again.state.score,score);
    assert.deepEqual(towerWatch(again.state),{beat:4+Number(lamp),lit:true});
  }
});

test('塔上的检修板和塔脚锁箱分别响应，观察不会承诺已经打开',async()=>{
  const e=await arrive();
  for(const [word,expected] of [['look at the enclosure',/central junction/],['查看检修板',/four screws/],['open box with hands',/your fingers/],['examine screw',/four screws/],['查看框架',/Little/]]){
    assert.match(parseShackFixture(e.state,word).reply,expected);
  }
  for(const cmd of ['w','d','d'])await e.processInput(cmd);
  assert.equal(e.state.room,'base_of_tower');
  assert.equal(parseShackFixture(e.state,'open box'),null);
  assert.deepEqual(fixtureChoices(e.state,'examine box'),[]);
});

test('物件近景跟随对话框避让，板沿、螺丝和箱壳在画面上可区分',()=>{
  for(const rows of [[0,288],[0,115],[145,288]]){
    for(const player of [177,335]){
      const hit=(cmd,x,y)=>{
        const v=fixtureView(cmd,rows,player);
        assert.ok(v.y-v.height/2>rows[0]&&v.y+v.height/2<rows[1]);
        assert.equal(fixtureHit(v,{x:player,y:240}),undefined);
        return fixtureHit(v,{x:v.x+(x-v.cx)*v.scale,y:v.y+(y-v.cy)*v.scale});
      };
      assert.equal(hit('examine sphere',216,174),'bolts');
      assert.equal(hit('examine sphere',243,185),'cables');
      assert.equal(hit('examine box',295,178),'panel');
      assert.equal(hit('examine box',279,173),'open');
      assert.equal(hit('examine panel',296,194),'pry');
      for(const x of [286,309])for(const y of [178,197])assert.equal(hit('examine panel',x,y),'screws');
    }
  }
});

test('旧进度的地上物不陷在新底座内，绘制与拾取同位，读取不改原存档坐标',async()=>{
  const e=await arrive();
  for(const cmd of ['take book','open book','take bookmark','drop book','drop bookmark'])await e.processInput(cmd);
  const s=e.state;
  for(const [x,y] of [[218,174],[300,204]]){
    for(const prefix of ['desert_book','bookmark']){
      const field=axis=>prefix+'_'+axis+(prefix==='bookmark'?'_shack':'');
      s.setCnt(field('x'),x);s.setCnt(field('y'),y);
    }
    const spots=getHotspots(s);
    const seen=new Set();
    for(const id of ['paperback','slip']){
      const item=spots.find(o=>o.itemId===id);
      assert.ok(item,id);
      assert.deepEqual(item.drawAt,[item.x,224]);
      assert.equal(item.depthY,224);
      assert.equal(item.pointerShape.x,item.x);
      assert.equal(pointerTarget(spots,{x:item.x,y:221})?.itemId,id);
      seen.add(item.x);
    }
    assert.equal(seen.size,2);
    assert.equal(s.cnt('desert_book_y'),y);
    assert.equal(s.cnt('bookmark_x_shack'),x);
  }
});
