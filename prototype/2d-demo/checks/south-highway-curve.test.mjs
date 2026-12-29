import assert from 'node:assert/strict';
import test from 'node:test';
import {SCENES} from '../scene-manifest.js';
import {highwaySlope} from '../south-highway-layout.js';
import {approachingExit,isBlocked,isSegmentWalkable} from '../world.js';

const road=SCENES.tower_south_highway;
function walkToMouth(start,dy,fps){
  let from=start;
  for(let frame=0;frame<fps*4;frame++){
    const dx=highwaySlope(from,dy),step=92/(fps*Math.hypot(dx,dy));
    const to={x:from.x+dx*step,y:from.y+dy*step};
    assert.ok(isSegmentWalkable(road,from,to),'行走穿过了路面以外的障碍');
    const exits=road.exits.filter(exit=>approachingExit(exit,from,to));
    if(exits.length)return {to,dirs:exits.map(exit=>exit.dir)};
    from=to;
  }
  assert.fail('按住方向没有抵达路口');
}

test('从真实北返和南行落点持续直走，在不同帧率抵达各自路口',()=>{
  for(const fps of [15,30,60,144]){
    const north=walkToMouth(road.sourceArrivals.tower_far_south_highway,-1,fps);
    assert.deepEqual(north.dirs,['n']);
    assert.ok(north.to.x>141&&north.to.x<156);
    const south=walkToMouth(road.sourceArrivals.south_of_tower,1,fps);
    assert.deepEqual(south.dirs,['s']);
    assert.ok(south.to.x>88&&south.to.x<101);
  }
});

test('左右两条入射线都沿铺面汇入同一北口',()=>{
  for(const x of [30,166]){
    assert.deepEqual(walkToMouth({x,y:229},-1,30).dirs,['n']);
  }
});

test('两侧荒地保有自由移动，远处主角不会盖住地平线上的塔身',()=>{
  for(const [x,y] of [[99,112],[90,149],[58,181],[178,170],[194,262],[320,148]]){
    assert.equal(isBlocked(road,x,y),false);
    for(const dy of [-1,1])assert.equal(highwaySlope({x,y},dy),0);
  }
  assert.equal(highwaySlope(road.sourceArrivals.tower_far_south_highway,0),0);
  const {backY,frontY,backScale,frontScale}=road.actorPerspective;
  const heightAt=y=>35*(backScale+(frontScale-backScale)*
    Math.max(0,Math.min(1,(y-backY)/(frontY-backY))));
  const north=walkToMouth(road.sourceArrivals.tower_far_south_highway,-1,60).to;
  assert.ok(north.y-heightAt(north.y)>105);
  assert.ok(heightAt(150)<heightAt(200)&&heightAt(200)<heightAt(250));
  assert.equal(heightAt(273),35);
});
