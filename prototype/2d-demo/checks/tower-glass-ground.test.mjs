import test from 'node:test';
import assert from 'node:assert/strict';
import {atTower,restore} from './desert-road-fixture.mjs';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {rememberTowerTool} from '../tower-tool-ground.js';
import {towerGroundView} from '../tower-frame-art.js';
import {findPath} from '../world.js';
import {desertClockView} from '../desert-clock.js';

const tower='base_of_tower',glass='binoculars',driver='screwdriver';
const obj=(s,id)=>getHotspots(s).find(o=>o.itemId===id);
const snap=(s,player)=>({...s.serialize(),visual:{player,hotspots:getHotspots(s)}});
const feet=o=>o.drawAt??[o.x,o.y];
async function act(game,player,cmd){
  const s=game.state,before=snap(s,player);
  await game.processInput(cmd);
  rememberTowerTool(before,s,activeSceneLayout(s.room,s));
  return s;
}
const take=(s,picked)=>keyboardInteraction(s,picked).command;

// Bird and player positions from the three played returns. In particular,
// the western trail is narrow and the bird already occupies its eastern end.
for(const [source,bx,by] of [['west_of_tower',78,169],['south_of_tower',248,238],['shallow_crater',357,259]]){
  test(source+'：放下的镜子留在脚边，普通画面、低头近景及 F 均可直接取回',async()=>{
    const game=await atTower(),s=game.state,scene=activeSceneLayout(tower,s);
    const player=scene.sourceArrivals[source];
    s.take(glass);s.setFlag('binoculars_broken');s.setFlag('scored_binoculars');
    s.setCnt('runner_foot_x_'+tower,bx);s.setCnt('runner_foot_y_'+tower,by);
    const turns=s.turns,score=s.score;
    await act(game,player,'drop binoculars');
    const piece=obj(s,glass);
    assert.ok(piece);
    assert.ok(Math.hypot(piece.x-player.x,piece.y-player.y)<piece.radius,'放下后在手边');
    assert.ok(Math.abs(bx-piece.x)>=25||Math.abs(by-piece.y)>=19,'避开走鹃');
    assert.deepEqual(findPath(scene,player,piece).at(-1),feet(piece));
    const save=game.serialize(),resumed=await restore(save),rs=resumed.state;
    const targets=getHotspots(rs),glasses=obj(rs,glass);
    assert.deepEqual(feet(glasses),feet(piece));
    assert.equal(take(rs,nearbyTarget(targets,player)),'take binoculars');
    const lens=towerGroundView(targets,[0,148]);
    for(const [dx,dy] of [[-4.2,-4.7],[2,-2.4],[1.4,-10.7]]){
      const ground={x:glasses.x+dx,y:glasses.y+dy};
      for(const padding of [0,6])assert.equal(take(rs,pointerTarget(targets,ground,{padding})),'take binoculars');
      const px=lens.x+ground.x*lens.zoom,py=lens.y+ground.y*lens.zoom;
      assert.ok(px>0&&px<480&&py>0&&py<148);
      const pointed=pointerTarget(lens.props,{x:(px-lens.x)/lens.zoom,y:(py-lens.y)/lens.zoom},{padding:5});
      assert.equal(take(rs,pointed),'take binoculars');
    }
    assert.equal(pointerTarget(targets,{x:190,y:159},{padding:6})?.id,'base_of_tower:box-ruby');
    assert.equal(pointerTarget(targets,{x:119,y:151},{padding:6})?.id,'base_of_tower:passage:u');
    await act(resumed,player,'take binoculars');
    assert.equal(rs.turns,turns+2);assert.equal(rs.score,score);
    assert.equal(rs.itemAt(glass),'inventory');assert.equal(obj(rs,glass),undefined);
  });
}

test('双物同处放下存读，各自落在空位，先拿哪一件都不拖动另一件',async()=>{
  const game=await atTower(),s=game.state,player={x:261,y:215,face:'left'};
  s.take(glass);s.take(driver);
  for(const flag of ['binoculars_broken','scored_binoculars','assembly_paper_lifted','assembly_screwdriver_scored'])s.setFlag(flag);
  const start=game.serialize();
  for(const order of [[glass,driver],[driver,glass]]){
    await game.deserialize(start);
    for(const id of order)await act(game,player,'drop '+id);
    const saved=game.serialize(),a=obj(game.state,glass),b=obj(game.state,driver);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=17);
    for(const first of order){
      const resumed=await restore(saved),rs=resumed.state;
      const second=first===glass?driver:glass;
      const kept=feet(obj(rs,second));
      const target=obj(rs,first);
      const picked=pointerTarget(getHotspots(rs),{x:target.x,y:target.y-(first===glass?5:2)},{padding:8});
      assert.equal(take(rs,picked),'take '+first);
      await act(resumed,player,'take '+first);
      assert.equal(obj(rs,first),undefined);assert.deepEqual(feet(obj(rs,second)),kept);
      assert.equal(rs.turns,saved.state.turns+1);assert.equal(rs.score,saved.state.score);
    }
  }
});

test('无落点旧档保留正在显示的格位；移走旁边的物品、进出塔脚都不挪镜',async()=>{
  const game=await atTower(),s=game.state;
  s.placeItem('spade',tower);s.placeItem(glass,tower);
  const player={x:382,y:250,face:'left'},old=obj(s,glass);
  assert.deepEqual(feet(old),[240,207]);
  const save=game.serialize(),resumed=await restore(save),rs=resumed.state;
  assert.deepEqual(feet(obj(rs,glass)),feet(old));
  const before=snap(rs,player);rs.take('spade');
  rememberTowerTool(before,rs,activeSceneLayout(tower,rs));
  assert.deepEqual(feet(obj(rs,glass)),feet(old));
  rs.room='shallow_crater';
  assert.equal(obj(rs,glass),undefined);
  rs.room=tower;
  assert.deepEqual(feet(obj(rs,glass)),feet(old));
});

test('临近天亮时，低头取回只用一拍；读档后可以直接举镜',async()=>{
  const game=await atTower(),s=game.state;
  const player=activeSceneLayout(tower,s).sourceArrivals.shallow_crater;
  s.take(glass);
  s.turns=s.cnt('desert_clock_arrival_turn')+122;
  const score=s.score;
  await act(game,player,'drop binoculars');
  assert.equal(desertClockView(s).seconds,19770);
  const resumed=await restore(game.serialize()),rs=resumed.state;
  const lens=towerGroundView(getHotspots(rs),[0,148]);
  const item=lens.props.find(o=>o.itemId===glass);
  const target=pointerTarget(lens.props,{x:item.x+2,y:item.y-2.4},{padding:5});
  assert.equal(take(rs,target),'take binoculars');
  await act(resumed,player,take(rs,target));
  assert.equal(desertClockView(rs).seconds,19785);
  assert.equal(rs.score,score);
  assert.ok(rs.carrying(glass)&&!rs.dead);
  const last=await restore(resumed.serialize()),opts={heldItem:glass};
  const box=pointerTarget(getHotspots(last.state,opts),{x:175,y:168},{padding:6});
  const sight=keyboardInteraction(last.state,box,opts).command;
  assert.equal(sight,'look at box through binoculars');
  assert.equal(desertClockView(last.state).seconds,19785);
  await act(last,player,sight);
  assert.ok(last.state.dead);
});
