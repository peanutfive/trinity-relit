import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../scene-manifest.js';
import {approachBoxes,placeRouteMarker,narrowMarkerLines} from '../route-marker.js';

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

test('浅坑两道干沟的牌子避开脚下弯道，点地面不会提前走完长路',()=>{
  const scene=SCENES.shallow_crater;
  for(const [dir,x,steps] of [
    ['sw',68,[[98,246],[87,261],[68,275],[42,283]]],
    ['s',239,[[237,241],[237,253],[239,263],[252,283]]],
  ]){
    const boxes=approachBoxes(scene,routes(scene),dir);
    for(const [width,height] of [[149,14],[196,48]]){
      const preferred={left:Math.max(6,x-width/2),top:Math.min(282-height,263-height/2),
        width,height,minEdge:6,maxLeft:474-width,maxTop:282-height};
      const [px,py]=steps[0];
      const [left,top]=placeRouteMarker(preferred,[{left:px-12,right:px+12,top:py-40,bottom:py+7}],boxes);
      for(const p of steps)assert.ok(!inside(p,{left,top,right:left+width,bottom:top+height}),[dir,width,p]);
    }
  }
});

test('从沙地返回塔南公路时，路牌给走向内侧和沿公路南行的脚步留地',()=>{
  const scene=SCENES.tower_south_highway;
  for(const [dir,x,y,points] of [
    ['e',423,181,[[275,190],[400,180],[462,181]]],
    ['s',104,224,[[94,246],[99,241],[89,273]]],
  ]){
    const boxes=approachBoxes(scene,routes(scene),dir);
    const [ax,ay]=scene.exitLabelAnchors[dir] || scene.exitAnchors[dir];
    for(const [width,height] of [[152,14],[170,48],[234,48]]){
      const preferred={left:Math.max(6,Math.min(474-width,ax-width/2)),top:Math.min(282-height,ay-height/2),
        width,height,minEdge:6,maxLeft:474-width,maxTop:282-height};
      const [left,top]=placeRouteMarker(preferred,[{left:x-12,right:x+12,top:y-42,bottom:y+7}],boxes);
      for(const p of points)assert.ok(!inside(p,{left,top,right:left+width,bottom:top+height}),[dir,width,p]);
    }
  }
});

test('水库南岸的路牌让出横穿岸边、上台阶和从山口往回走的位置',()=>{
  const scene=SCENES.south_reservoir;
  for(const [dir,x,y] of [['e',436,152],['s',252,236],['sw',112,236],['se',352,224]]){
    const boxes=approachBoxes(scene,routes(scene),dir);
    const [ax,ay]=scene.exitAnchors[dir];
    for(const [width,height] of [[64,34],[70,84],[70,94]]){
      const preferred={left:Math.max(6,Math.min(474-width,ax-width/2)),top:Math.min(282-height,ay-height/2),
        width,height,minEdge:6,maxLeft:474-width,maxTop:282-height};
      const [left,top]=placeRouteMarker(preferred,[{left:x-12,right:x+12,top:y-40,bottom:y+7}],boxes);
      for(const p of [[352,146],[230,168],[146,193],[309,176],[235,132],[86,167],[359,238],[300,60],[300,95],[ax,ay]]){
        assert.ok(!inside(p,{left,top,right:left+width,bottom:top+height}),[dir,width,p]);
      }
    }
  }
});

test('窄路牌保留方向箭头、目的地和完整耗时，晚到时也显示折返风险',()=>{
  const measure=s=>[...s].reduce((w,c)=>w+(/[0-9 ]/.test(c)?8:16),0);
  const lines=narrowMarkerLines('东 · 南部山麓 → · 长按跑 2分30秒',measure,64);
  assert.deepEqual(lines,['东 →','南部山麓','长按跑','2分30秒']);
  const late=narrowMarkerLines('西南 · 南部山麓 · 长按跑 · 来不及折返',measure,64);
  assert.ok(late.every(line=>measure(line)<=64));
  assert.equal(late.join(''),'西南南部山麓长按跑来不及折返');
});
