import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,go} from './desert-road-fixture.mjs';
import {SCENES,sceneExits} from '../scene-manifest.js';
import {exitDistance,isSegmentWalkable,findPath} from '../world.js';
import {shortOnRoadTime,sandApproach} from '../ranch-exploration.js';

const line=['base_of_tower','south_of_tower','tower_south_highway','tower_far_south_highway','tower_roadside_shed'];

test('南北公路沿途远点可先走近，二次点同一口才出发，临界步行和跑步分开判断',async()=>{
  const g=await atTower(),s=g.state;
  for(const room of line){
    if(room!==line[0])await go(g,'run s',room,10);
    const scene=SCENES[room],turn=s.turns;
    const choices=sceneExits(room,s).filter(e=>line.includes(e.target)&&room!==e.target);
    assert.equal(choices.length,[line[0],line.at(-1)].includes(room)?1:2);
    for(const e of choices){
      const label=room+' '+e.dir;
      const start={x:scene.spawn[0],y:scene.spawn[1]};
      const p=sandApproach(room,e,start,e);
      assert.ok(p,label);
      assert.ok(exitDistance(e,p)>e.radius&&exitDistance(e,p)<55,label);
      assert.ok(findPath(scene,start,p,{nearest:true}).length,label);
      assert.ok(isSegmentWalkable(scene,p,e),label);
      assert.equal(sandApproach(room,e,p,e,e.dir),null);
      for(const left of [0,5,7,9,10,19,20,21]){
        s.turns=s.counters.desert_clock_arrival_turn+124-left;
        assert.equal(shortOnRoadTime(s,e,false),left<20,label);
        assert.equal(shortOnRoadTime(s,e,true),left<10,label);
      }
      s.placeItem('watch','inventory');
      s.turns=s.counters.desert_clock_arrival_turn+124;
      assert.equal(shortOnRoadTime(s,e,false),false);
      s.wear('watch');s.turns=turn;
    }
  }
});
