import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {SCENES} from '../scene-manifest.js';
import {crossingClue} from '../crossing-clues.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {cycleGardenTarget} from '../garden-interaction.js';
import {canSelectNearby,dialFocus,wabeClue} from '../wabe-exploration.js';
import {beginBarrowTurn,pointedKeyBow,stepAside} from '../barrow-art.js';
import {cageDetailLatch} from '../cottage-cage-layout.js';
import {towerClue} from '../tower-watch.js';

async function visit(room){
  const engine=createPrologueSession();
  await engine.transitionChapter({to:'wabe',roomCandidates:[room]});
  return engine.state;
}

test('古墓的孔和钥匙是同一个操作点，点孔不会误拔钥匙',async()=>{
  const s=await visit('barrow');
  s.take('splinter');s.take('key_barrow');
  const seen=new Set(['barrow:keyhole']);
  const socket=pointerTarget(getHotspots(s),{x:277,y:71});
  assert.equal(socket.kind,'ug_hole');
  assert.equal(keyboardInteraction(s,socket,{observed:seen,heldItem:'key_barrow'}).command,'put key in hole');
  s.moveItem('key_barrow','barrow_keyhole');
  const objects=getHotspots(s);
  assert.ok(!objects.some(o=>o.kind==='ug_hole'));
  for(const point of [{x:277,y:71},{x:285,y:72},{x:292,y:62}]){
    const key=pointerTarget(objects,point,{padding:10});
    const observed=new Set(seen);
    assert.equal(keyboardInteraction(s,key,{observed}).command,'examine key');
    observed.add(key.id);
    const turn=keyboardInteraction(s,key,{observed});
    assert.equal(turn.command,'turn key');
    assert.match(turn.hint,/转动/);
  }
  assert.match(wabeClue(s,seen),/钥匙柄/);
  assert.ok(pointedKeyBow(s,{x:264,y:42}));
  s.setFlag('barrow_open_slope');
  assert.ok(pointedKeyBow(s,{x:264,y:94}));
  assert.match(wabeClue(s,seen),/冷气/);
  assert.equal(s.itemAt('key_barrow'),'barrow_keyhole');
});

test('开坡起跳落在北沿，关闭动效和恢复存档时不重播',()=>{
  const state={},player={x:269,y:139};
  beginBarrowTurn(state,1,player);
  assert.equal(player.y,123);
  assert.equal(player.y+stepAside(state,1.2).offsetY,139);
  assert.ok(stepAside(state,1.6).offsetX>0);
  assert.equal(stepAside(state,0),null);
  assert.equal(stepAside({},1.6),null);
  assert.equal(stepAside(state,2),null);
});

test('地下回来时纳骨堂、冰穴和小屋的提示跟随手边线索',async()=>{
  const s=await visit('ossuary');
  s.setFlag('ossuary_door_spent');s.take('lantern');
  const clue=()=>wabeClue(s,new Set());
  assert.match(clue(),/开关/);
  s.setFlag('lantern_on');s.placeItem('key_barrow','ossuary_fingers');
  assert.match(clue(),/白骨/);
  s.setFlag('ossuary_bones_searched');
  assert.match(clue(),/指节/);
  s.take('key_barrow');assert.match(clue(),/隧道/);
  s.room='ice_cavern';s.setFlag('barrow_used_slope');
  assert.match(clue(),/左.*水声/);
  s.room='cottage';s.placeItem('cage','cottage');s.toPocket('skink');
  assert.match(clue(),/笼条/);
  s.take('skink');assert.match(clue(),/挣扎/);
  s.destroy('skink');assert.match(clue(),/地图/);
});

test('小屋内笼身和笼门可分别选中，打开后笼门移到左边',async()=>{
  const s=await visit('cottage');
  s.placeItem('cage','cottage');
  assert.ok(canSelectNearby(s));
  for(const open of [false,true]){
    if(open)s.setFlag('cottage_cage_open');
    const objects=getHotspots(s);
    const cage=pointerTarget(objects,{x:321,y:37},{padding:10});
    const door=pointerTarget(objects,{x:open?310:321,y:48},{padding:10});
    assert.equal(cage.id,'cottage:cage');assert.equal(door.id,'cottage:cage-door');
    assert.equal(cycleGardenTarget(objects,{x:321,y:119},cage.id),door);
    assert.ok(dialFocus(door).focusPoint.every(Number.isFinite));
    assert.equal(keyboardInteraction(s,door).command,open?'close cage':'open cage');
    assert.ok(cageDetailLatch(s,{x:open?213:239,y:95}));
    assert.ok(!cageDetailLatch(s,{x:240,y:48}));
  }
});

test('手持鸟笼时 F 能取出口袋里的石龙子，真正握住才可放笼',async()=>{
  const s=await visit('cottage');
  s.take('cage');s.toPocket('skink');
  const heldItem='skink',intent=target=>keyboardInteraction(s,target,{heldItem});
  assert.equal(intent(null).command,'take skink');
  assert.match(intent({kind:'cauldron_rim'}).hint,/口袋/);
  s.take('skink');
  assert.equal(intent({kind:'skink_hand'}).command,'put skink in cage');
  assert.equal(intent({kind:'cauldron_rim'}).command,'put skink in cauldron');
});

test('冻原平台过门前记录区分移动影尖的两拍和离台后关门，不接受已消失的园门与旧地面档',async()=>{
  for(const [phase,descend] of [[5,false],[5,true],[6,false]]){
    const e=createPrologueSession();
    await e.transitionChapter({to:'wabe',roomCandidates:['herb_garden']});
    const save=()=>{
      const room=e.state.room,[x,y]=SCENES[room].spawn;
      return makeVisualSave(e,{room,x,y,face:'up'});
    };
    const s=e.state;
    s.setCnt('vertex_shadow_tick',8*13+phase);s.setFlag('vertex_lever_up');
    assert.match(wabeClue(s,new Set()),/移动/);
    const departure=save();
    await e.processInput('enter white door');
    assert.equal(s.room,'platform');
    const ladder=pointerTarget(getHotspots(s),{x:174,y:230});
    const down=keyboardInteraction(s,ladder);
    assert.equal(down.command,'d');assert.match(down.hint,/爬下/);
    if(phase===5){
      assert.match(crossingClue(s),/栏杆/);
      if(descend){
        await e.processInput(down.command);
        assert.match(crossingClue(s),/东北/);
        await e.processInput('u');
      }else await e.processInput('wait');
    }
    assert.match(crossingClue(s),descend?/关上/:/看不见/);
    const packet={...save(),portalDeparture:departure};
    assert.deepEqual(parseVisualSave(packet).portalDeparture,departure);
    for(const flag of ['herb_door_spent','tundra_legacy_ground']){
      const edited=structuredClone(packet);
      edited.portalDeparture.engine.state.flags.push(flag);
      assert.throws(()=>parseVisualSave(edited),/白门/);
    }
    await e.deserialize(departure.engine);
    assert.equal(e.state.cnt('vertex_shadow_tick'),8*13+phase);
    assert.equal(e.state.turns,departure.engine.state.turns);
  }
});

test('小岛向棚屋的重试只接受正常渡河、影尖对正且本次穿门的快照',async()=>{
  const e=createPrologueSession();
  await e.transitionChapter({to:'islet',roomCandidates:['islet']});
  const s=e.state;
  s.setFlag('river_ferry_crossed');s.clearFlag('legacy_islet_crater');
  s.setCnt('vertex_shadow_tick',161);s.clearFlag('vertex_lever_up');
  const save=()=>{
    const room=s.room,[x,y]=SCENES[room].spawn;
    return makeVisualSave(e,{room,x,y,face:'up'});
  };
  const departure=save();
  await e.processInput('enter door');
  assert.equal(s.room,'shack');
  assert.match(towerClue(s),/听一会儿/);
  const packet={...save(),portalDeparture:departure};
  assert.deepEqual(parseVisualSave(packet).portalDeparture,departure);
  for(const edit of [
    origin=>origin.flags.push('legacy_islet_crater'),
    origin=>origin.flags=origin.flags.filter(f=>f!=='river_ferry_crossed'),
    origin=>origin.counters.vertex_shadow_tick=160,
    (_,current)=>current.flags=current.flags.filter(f=>f!=='river_ferry_crossed'),
    (_,current)=>current.flags=current.flags.filter(f=>f!=='islet_done')
  ]){
    const altered=structuredClone(packet);
    edit(altered.portalDeparture.engine.state,altered.engine.state);
    assert.throws(()=>parseVisualSave(altered),/白门/);
  }
  for(let i=0;i<6;i++)await e.processInput('wait');
  assert.match(towerClue(s),/马达声/);
});
