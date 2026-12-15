import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {buildChapterMap} from '../chapter-map.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';
import {DESERT_ROOMS} from '../shack-story.js';
import {illustratedMapNodes,chartRoadPath,chartConnection} from '../map-geography.js';

const north='ranch_foothills',south='southern_foothills';
const approaches=[
  ['ne_ranch',north,['n','ne','nw'],['se','s','sw']],
  ['north_reservoir',north,['n','ne','e','nw'],['se','s','sw','w']],
  ['nw_ranch',north,['n','ne'],['s','sw']],
  ['under_windmill',north,['n','ne','e'],['s','sw','w']],
  ['south_reservoir',south,['e','se','s','sw'],['n','ne','nw']],
  ['under_windmill',south,['se','s'],['n','nw']],
  ['se_ranch',south,['se','s'],['n','nw']],
];

function routes(state,room,to){
  const chapter=SCENES[room].chapter;
  const chart=buildChapterMap({state,scenes:SCENES,chapter});
  assert.deepEqual(chart.warnings,[]);
  assert.ok(!chart.nodes.some(node=>node.id===to));
  const links=chart.nodes.find(node=>node.id===room).exits.filter(exit=>exit.to===to);
  return links.map(link=>link.direction);
}

test('山路首次走通才跨章标注，换来向后地图、路牌和陡坡提示同步更新',t=>{
  const state=new GameState();
  t.mock.method(Math,'random',()=>assert.fail('查看路牌或地图不应选择岔路'));
  for(const [origin,hill,inward,outward] of approaches){
    state.room=origin;
    state.chapter='ranch';
    state.visited.add(origin);
    if(!state.visited.has(hill))assert.deepEqual(routes(state,origin,hill),[]);
    RANCH_STORY_ROOMS[origin].exits(state)[inward[0]].act(state);
    state.room=hill;
    state.chapter='desert';
    state.visited.add(hill);
    assert.deepEqual(routes(state,origin,hill),inward);
    assert.deepEqual(routes(state,hill,origin),outward);
    for(const [other,destination] of approaches){
      if(hill===destination && other!==origin && state.visited.has(other))
        assert.deepEqual(routes(state,hill,other),[],origin+' 不应保留旧来路 '+other);
    }
    const signs=sceneExits(hill,state);
    for(const dir of outward){
      const exit=signs.find(sign=>sign.dir===dir);
      assert.equal(exit.locked,false);
      assert.ok(exit.label.endsWith(' · '+SCENES[origin].label),exit.label);
    }
    for(const dir of ['ne','e','se'].filter(d=>!outward.includes(d))){
      const exit=signs.find(sign=>sign.dir===dir);
      assert.ok(exit.locked);
      assert.match(exit.label,/陡坡/);
    }
  }
});

test('从牧场西南角进山后，地图只标出已到访的岔路终点，再跨山时更新来路',t=>{
  const start='sw_ranch',bank='south_reservoir';
  const state=new GameState();
  state.chapter='ranch';state.room=start;state.visited=new Set([start]);
  t.mock.method(Math,'random',()=>assert.fail('看地图不应决定岔路终点'));
  assert.deepEqual(routes(state,start,south),[]);
  RANCH_STORY_ROOMS[start].exits(state).se.act(state);
  state.chapter='desert';state.room=south;state.visited.add(south);
  const northward=()=>buildChapterMap({state,scenes:SCENES}).nodes
    .find(node=>node.id===south).exits.filter(exit=>exit.direction==='n')
    .map(exit=>[exit.to,exit.uncertain,exit.chapterLabel]);
  assert.deepEqual(routes(state,start,south),['se']);
  assert.deepEqual(routes(state,south,start),['nw']);
  assert.equal(sceneExits(south,state).find(exit=>exit.dir==='n').label,'北 · 山间岔路');
  assert.deepEqual(northward(),[]);
  state.visited.add(bank);
  assert.deepEqual(northward(),[[bank,true,'牧场']]);
  DESERT_ROOMS[south].exits(state).n.act(state,null,north);
  state.room=north;state.visited.add(north);
  assert.deepEqual(northward(),[[north,true,undefined],[bank,true,'牧场']]);
  state.visited.add('desert_6');
  const chart=buildChapterMap({state,scenes:SCENES});
  const nodes=illustratedMapNodes(chart);
  const paths=chart.edges.filter(e=>e.from===north&&e.to===south || e.from===south&&e.to===north);
  assert.equal(paths.length,2);
  for(const edge of paths){
    const {from,to,schematic}=chartConnection(edge,nodes,'desert',chart.edges);
    assert.ok(schematic);
    assert.match(chartRoadPath(from,to,'desert'),/ C /);
  }
  assert.ok(!chart.edges.some(e=>e.to==='desert_6' && [north,south].includes(e.from)));
  DESERT_ROOMS[north].exits(state).s.act(state,null,south);
  state.room=south;
  assert.deepEqual(routes(state,south,start),[]);
  assert.deepEqual(northward(),[[north,true,undefined],[bank,true,'牧场']]);
});

test('南麓西北岔口只揭示已探索地点，东南院铁门不生成反向进山路线',t=>{
  const flat='highway_eastern_desert',yard='se_yard';
  const state=new GameState();
  state.room=flat;state.chapter='desert';state.visited=new Set([flat,south]);
  DESERT_ROOMS[flat].exits(state).se.act(state);
  state.room=south;
  t.mock.method(Math,'random',()=>assert.fail('查看西北岔路不应选择去向'));
  const fork=()=>buildChapterMap({state,scenes:SCENES}).nodes.find(n=>n.id===south)
    .exits.filter(exit=>exit.direction==='nw').map(e=>[e.to,e.uncertain,e.chapterLabel]);
  assert.deepEqual(fork(),[[flat,true,undefined]]);
  assert.equal(sceneExits(south,state).find(exit=>exit.dir==='nw').label,'西北 · 山间岔路');
  state.visited.add(yard);
  assert.deepEqual(fork(),[[flat,true,undefined],[yard,true,'牧场']]);
  assert.deepEqual(routes(state,yard,south),[]);
  assert.equal(sceneExits(yard,state).find(e=>e.dir==='se').target,'se_ranch');
});
