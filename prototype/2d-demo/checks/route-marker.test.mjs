import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {approachBoxes,placeRouteMarker} from '../route-marker.js';

const routes = scene => Object.keys(scene.exitAnchors).map(dir => ({dir}));
const inside = ([x,y], b) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
const bounds = ([left,top],width) => ({left,top,right:left+width,bottom:top+14});

test('塔东的东西向来路标识为东北岔口留出直接点击的地面',()=>{
  const scene=SCENES.east_of_tower;
  const boxes=approachBoxes(scene,routes(scene),'e');
  const point=[368,158];
  assert.ok(boxes.some(b=>inside(point,b)));
  assert.ok(!boxes.some(b=>inside([420,177],b)));
  const player={left:408,right:432,top:137,bottom:184};
  const bird={left:396,right:426,top:179,bottom:203};
  const northeast={left:393,right:419,top:118,bottom:144};
  const obstacles=[player,bird,northeast];
  for(const width of [76,116]){
    const preferred={left:416-width/2,top:157,width,height:14,minEdge:6,maxLeft:474-width,maxTop:268};
    if(width===76)assert.ok(inside(point,bounds(placeRouteMarker(preferred,obstacles,[]),width)));
    const placed=placeRouteMarker(preferred,obstacles,boxes);
    const b=bounds(placed,width);
    assert.ok(!inside(point,b));
    for(const obstacle of [...boxes,...obstacles])assert.ok(b.right<=obstacle.left||b.left>=obstacle.right||
      b.bottom<=obstacle.top||b.top>=obstacle.bottom);
  }
});

test('大号触屏路牌同时避开主角和邻近出口，优先留在当前路口旁',()=>{
  const preferred={left:6,top:242,width:260,height:32,minEdge:6,maxLeft:214,maxTop:250};
  const player={left:121,right:145,top:206,bottom:253};
  const leftExit={left:5,right:40,top:156,bottom:191};
  const southExit={left:223,right:249,top:261,bottom:287};
  assert.deepEqual(placeRouteMarker(preferred,[player,leftExit,southExit],[]),[40,174]);
});

test('反向画面按实际入口坐标留地，不为隐藏和仅交互的路线加禁区',()=>{
  const scene=SCENES.north_of_tower;
  assert.ok(scene.northAtBottom);
  const boxes=approachBoxes(scene,[{dir:'nw'},{dir:'ne',interactionOnly:true},{dir:'n'}],'n');
  assert.equal(boxes.length,1);
  assert.ok(inside([314,236],boxes[0]));
});

test('在拥挤处保留可用标识，但仍避让主角及硬障碍',()=>{
  const preferred={left:10,top:10,width:55,height:14,minEdge:6,maxLeft:100,maxTop:50};
  const full=[{left:0,right:160,top:0,bottom:80}];
  assert.deepEqual(placeRouteMarker(preferred,[],full),[10,10]);
  assert.equal(placeRouteMarker(preferred,full,full),undefined);
});
