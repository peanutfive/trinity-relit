import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {findPath,isBlocked} from '../world.js';
import {SCENES} from '../scene-manifest.js';
import {yardLensMotion} from '../ranch-yard-layout.js';
import {rememberCompanionDrops} from '../roadrunner-layout.js';

function ranch(room){
  const s=new GameState();s.chapter='ranch';s.room=room;return s;
}
test('可以从路面靠近各处景物；键盘和触屏观察同一对象，举镜时朝向画中的目标',()=>{
  for(const [room,points] of [
    ['front_yard',{house:[28,86],wall:[145,210],water:[403,125],reservoir:[336,145]}],
    ['front_deck',{house:[25,115],wall:[344,77]}],
    ['nw_ranch',{house:[355,205],wall:[336,118],road:[72,59]}],
  ]){
    const s=ranch(room),scene=SCENES[room];
    s.take('binoculars');
    for(const [id,[x,y]] of Object.entries(points)){
      for(const heldItem of [null,'binoculars']){
        const objects=getHotspots(s,{heldItem});
        const target=pointerTarget(objects,{x,y});
        assert.equal(target?.id,room+':'+id);
        assert.ok(!isBlocked(scene,target.x,target.y) && findPath(scene,scene.spawn,target).length);
        assert.equal(nearbyTarget(objects,{...target,face:'up'}).id,target.id);
        const command=keyboardInteraction(s,target,{heldItem}).command;
        assert.equal(command,heldItem?'look at '+id+' through binoculars':'examine '+id);
        const before={...s.serialize(),visual:{player:{x:target.x,y:target.y},effects:false}};
        const motion=yardLensMotion(before,{...before,turns:before.turns+1},command);
        if(heldItem)assert.ok(motion.still && motion.plateURL===scene.background.image);
        else assert.equal(motion,null);
      }
    }
  }
});

test('右门板顶的字迹、门把和通口独立，开门后字迹跟着门扇移动',()=>{
  const s=ranch('front_deck');
  for(const open of [false,true]){
    if(open)s.setFlag('front_deck_right_door_open');
    const objects=getHotspots(s);
    const pick=(x,y)=>pointerTarget(objects,{x,y})?.id;
    const target=objects.find(o=>o.id==='front_deck:writing');
    assert.equal(pick(open?109:101,open?53:57),target.id);
    assert.equal(pick(open?109:101,72),'front_deck:right-door');
    assert.equal(nearbyTarget(objects,{...target,face:'left'}).id,target.id);
    if(open)assert.equal(pick(101,70),'front_deck:right-door:opening');
  }
});

test('走鹃交换时，松开的物品落在玩家脚边，可点选，且读档保留落点',()=>{
  for(const id of ['ruby','credit_card','dead_lemming']){
    const state=ranch('front_deck'),scene=SCENES.front_deck;
    const player={x:155,y:128,face:'down'};
    state.placeItem(id,'roadrunner_beak');
    const before={itemLoc:{...state.itemLoc},visual:{player,hotspots:[]}};
    state.placeItem(id,state.room);
    rememberCompanionDrops(before,state,scene);
    for(const current of [state,GameState.deserialize(state.serialize())]){
      const objects=getHotspots(current),dropped=objects.find(o=>o.itemId===id);
      assert.ok(dropped && Math.hypot(dropped.x-player.x,dropped.y-player.y)<=40,id);
      assert.equal(isBlocked(scene,dropped.x,dropped.y),false);
      assert.equal(pointerTarget(objects,{x:dropped.x,y:dropped.y-2})?.itemId,id);
    }
  }
});
