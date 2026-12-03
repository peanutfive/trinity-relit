import test from 'node:test';
import assert from 'node:assert/strict';
import {PACIFIC_LAYOUT,pacificFloor} from '../pacific-layout.js';
import {coastScenery} from '../pacific-coast-layout.js';
import {tideHotspots,tideChoices,tideTossPose,TIDE_TOSS_SECONDS} from '../pacific-tide-presentation.js';
import {isBlocked,findPath} from '../world.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';

const beaches=['south_beach','east_beach','north_beach','west_beach'];
const modern=(room,progress,loc)=>({room,chapter:'pacific',hasFlag:k=>k==='mesa_scaffold_crossed',
  itemLoc:{coconut:loc},counters:{pacific_animal_approach:progress,pacific_animal_shore:beaches.indexOf(room)+1}});
test('all visible tide targets can be reached from the sand and selected at their painted position',()=>{
  for(const room of beaches){
    for(const loc of [undefined,'pacific_offshore_islet','pacific_floating_coconut',room]){
      const state=modern(room,6,loc),scene=pacificFloor(room,state),objects=tideHotspots(state);
      assert.notEqual(scene,PACIFIC_LAYOUT[room]);
      const all=[...coastScenery(state,{doorsOpen:true,buttonVisible:room==='south_beach'}),...objects];
      for(const o of objects){
        assert.equal(isBlocked(scene,o.x,o.y),false,o.id);
        assert.ok(findPath(scene,scene.spawn,o).length,o.id);
        assert.equal(nearbyTarget(all,{x:o.x,y:o.y,face:'up'}).id,o.id);
        assert.equal(pointerTarget(all,o.pointerShape).id,o.id);
      }
    }
  }
});
test('animal, fruit, and optional gestures correspond to actual turn state',()=>{
  const s=modern('west_beach',4,'pacific_floating_coconut');
  const targets=()=>tideHotspots(s);
  assert.equal(targets()[0].id,'west_beach:fin');
  assert.deepEqual(tideChoices(targets()[0]),[]);
  s.counters.pacific_animal_approach=6;
  assert.equal(tideChoices(targets()[0])[0].command,'listen to dolphin');
  assert.equal(tideChoices(targets().find(o=>o.kind==='tide_fruit'))[0].command,'point at coconut');
  s.itemLoc.coconut='west_beach';
  assert.ok(targets().every(o=>o.kind!=='tide_fruit'&&!o.itemId));
  s.hasFlag=()=>false;
  assert.deepEqual(targets(),[]);
});

test('the dolphin approaches the floating nut before its arc lands at the real item',()=>{
  const landing={x:233,y:149};
  const objects=tideHotspots(modern('west_beach',6,'pacific_floating_coconut'));
  const fruit=objects.find(o=>o.id==='west_beach:floating-fruit').pointerShape;
  const animal=objects.find(o=>o.id==='west_beach:dolphin').pointerShape;
  assert.deepEqual([fruit.x,fruit.y],[89,116],'open water south of the islet');
  assert.deepEqual([animal.x,animal.y+8],[71,142],'water between the nearshore reefs');
  const start=tideTossPose(0,landing);
  assert.deepEqual(start.animal,[animal.x,animal.y+8]);
  assert.deepEqual(start.nut,[fruit.x,fruit.y]);
  assert.deepEqual(tideTossPose(.22,landing).nut,start.nut);
  assert.ok(tideTossPose(.41,landing).nut[1]<fruit.y);
  const [x,y]=tideTossPose(TIDE_TOSS_SECONDS-.001,landing).nut;
  assert.ok(Math.hypot(x-landing.x,y-landing.y)<1);
  assert.equal(tideTossPose(TIDE_TOSS_SECONDS,landing),null);
  assert.equal(tideTossPose(Infinity,landing),null);
});
