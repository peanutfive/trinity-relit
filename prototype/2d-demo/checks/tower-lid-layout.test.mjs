import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {LID_TOOL,lidToolHotspots} from '../tower-lid-layout.js';
import {TOWER_RUBY_BOX} from '../roadrunner-story.js';
import {TOWER_BOX} from '../roadrunner-layout.js';
import {caseCamera,caseHit,caseLensHit} from '../tower-case-view.js';
import {cycleGardenTarget,gardenTargets} from '../garden-interaction.js';
import {canSelectNearby} from '../wabe-exploration.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {shackRouteCharacterScale} from '../shack-route-layout.js';
import {findPath} from '../world.js';
import {sampleRoadrunnerBeat} from '../roadrunner-art.js';

const id='base_of_tower:lid-screwdriver',take='take screwdriver from box';
const ends=[[174.2,160.5],[177.6,160.1],[181.65,159.85]];

test('普通视图与两侧的箱盖近景对准同一工具，木板、锁身和宝石各自能点中',async()=>{
  const {state:s}=await atTower();
  s.placeItem('screwdriver',TOWER_RUBY_BOX);
  const objects=getHotspots(s),piece=objects.find(o=>o.id===id);
  assert.deepEqual(objects.filter(o=>o.itemId==='screwdriver'),[piece]);
  assert.equal(piece.kind,'tower_lid_tool');
  assert.equal(piece.baked,true);
  assert.deepEqual(piece.drawAt,[LID_TOOL.x,LID_TOOL.y]);
  assert.ok(piece.depthY>TOWER_BOX.y);
  assert.deepEqual(piece.actions.map(a=>a.command),[take]);
  for(const padding of [0,10]){
    const pick=(x,y)=>pointerTarget(objects,{x,y},{padding})?.id;
    for(const [x,y] of ends)assert.equal(pick(x,y),id);
    for(const [x,y] of [[175,168],[176,165],[182.7,166.1],[182.7,161]])
      assert.equal(pick(x,y),'tower:case');
    assert.equal(pick(190,159),'base_of_tower:box-ruby');
    assert.notEqual(pick(174,152),id);
  }
  for(const px of [144,382]){
    const camera=caseCamera(px,'box');
    const near=(x,y)=>caseHit({
      x:camera.left+(131+(x-camera.cx)*camera.zoom)*camera.scale,
      y:camera.top+(66+(y-camera.cy)*camera.zoom)*camera.scale,
    },px,'box',{tool:true,gem:true});
    for(const [x,y] of ends)assert.equal(near(x,y),'case-take-tool');
    assert.equal(near(190,159),'case-ruby');
    assert.equal(near(182.7,166.1),'case-lock');
    assert.equal(near(195,160),'case-open');
    assert.notEqual(near(175,168),'case-take-tool');
  }
});

test('从左侧靠近仍能完整看到工具；脚下可用 F，Tab 从箱体换到工具能原路换回',async()=>{
  const {state:s}=await atTower();
  s.placeItem('screwdriver',TOWER_RUBY_BOX);
  const scene=activeSceneLayout(s.room,s),objects=getHotspots(s),piece=objects.find(o=>o.id===id);
  const approach={x:piece.x,y:piece.y,face:'right'};
  for(const origin of [scene.sourceArrivals.shallow_crater,scene.sourceArrivals.tower_landing]){
    assert.deepEqual(findPath(scene,origin,approach).at(-1),[approach.x,approach.y]);
  }
  // Even on the closest edge of the reach circle the player's right edge
  // clears the handle. Use the same conservative width as the tower HUD.
  const halfWidth=10*shackRouteCharacterScale(s.room,piece.y+piece.radius);
  assert.ok(piece.x+piece.radius+halfWidth<LID_TOOL.x-LID_TOOL.width/2);
  const wood=objects.find(o=>o.id==='tower:case');
  assert.ok(wood.x+wood.radius+10*shackRouteCharacterScale(s.room,wood.y+wood.radius)<LID_TOOL.x-LID_TOOL.width/2);
  assert.equal(nearbyTarget(objects,approach)?.id,id);
  assert.equal(keyboardInteraction(s,piece).command,take);
  const shared={x:151,y:181,face:'right'};
  assert.equal(canSelectNearby(s),true);
  assert.deepEqual(gardenTargets(objects,shared).map(o=>o.id).sort(),[id,'tower:case'].sort());
  assert.equal(cycleGardenTarget(objects,shared,'tower:case')?.id,id);
  assert.equal(cycleGardenTarget(objects,shared,id,-1)?.id,'tower:case');
});

test('物位和手持镜头决定热区，存读不重复建物；镜下仍看木箱和宝石',async()=>{
  const game=await atTower(),s=game.state;
  s.placeItem('screwdriver',TOWER_RUBY_BOX);s.take('binoculars');
  const restored=await restore(game.serialize());
  const options={heldItem:'binoculars'},objects=getHotspots(restored.state,options);
  assert.deepEqual(lidToolHotspots(restored.state),lidToolHotspots(s));
  assert.ok(!objects.some(o=>o.id===id));
  const through=(x,y)=>keyboardInteraction(restored.state,pointerTarget(objects,{x,y},{padding:10}),options).command;
  for(const [x,y] of ends)assert.equal(through(x,y),'look at box through binoculars');
  assert.equal(through(190,159),'look at ruby through binoculars');
  assert.equal(caseLensHit({x:240,y:143},{from:'base_of_tower',target:'box',
    focusAt:[LID_TOOL.x,LID_TOOL.y],zoom:4},true),undefined);
  for(const location of [null,'inventory','pocket',s.room]){
    s.placeItem('screwdriver',location);
    assert.deepEqual(lidToolHotspots(s),[]);
    assert.ok(!getHotspots(s).some(o=>o.id===id));
  }
  s.placeItem('screwdriver',TOWER_RUBY_BOX);
  s.room='shallow_crater';
  assert.deepEqual(lidToolHotspots(s),[]);
});

test('初见箱盖宝石可直接拿起，普通交互仍观察，选镜和已观察时不重复提供拿取',async()=>{
  const g=await atTower(),s=g.state;
  const objects=getHotspots(s),[x,y]=TOWER_BOX.stand;
  const stone=pointerTarget(objects,{x:190,y:159});
  const hand=cycleGardenTarget(objects,{x,y,face:'left'},stone.id);
  assert.equal(keyboardInteraction(s,stone).command,'examine ruby');
  assert.equal(hand,stone.alternate);
  assert.equal(keyboardInteraction(s,hand).command,'take ruby');
  const observed=new Set([stone.id]);
  const seen=getHotspots(s,{observed}).find(o=>o.id===stone.id);
  assert.ok(!seen.alternate);
  assert.equal(keyboardInteraction(s,seen,{observed}).command,'take ruby');
  assert.ok(!getHotspots(s,{heldItem:'binoculars'}).find(o=>o.id===stone.id).alternate);
  const prior=s.turns,points=s.score;
  await g.processInput('take ruby');
  assert.equal(s.turns,prior+1);assert.equal(s.score,points+1);
  assert.ok(!getHotspots(s).some(o=>o.id===stone.id));
});

test('跟随末帧、跳过与关闭动作时，走鹃仍衔着原物',()=>{
  for(const beakItem of ['ruby','bandage']){
    const options={path:[[91,171],[205,176],[225,150]],beakItem};
    for(const mode of [{},{reducedMotion:true},{skip:true}]){
      const result=sampleRoadrunnerBeat('follow',mode.skip||mode.reducedMotion?0:10,{...options,...mode});
      assert.ok(result.done);
      assert.equal(result.bird.beakItem,beakItem);
      assert.equal(result.ruby,null);
    }
  }
});
