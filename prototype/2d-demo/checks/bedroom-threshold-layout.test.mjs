import assert from 'node:assert/strict';
import test from 'node:test';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';

function stateIn(room) {
  const state=new GameState();
  state.chapter='ranch';
  state.room=room;
  return state;
}

const samples={
  spare_room:[
    [[311,243],'examine floor'],
    [[253,40],'examine bathroom'],
    [[414,112],'examine bedroom'],
  ],
  bathroom:[[[315,219],'examine floor']],
};
const passages={
  spare_room:[[228,45],[423,146],[230,245],[240,170]],
  bathroom:[[236,242],[240,160]],
};

for(const [room,views] of Object.entries(samples)){
  test(room+' 的地板和门框可从各入口抵达，触屏与 F 一致，门槛仍能直走',()=>{
    const state=stateIn(room),scene=SCENES[room],objects=getHotspots(state);
    for(const [[x,y],command] of views){
      const hit=pointerTarget(objects,{x,y},{padding:5});
      assert.equal(hit?.actions[0].command,command);
      const nearest=nearbyTarget(objects,{x:hit.x,y:hit.y,face:'up'});
      assert.equal(keyboardInteraction(state,nearest).command,command);
      assert.ok(!isBlocked(scene,hit.x,hit.y));
      for(const start of Object.values(scene.sourceArrivals))assert.ok(findPath(scene,start,hit)?.length);
    }
    for(const [x,y] of passages[room]){
      assert.equal(pointerTarget(objects,{x,y},{padding:5}),undefined);
      assert.ok(!isBlocked(scene,x,y));
    }
  });

  test(room+' 地上的实物仍可优先拾取，捡走后露出原来的可看地板',()=>{
    const state=stateIn(room),[x,y]=views[0][0];
    const floor=pointerTarget(getHotspots(state),{x,y});
    state.take('splinter');
    const before={...state.serialize(),visual:{player:{x:floor.x,y:floor.y,face:'down'},hotspots:getHotspots(state)}};
    state.drop('splinter');
    rememberIndoorDrops(before,state,SCENES[room]);
    const spots=getHotspots(state),item=spots.find(o=>o.itemId==='splinter');
    assert.equal(pointerTarget(spots,{x:item.x,y:item.y-1},{padding:5}).id,item.id);
    assert.equal(nearbyTarget(spots,item).id,item.id);
    state.take('splinter');
    assert.equal(pointerTarget(getHotspots(state),{x,y}).id,floor.id);
  });
}
