import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {yardLensMotion} from '../ranch-yard-layout.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';

const pick=(spots,[x,y])=>pointerTarget(spots,{x,y},{padding:5});
function stateIn(room){
  const s=new GameState();s.chapter='ranch';s.room=room;return s;
}
function checkReach(state,spots,point,command,heldItem=null){
  const spot=pick(spots,point),scene=SCENES[state.room];
  assert.equal(spot?.actions[0].command,command);
  assert.equal(nearbyTarget(spots,spot)?.id,spot.id);
  assert.equal(keyboardInteraction(state,spot,{heldItem}).command,command);
  for(const start of Object.values(scene.sourceArrivals))assert.ok(findPath(scene,start,spot)?.length);
  return spot;
}

test('西北房的旧木板与厨房门框可分别靠近，中央门槛留作通行',()=>{
  const s=stateIn('nw_room'),spots=getHotspots(s);
  checkReach(s,spots,[309,237],'examine floor');
  checkReach(s,spots,[200,252],'examine kitchen');
  for(const point of [[228,252],[232,55],[426,143],[238,156]])assert.equal(pick(spots,point),undefined);
});

test('后院房屋、两面墙、走廊及随门开合的镜头各自对应实物，举镜时仍可通行和操作门把',()=>{
  const s=stateIn('back_yard');s.wear('binoculars');
  for(const open of [false,true]){
    if(open){s.setFlag('back_yard_iron_gate_open');s.setFlag('back_yard_screen_door_open');}
    const bare=getHotspots(s),held=getHotspots(s,{heldItem:'binoculars'});
    for(const [target,point,bareNoun,focus,expectedCenter] of [
      ['house',[433,84],'house',3,[413,39]],
      ['hallway',[312,232],'hallway',20,[302,220]],
      ['wall',[237,29],'stone wall',4,[237,30]],
      ['wall',[20,162],'stone wall',4,[40,102]],
      ['gate',open?[121,38]:[90,31],'iron gate',21,open?[120.5,50.5]:[90,44.25]],
      ['screen door',open?[395,125]:[408,122],'screen door',22,open?[394.5,140.75]:[408,141.25]],
    ]){
      const plainSpot=checkReach(s,bare,point,'examine '+bareNoun);
      const command='look at '+target+' through binoculars';
      const spot=checkReach(s,held,point,command,'binoculars');
      assert.equal(spot.id,plainSpot.id);
      assert.equal(held.filter(other=>other.id===spot.id).length,1);
      const before={...s.serialize(),visual:{effects:true,player:{x:spot.x,y:spot.y}}};
      const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:focus}};
      const lens=yardLensMotion(before,after,command);
      assert.deepEqual(lens.focusAt,expectedCenter);
      assert.equal(lens.plateURL,SCENES.back_yard.background.image);
      assert.deepEqual(lens.overlays,open?[
        './assets/ranch-back_yard-gate-open-v1.png','./assets/ranch-back_yard-screen-open-v1.png',
      ]:[]);
      assert.equal(lens.still,false);
      assert.equal(yardLensMotion({...before,counters:after.counters},after,command).still,true);
    }
    assert.equal(pick(held,[236,222]),undefined);
    if(open){
      assert.equal(pick(held,[121,59]).actions[0].command,'close iron gate');
      assert.equal(pick(held,[90,50]).actions[0].command,'nw');
      assert.equal(pick(held,[395,141]).actions[0].command,'close screen door');
      assert.equal(pick(held,[409,143]).actions[0].command,'e');
    }
  }
});

test('备用房的纱门上沿、把手和门洞独立选择；开门后镜头跟随门扇',()=>{
  const s=stateIn('spare_room');s.take('binoculars');
  for(const open of [false,true]){
    if(open)s.setFlag('back_yard_screen_door_open');
    const bare=getHotspots(s),held=getHotspots(s,{heldItem:'binoculars'});
    const edge=open?[63,134]:[51,129],handle=open?[63,150]:[51,153];
    const cmd='look at screen door through binoculars';
    const view=checkReach(s,held,edge,cmd,'binoculars');
    const knob=checkReach(s,held,handle,open?'close screen door':'open screen door','binoculars');
    assert.notEqual(view.label,knob.label);
    assert.equal(checkReach(s,bare,edge,'examine screen door').id,view.id);
    if(open)assert.equal(pick(held,[49,146]).actions[0].command,'w');
    const before={...s.serialize(),visual:{player:{x:view.x,y:view.y},effects:true}};
    const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:22}};
    const lens=yardLensMotion(before,after,cmd);
    assert.deepEqual(lens.focusAt,open?[63.5,149.75]:[51.25,148.25]);
    assert.deepEqual(lens.overlays,open?['./assets/ranch-spare_room-screen-open-v1.png']:[]);
    assert.equal(yardLensMotion({...before,counters:after.counters},after,cmd).still,true);
  }
});
