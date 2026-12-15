import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {buildChapterMap} from '../chapter-map.js';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {RANCH_STORY_ROOMS} from '../ranch-story.js';

const north='ranch_foothills',south='southern_foothills';
const approaches=[
  ['ne_ranch',north,['n','ne','nw'],['se','s','sw']],
  ['north_reservoir',north,['n','ne','e','nw'],['se','s','sw','w']],
  ['nw_ranch',north,['n'],['s','sw']],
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
