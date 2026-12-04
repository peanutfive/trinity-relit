import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {GameState} from '../../js/engine.js';
import {noteCottageMapRoom,parseCottageMap,restoreCottageMap} from '../cottage-wall-map.js';

async function cottage(){
  const e=createPrologueSession(),lines=[];e.ui.text=t=>lines.push(t);
  await e.transitionChapter({to:'wabe',roomCandidates:['bluff']});
  e.state.setFlag('cottage_front_open');
  const run=async text=>{lines.length=0;await e.processInput(text);return lines.join('\n');};
  await run('e');assert.equal(e.state.room,'cottage');
  return {e,run};
}

test('入屋首读和重读保留原版措辞，查看背后和试取都花一拍，但不会预先读图或获得物品',async()=>{
  const {e,run}=await cottage();const start=e.state.turns,score=e.state.score;
  assert.match(await run('look behind map'),/nothing behind the map/);
  assert.match(await run('turn map'),/firmly attached/);
  assert.match(await run('take map'),/permanently affixed/);
  assert.equal(e.state.has('map'),false);assert.equal(e.state.hasFlag('cottage_wall_map_studied'),false);
  const first=await run('read map');assert.match(first,/network of boxes/);assert.doesNotMatch(first,/still can't/);
  const repeat=await run('examine boxes');assert.match(repeat,/still can't/);assert.doesNotMatch(repeat,/number of hasty squiggles/);
  assert.match(await run('看地图下面'),/unusual under the map/);assert.equal(e.state.turns,start+6);assert.equal(e.state.score,score);
  await e.deserialize(e.serialize());assert.match(await run('阅读地图'),/still can't/);
  assert.deepEqual(parseCottageMap(e.state,'examine map'),{type:'simple',verb:'examine',noun:'map'});
});

test('借熟悉的前门折返没有新增，第一次穿后门探索药草园才有新笔迹，再读和读档均不重复',async()=>{
  const {e,run}=await cottage();const score=e.state.score;
  await run('examine map');await run('w');assert.equal(e.state.room,'bluff');
  const outside=e.state.turns;assert.match(await run('read map'),/see any map/);
  assert.match(await run('examine boxes'),/see any boxes/);assert.equal(e.state.turns,outside);
  await run('e');assert.doesNotMatch(await run('read map'),/number of hasty squiggles/);
  await run('open back door');await run('e');assert.equal(e.state.room,'herb_garden');await run('w');
  await e.deserialize(e.serialize());
  const newly=await run('search the scrawled additions');assert.match(newly,/still can't/);assert.match(newly,/number of hasty squiggles/);
  assert.ok(e.state.hasFlag('cottage_wall_map_additions'));
  await e.deserialize(e.serialize());
  assert.doesNotMatch(await run('look on diagram'),/number of hasty squiggles/);
  assert.ok(e.state.hasFlag('cottage_wall_map_additions'));assert.equal(e.state.score,score);
});

test('旧存档按已观察墙图迁移，未照亮的房间不算新笔迹；牧场另一张图和太平洋的盒子使用自己的交互',()=>{
  const s=new GameState();s.room='cottage';s.visited=new Set(['palace_gate','bluff','cottage']);
  restoreCottageMap(s,[]);assert.equal(s.hasFlag('cottage_wall_map_studied'),false);
  restoreCottageMap(s,['cottage:map']);assert.ok(s.hasFlag('cottage_wall_map_studied'));
  const before=s.cnt('cottage_wall_map_last_read');
  s.room='underground_2';s.visited.add(s.room);
  s.room='cottage';noteCottageMapRoom(s);assert.equal(s.cnt('cottage_wall_map_rooms'),before);
  s.room='underground_2';noteCottageMapRoom(s);noteCottageMapRoom(s);assert.equal(s.cnt('cottage_wall_map_rooms'),before+1);
  s.room='spare_room';assert.equal(parseCottageMap(s,'examine map'),null);
  s.room='west_beach';assert.equal(parseCottageMap(s,'examine box'),null);
});
