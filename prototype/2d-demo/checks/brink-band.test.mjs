import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {woodShadow} from '../wood-shadow.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {activeSceneLayout} from '../scene-manifest.js';
import {findPath} from '../world.js';

const brink='chasms_brink',cliff='under_cliff';
const tick=s=>s.cnt('vertex_shadow_tick');
const band=s=>getHotspots(s).find(o=>o.id===s.room+':shadow');

async function nearBank(flip){
  const lines=[];
  const game=createPrologueSession({ui:{text:t=>lines.push(t),system:t=>lines.push(t),
    location(){},inventory(){},userInput(){}}});
  async function input(command){
    lines.length=0;
    await game.processInput(command);
    return lines.join('\n');
  }
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  if(flip)for(const cmd of 's se w n u s d e nw n'.split(' '))await input(cmd);
  await input(flip?'ne':'nw');
  assert.equal(game.state.room,'north_bog');
  game.state.setCnt('vertex_shadow_tick',70);
  await input('follow shadow');
  assert.equal(game.state.room,brink);
  assert.equal(tick(game.state),71);
  return {game,input};
}

test('近岸第96刻横追到崖下后可以接着追到坑沿；第104刻起循影碰壁，主动走斜路仍到荒野',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await nearBank(flip);
    const s=game.state,start=s.turns,score=s.score;
    for(const cmd of ['examine tip','examine point','follow tip'])await input(cmd);
    assert.equal(s.turns,start);
    assert.match(await input('examine shadow'),flip?/向西/:/向东/);
    s.setCnt('vertex_shadow_tick',96);
    await input('follow shadow');
    assert.equal(s.room,cliff);
    assert.equal(tick(s),97);
    const saved=game.serialize();
    for(const at of [97,103,104,120,122]){
      await game.deserialize(structuredClone(saved));
      const r=game.state;
      r.setCnt('vertex_shadow_tick',at);
      const before=r.turns,checkpoint=game.serialize();
      const reply=await input('follow shadow');
      assert.equal(r.turns,before+1);
      assert.equal(tick(r),at+1);
      assert.equal(r.score,score);
      if(at<=103){
        assert.equal(r.room,'craters_edge');
      }else{
        assert.match(reply,flip?/西南[\s\S]*(崖|壁)/:/东南[\s\S]*(崖|壁)/);
        assert.equal(r.room,cliff);
        await game.deserialize(structuredClone(checkpoint));
        await input(flip?'sw':'se');
        assert.equal(game.state.room,'moor');
        assert.equal(tick(game.state),at+1);
      }
    }
  }
});

test('同刻近岸有横影，对岸有影尖；架桥后循影仍往断崖下，南北两次过桥按各自位置结算',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await nearBank(flip),s=game.state;
    s.setCnt('vertex_shadow_tick',83);
    s.clearFlag('vertex_lever_up');
    const start=s.turns;
    assert.match(await input('follow shadow'),/不动/);
    assert.equal(s.room,brink);
    assert.equal(s.turns,start+1);
    await input('n');
    assert.equal(s.room,brink);
    // The axe is the only fixture for this branch. Both tree actions, the bridge
    // crossing, and the horizontal route use the same public inputs as play.
    s.take('axe');
    await input('cut oak with axe');
    await input('push oak north');
    assert.ok(band(s));
    await input('n');
    assert.equal(s.room,'wabe_mesa');
    assert.equal(woodShadow(s),null);
    assert.match(await input('examine shadow'),/影尖|影子的尖端|tip|point/i);
    for(const [at,visible] of [[77,false],[78,true],[90,true],[91,false]]){
      s.setCnt('vertex_shadow_tick',at);
      assert.equal(/三角形的影子/.test(await input('look')),visible,'台地第'+at+'刻');
      assert.equal(woodShadow(s),null);
    }
    s.setCnt('vertex_shadow_tick',83);
    await input('s');
    assert.equal(s.room,brink);
    assert.equal(tick(s),83);
    assert.match(await input('examine shadow'),/不动|静静/);
    const before=s.turns;
    await input('examine tip');
    assert.equal(s.turns,before);
    s.setFlag('vertex_lever_up');
    await input('follow shadow');
    assert.equal(s.room,cliff);
    assert.equal(tick(s),84);
    assert.equal(band(s),undefined);
  }
});

test('候影按地域的转向和离场打断，头顶泡与影同拍时先报泡，离开近岸后不会误报泡',async()=>{
  const {game,input}=await nearBank(false),s=game.state;
  for(const stop of [76,81,86,91,94,96]){
    let reply='';
    while(tick(s)<stop){
      const at=tick(s);
      reply=await input('wait');
      assert.ok(tick(s)>at && tick(s)<=Math.min(at+4,stop));
      if(tick(s)<Math.min(at+4,stop))assert.match(reply,/肥皂泡/);
    }
    assert.match(reply,/影子/);
    if(reply.includes('肥皂泡'))assert.match(reply,/肥皂泡[\s\S]*影子/);
  }
  const last=game.serialize();
  assert.match(await input('wait'),/影子[\s\S]*消失/);
  assert.equal(tick(s),97);
  assert.equal(band(s),undefined);
  await game.deserialize(structuredClone(last));
  await input('follow shadow');
  const r=game.state;
  assert.equal(r.room,cliff);
  for(const stop of [101,102,106,107,111,112,116,117,120,122,123]){
    const reply=await input('wait');
    assert.equal(tick(r),stop);
    assert.doesNotMatch(reply,/肥皂泡/);
  }
  assert.equal(band(r),undefined);
  const turns=r.turns;
  await input('examine shadow');
  assert.equal(r.turns,turns);
});

test('近岸和崖下的影点在两面均可走近，橡树与蜂巢可单独点选',async()=>{
  for(const flip of [false,true]){
    const {game,input}=await nearBank(flip),s=game.state;
    for(const [room,first,last] of [[brink,71,96],[cliff,97,122]]){
      if(room===cliff){s.setCnt('vertex_shadow_tick',96);await input('follow shadow');}
      assert.equal(s.room,room);
      const scene=activeSceneLayout(room,s);
      for(let phase=first-1;phase<=last+1;phase++){
        s.setCnt('vertex_shadow_tick',phase);
        const spots=getHotspots(s),target=band(s),inRange=phase>=first&&phase<=last;
        assert.equal(Boolean(target),inRange);
        assert.equal(Boolean(woodShadow(s)),inRange);
        if(!target)continue;
        const heading=room===cliff && phase>=104?(flip?'sw':'se'):(flip?'w':'e');
        assert.equal(woodShadow(s).bearing,heading);
        assert.equal(target.actions[0].command,'examine shadow');
        assert.ok(findPath(scene,scene.spawn,target).length,room+' '+phase);
        assert.equal(pointerTarget(spots,target,{padding:10})?.id,target.id,room+' '+phase);
        assert.equal(nearbyTarget(spots,{x:target.x,y:target.y,face:'up'})?.id,target.id,room+' '+phase);
        const other=spots.find(o=>o.id===(room===brink?'chasms_brink:oak':'under_cliff:hive'));
        const {x,y}=other.pointerShape;
        assert.equal(pointerTarget(spots,{x,y},{padding:10})?.id,other.id);
      }
    }
  }
});
