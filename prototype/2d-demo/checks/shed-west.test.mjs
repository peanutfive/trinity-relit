import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go,restore} from './desert-road-fixture.mjs';
import {buildChapterMap} from '../chapter-map.js';
import {sceneExits,SCENES} from '../scene-manifest.js';
import {desertClockView} from '../desert-clock.js';

const shed='tower_roadside_shed',flat='junction_western_desert',fork='tower_far_south_highway';
const bend='tower_crossroads_highway',crossing='tower_desert_crossroads',south='crossroads_southern_desert';
const origin='junction_western_desert_origin';
async function approach(){
  const g=await atTower();
  for(const to of ['south_of_tower','tower_south_highway',fork,shed])await go(g,'run s',to,10);
  return g;
}
function chart(g){
  return buildChapterMap({state:g.state,rooms:g.rooms,scenes:SCENES}).edges.filter(e=>e.from===flat);
}

test('从棚后三个方向进入，折返时东北、东和东南均回储物棚，走跑分别计算',async t=>{
  const start=(await approach()).serialize();
  const refuseDraw=t.mock.method(Math,'random',()=>assert.fail('确定的返程不应抽签'));
  for(const out of ['sw','w','nw'])for(const run of [true,false]){
    const g=await restore(start);
    await go(g,(run?'run ':'')+out,flat,run?10:20);
    const sand=g.serialize();
    assert.equal(sand.state.counters[origin],5);
    assert.deepEqual(chart(g).filter(e=>e.to===shed).map(e=>e.direction).sort(),['e','ne','se']);
    for(const back of ['ne','e','se']){
      const restored=await restore(sand);
      const signs=sceneExits(flat,restored.state,restored.rooms);
      assert.equal(signs.find(e=>e.dir===back).target,shed);
      for(const hurry of [true,false]){
        const trip=await restore(sand);
        await go(trip,(hurry?'run ':'')+back,shed,hurry?20:30);
        assert.equal(trip.state.score,sand.state.score);
      }
    }
  }
  assert.equal(refuseDraw.mock.callCount(),0);
});

test('旧来路东南可能止步，只有提交行走才取样，读图与读档均不抽签',async t=>{
  const g=await approach();
  await go(g,'run w',flat,10);
  const draw=t.mock.method(Math,'random',()=>0);
  for(const [id,east] of [[1,fork],[2,bend],[3,null],[4,null],[undefined,null]]){
    const old=g.serialize();
    if(id===undefined)delete old.state.counters[origin];else old.state.counters[origin]=id;
    const seen=draw.mock.callCount(),r=await restore(old);
    const eastExit=r.currentRoom().exits(r.state).e;
    if(east)assert.equal(eastExit.to,east);
    else assert.deepEqual(eastExit.possibleTargets,[fork,bend]);
    const edge=chart(r).find(e=>e.direction==='se');
    assert.equal(edge?.to,shed);assert.equal(edge.uncertain,true);
    assert.deepEqual(chart(r),chart(r));
    assert.match(sceneExits(flat,r.state).find(e=>e.dir==='se').label,/荒漠深处/);
    assert.equal(draw.mock.callCount(),seen);
    const lines=[];r.ui.text=text=>lines.push(text);
    draw.mock.mockImplementation(()=>.1);
    await go(r,'run se',flat,0);
    assert.match(lines.join(''),/desert/);
    assert.equal(r.state.counters[origin],id);
    assert.equal(draw.mock.callCount(),seen+1);
    draw.mock.mockImplementation(()=>.9);
    await go(r,'se',shed,30);
    assert.equal(draw.mock.callCount(),seen+2);
  }
});

test('棚后长路中途截止不改写荒地来向，最后一拍到达才登记',async()=>{
  const g=await approach();
  while(desertClockView(g.state).seconds<5*3600+27*60+30)await g.processInput('look');
  const onTime=g.serialize();
  for(const late of [false,true]){
    const r=await restore(onTime);
    if(late)await r.processInput('look');
    await r.processInput('run nw');
    assert.equal(r.state.dead,true);
    assert.equal(r.state.room,late?shed:flat);
    assert.equal(r.state.visited.has(flat),!late);
    assert.equal(r.state.counters[origin],late?undefined:5);
  }
});
