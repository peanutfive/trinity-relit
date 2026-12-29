import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {rememberTowerTool,positionTowerTool} from '../tower-tool-ground.js';
import {towerGroundView} from '../tower-frame-art.js';
import {findPath,isBlocked} from '../world.js';

const room='base_of_tower',tool='screwdriver';
const stance={x:382,y:250,face:'left'};
const view=s=>getHotspots(s).find(o=>o.itemId===tool);
const snapshot=(s,player)=>({...s.serialize(),visual:{player,hotspots:getHotspots(s)}});

test('返塔后的工具滚到有空地的一侧，在普通画面与低头近景可点同一柄尖，存读取回保持分数',async()=>{
  const game=await atTower(),s=game.state,scene=activeSceneLayout(room,s);
  s.setFlag('assembly_paper_lifted');s.setFlag('assembly_screwdriver_scored');s.take(tool);
  // The returned traveller stands at the crater entrance, the bird on the left.
  s.setCnt('runner_foot_x_'+room,357);s.setCnt('runner_foot_y_'+room,259);
  const before=snapshot(s,stance);
  assert.ok(before.visual.hotspots.some(o=>o.kind==='companion_bird'&&o.x===357&&o.y===259));
  await game.processInput('drop screwdriver');
  rememberTowerTool(before,s,scene);
  const dropped=view(s);
  assert.deepEqual(dropped.drawAt,[382,269]);
  assert.deepEqual(findPath(scene,stance,dropped).at(-1),dropped.drawAt);
  assert.equal(nearbyTarget(getHotspots(s),stance).id,dropped.id);
  assert.equal(dropped.physicalHint,'捡起螺丝刀');
  assert.equal(s.turns,before.turns+1);assert.equal(s.score,before.score);

  const restored=await restore(structuredClone(game.serialize())),rs=restored.state;
  const objects=getHotspots(rs),piece=view(rs);
  assert.deepEqual(piece.pointerShape,dropped.pointerShape);
  assert.deepEqual(piece.drawAt,dropped.drawAt);
  const lens=towerGroundView(objects,[0,148]);
  for(const padding of [0,6]){
    for(const [dx,dy] of [[-6,1],[0,-2],[6,-5]]){
      const world={x:piece.x+dx,y:piece.y+dy};
      assert.equal(pointerTarget(objects,world,{padding})?.id,piece.id);
      const px=lens.x+world.x*lens.zoom,py=lens.y+world.y*lens.zoom;
      assert.ok(px>0&&px<480&&py>0&&py<148);
      assert.equal(pointerTarget(lens.props,{x:(px-lens.x)/lens.zoom,y:(py-lens.y)/lens.zoom},{padding})?.id,piece.id);
    }
  }
  assert.notEqual(pointerTarget(objects,{x:piece.x+17,y:piece.y+7},{padding:6})?.id,piece.id);
  await restored.processInput('take screwdriver');
  assert.equal(rs.itemAt(tool),'inventory');
  assert.equal(rs.turns,before.turns+2);assert.equal(rs.score,before.score);
  assert.equal(view(rs),undefined);
  const moved={x:260,y:216,face:'left'},second=snapshot(rs,moved);
  await restored.processInput('drop screwdriver');
  rememberTowerTool(second,rs,scene);
  assert.deepEqual(view(rs).drawAt,[241,216]);
});

test('箱子、梯子、鸟与先放的实物各有自己的位置，原入口仍可走动',async()=>{
  const {state:s}=await atTower(),scene=activeSceneLayout(room,s);
  s.placeItem('bandage',room);
  s.setCnt('bandage_floor_x_'+room,241);s.setCnt('bandage_floor_y_'+room,216);
  for(const player of [{x:260,y:216,face:'left'},{x:119,y:164,face:'up'},{x:193,y:178,face:'up'}]){
    s.take(tool);
    const before=snapshot(s,player);
    s.drop(tool);
    rememberTowerTool(before,s,scene);
    const objects=getHotspots(s),piece=view(s);
    assert.ok(!isBlocked(scene,piece.x,piece.y));
    assert.deepEqual(findPath(scene,player,piece).at(-1),piece.drawAt);
    assert.ok(Math.hypot(piece.x-241,piece.y-216)>=17);
    assert.notEqual(nearbyTarget(objects,{x:119,y:164,face:'up'})?.id,piece.id);
    for(const [x,y,id] of [[119,151,room+':passage:u'],[172,165,'tower:case'],[241,213,'desert:item:bandage']]){
      assert.equal(pointerTarget(objects,{x,y},{padding:6})?.id,id);
    }
  }
});

test('无脚点的旧档保留屏上现有格位，取走旁边的东西也不挪工具；其他房间和物件照旧',async()=>{
  const {state:s}=await atTower(),scene=activeSceneLayout(room,s);
  s.placeItem('spade',room);
  s.placeItem(tool,room);
  const old=view(s),before=snapshot(s,stance);
  assert.deepEqual(old.drawAt,[240,207]);
  s.take('spade');
  rememberTowerTool(before,s,scene);
  assert.deepEqual(view(s).drawAt,old.drawAt);
  const cloth={itemId:'bandage',x:241,y:216};
  assert.equal(positionTowerTool(s,cloth),cloth);
  s.room='shallow_crater';
  const counters={...s.counters};
  s.placeItem(tool,s.room);
  rememberTowerTool(before,s,scene);
  assert.equal(positionTowerTool(s,old),old);
  assert.deepEqual(s.counters,counters);
});

test('梯脚的三个可放位置已被占用时，工具仍落在走得到的空地上',async()=>{
  const {state:s}=await atTower(),scene=activeSceneLayout(room,s);
  const player={x:119,y:164,face:'up'};
  const prior=[['bandage','bandage_floor',153,164],['watch','watch_floor',85,164],['key_padlock','steel_key',143,188]];
  for(const [id,key,x,y] of prior){
    s.placeItem(id,room);
    s.setCnt(key+'_x_'+room,x);s.setCnt(key+'_y_'+room,y);
  }
  s.take(tool);
  const before=snapshot(s,player);
  s.drop(tool);
  rememberTowerTool(before,s,scene);
  const piece=view(s);
  assert.ok(Math.hypot(piece.x-player.x,piece.y-player.y)<=69);
  assert.deepEqual(findPath(scene,player,piece).at(-1),piece.drawAt);
  for(const [id,,x,y] of prior){
    assert.deepEqual(getHotspots(s).find(o=>o.itemId===id).drawAt,[x,y]);
    assert.ok(Math.hypot(piece.x-x,piece.y-y)>=17);
  }
});
