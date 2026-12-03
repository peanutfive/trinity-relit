import test from 'node:test';
import assert from 'node:assert/strict';
import {PACIFIC_LAYOUT, pacificFloor} from '../pacific-layout.js';
import {coastScenery} from '../pacific-coast-layout.js';
import {PACIFIC_SHORE_DOOR_POINTS as controls} from '../pacific-shore-door-art.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {findPath,isBlocked} from '../world.js';

const modern={hasFlag:name=>name==='mesa_scaffold_crossed'};
const exits={
  bottom_scaffold:['s','u'],south_beach:['e','in','w'],east_beach:['n','s'],
  north_beach:['e','w'],west_beach:['n','s'],
};
function scenery(room,boxOpen,doorsOpen){
  return coastScenery({room},{boxOpen,doorsOpen,buttonVisible:room==='south_beach'||(boxOpen&&room==='bottom_scaffold')});
}
test('the painted coast, doorway arrivals and inspection points share connected sand or floor',()=>{
  for(const [room,dirs] of Object.entries(exits)){
    const floor=pacificFloor(room,modern);
    assert.equal(pacificFloor(room,{}),PACIFIC_LAYOUT[room]);
    assert.deepEqual(Object.keys(floor.exitAnchors).sort(),dirs);
    const feet=[...Object.values(floor.exitAnchors),
      ...Object.values(floor.sourceArrivals??{}).map(({x,y})=>[x,y])];
    for(const open of [false,true])for(const object of scenery(room,open,open))feet.push([object.x,object.y]);
    for(const [x,y] of feet){
      assert.equal(isBlocked(floor,x,y),false,room+' foot '+[x,y]);
      assert.ok(findPath(floor,floor.spawn,[x,y]).length,room+' route '+[x,y]);
    }
  }
});
test('the red knob is targetable on the wall only while exposed; the player can still close the lid',()=>{
  const room='bottom_scaffold',button=controls[room].button,art=button.pointerShape;
  assert.equal(pointerTarget(scenery(room,false,false),art)?.kind,'coast_box');
  const open=scenery(room,true,false);
  assert.equal(pointerTarget(open,art)?.kind,'coast_button');
  assert.equal(pointerTarget(open,{x:278,y:79})?.kind,'coast_box');
  assert.equal(nearbyTarget(open,{x:button.x,y:button.y+2,face:'up'})?.kind,'coast_button');
  for(const doorsOpen of [true,false]){
    const outside=scenery('south_beach',false,doorsOpen);
    assert.equal(pointerTarget(outside,controls.south_beach.button.pointerShape)?.kind,'coast_button');
    assert.equal(outside.some(object=>object.kind==='scaffold_sliding_doors'),!doorsOpen);
  }
});
test('the offshore islet can be inspected with the keyboard from the western shoreline',()=>{
  const objects=scenery('west_beach',false,true),islet=objects.find(o=>o.kind==='coast_islet');
  assert.equal(pointerTarget(objects,{x:67,y:91})?.id,islet.id);
  assert.equal(nearbyTarget(objects,{x:islet.x,y:islet.y+2,face:'up'})?.id,islet.id);
});
