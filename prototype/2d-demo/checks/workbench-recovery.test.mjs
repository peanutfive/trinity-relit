import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {createPrologueSession} from '../engine-adapter.js';
import {getRanchHotspots} from '../ranch-actions.js';
import {encounterClue} from '../ranch-encounter.js';
import {rememberIndoorDrops} from '../ranch-floor-items.js';
import {resolveInteraction} from '../interaction-intent.js';
import {pointerTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';

const tool='screwdriver',room='assembly_room';
const atBench={x:300,y:104,face:'right'};
const toolAt=s=>getRanchHotspots(s).find(o=>o.itemId===tool);
const snapshot=(s,player)=>({...s.serialize(),visual:{player,hotspots:getRanchHotspots(s)}});

test('揭开的工具在原处等人：触碰柄尖、离开后问路、存读和首次计分',async()=>{
  const engine=createPrologueSession();
  await engine.transitionChapter({to:'ranch',roomCandidates:[room]});
  // Start with the ordinary floor safe, as in the two completed yard walks.
  const s=engine.state;
  s.setFlag('ranch_snake_gone');
  const scene=activeSceneLayout(room,s);
  const before=snapshot(s,atBench);
  assert.doesNotMatch(encounterClue(s,atBench),/螺丝刀/);
  assert.equal(toolAt(s),undefined);
  await engine.processInput('look under paper');
  rememberIndoorDrops(before,s,scene);
  assert.deepEqual([toolAt(s).x,toolAt(s).y],[319,104]);
  assert.match(encounterClue(s,atBench),/脚边/);
  const away={x:170,y:224,face:'down'};
  const saved=structuredClone(engine.serialize());
  assert.match(encounterClue(s,away),/往东北/);
  assert.match(encounterClue(saved.state,away),/往东北/);
  await engine.deserialize(saved);

  const restored=engine.state;
  const objects=getRanchHotspots(restored);
  assert.deepEqual([toolAt(restored).x,toolAt(restored).y],[319,104]);
  for(const padding of [0,6]){
    const pick=(x,y)=>pointerTarget(objects,{x,y},{padding});
    for(const [x,y] of [[313,105],[319,102],[325,99]]){
      assert.equal(resolveInteraction(restored,pick(x,y)),'take screwdriver');
    }
    assert.equal(pick(318,92)?.id,'assembly_room:bench');
    assert.equal(pick(333,114),undefined);
  }
  assert.equal(restored.turns,saved.state.turns);
  assert.equal(restored.score,saved.state.score);
  await engine.processInput('take screwdriver');
  assert.ok(restored.carrying(tool));
  assert.equal(restored.turns,saved.state.turns+1);
  assert.equal(restored.score,saved.state.score+1);
  assert.doesNotMatch(encounterClue(restored,away),/螺丝刀|脚边/);
  assert.equal(toolAt(restored),undefined);

  const carried=snapshot(restored,away);
  await engine.processInput('drop screwdriver');
  rememberIndoorDrops(carried,restored,scene);
  assert.match(encounterClue(restored,away),/脚边/);
  assert.match(encounterClue(restored,atBench),/往西南/);
  assert.notDeepEqual([toolAt(restored).x,toolAt(restored).y],[319,104]);
  await engine.processInput('take screwdriver');
  assert.equal(restored.score,saved.state.score+1);
});

test('旧存档也只指出真实物位：无脚点沿用既有地面布局，纸上、袋中与邻室的工具不在地板',()=>{
  const s=new GameState();
  s.chapter='ranch';
  s.room=room;
  s.setFlag('ranch_snake_gone');
  s.setFlag('assembly_paper_lifted');
  s.placeItem(tool,room);
  const target=toolAt(s);
  assert.ok(target);
  assert.match(encounterClue(s,target),/脚边/);
  assert.match(encounterClue(s.serialize(),target),/脚边/);
  for(const loc of ['assembly_paper','inventory','pocket','closet']){
    s.placeItem(tool,loc);
    assert.doesNotMatch(encounterClue(s,target),/螺丝刀|脚边|桌脚/);
    assert.equal(toolAt(s),undefined);
  }
});
