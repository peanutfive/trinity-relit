import assert from 'node:assert/strict';
import test from 'node:test';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {createNavigationSceneCache} from '../navigation-scene.js';
import {ranchDoors} from '../ranch-actions.js';
import {drawRanchDoorDetail,ranchDoorObservationChoices,ranchDoorDetailNoun} from '../ranch-door-inspection.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';

const faces = [
  ['hallway','outer door',[318,138],[307,133],[321,163],[307,153]],
  ['kitchen','outer door',[41,150],[51,146],[42,172],[52,168]],
  ['spare_room','screen door',[51,129],[63,134],[51,153],[63,150]],
  ['back_yard','screen door',[408,122],[395,124],[410,145],[395,145]],
  ['back_yard','iron gate',[90,32],[120,39],[87,50],[121,54]],
  ['nw_ranch','iron gate',[231,121],[254,129],[230,133],[253,140]],
];
function stateAt(room) {
  const state = new GameState();
  state.room=room; state.chapter='ranch';
  return state;
}

test('六个门面的上部供观察，门把和门洞分别开合与通行，两侧键鼠及触屏一致',()=>{
  const nav=createNavigationSceneCache();
  for(const [room,noun,closedEye,openEye,closedHandle,openHandle] of faces){
    const state=stateAt(room), scene=SCENES[room], doors=ranchDoors(scene);
    const door=doors.find(d=>d.noun===noun);
    for(const open of [false,true]){
      if(open)state.setFlag(door.flag);
      const objects=getHotspots(state);
      const walkable=nav(scene,doors.flatMap(d=>state.hasFlag(d.flag)?d.openObstacles||[]:d.closedObstacles||[]));
      for(const [id,point,action] of [
        [door.id+':inspection',open?openEye:closedEye,'examine '+noun],
        [door.id,open?openHandle:closedHandle,(open?'close ':'open ')+noun],
      ]){
        const p={x:point[0],y:point[1]};
        const obj=pointerTarget(objects,p);
        assert.equal(obj?.id,id,room+' '+point);
        assert.equal(pointerTarget(objects,p,{padding:8})?.id,id);
        assert.equal(nearbyTarget(objects,{x:obj.x,y:obj.y,face:'up'}).id,obj.id);
        assert.equal(keyboardInteraction(state,obj).command,action);
        assert.equal(isBlocked(walkable,obj.x,obj.y),false);
        assert.ok(findPath(walkable,scene.spawn,obj).length);
      }
      assert.equal(Boolean(objects.find(o=>o.id===door.id+':opening')),open);
      assert.equal(ranchDoorDetailNoun(state,'examine '+noun),noun);
      assert.equal(ranchDoorDetailNoun(state,'look through '+noun),noun);
      assert.equal(ranchDoorDetailNoun(state,'listen to '+noun),null);
      assert.deepEqual(ranchDoorObservationChoices(state,'examine '+noun).map(a=>a.command),
        ['look through '+noun,'listen to '+noun,...(['outer door','screen door'].includes(noun)?['knock on '+noun]:[])]);
    }
  }
  assert.deepEqual(ranchDoorObservationChoices(stateAt('sw_ranch'),'examine iron gate'),[]);
});

test('后院的北、西围墙可点，中央土路无触点，围墙的攀爬与探看只在检查后出现',()=>{
  const state=stateAt('back_yard'), objects=getHotspots(state);
  for(const [x,y,id] of [[237,29,'stone-wall'],[20,162,'west-wall']]){
    const o=pointerTarget(objects,{x,y});
    assert.equal(o?.id,'back_yard:'+id);
    assert.ok(Math.hypot(x-o.x,y-o.y)<40);
    assert.equal(keyboardInteraction(state,o).command,'examine stone wall');
    assert.equal(nearbyTarget(objects,{x:o.x,y:o.y,face:'up'}).id,o.id);
    assert.ok(findPath(SCENES.back_yard,SCENES.back_yard.spawn,o).length);
  }
  assert.equal(pointerTarget(objects,{x:236,y:110}),undefined);
  assert.deepEqual(ranchDoorObservationChoices(state,'examine stone wall').map(a=>a.command),
    ['look over stone wall','climb stone wall']);
});

test('每个门面放大同房原画，开门叠用真实门页，读档保留开合且不闪出关门图',()=>{
  for(const [room,noun] of faces){
    const state=stateAt(room),scene=SCENES[room],door=ranchDoors(scene).find(d=>d.noun===noun);
    for(const open of [false,true]){
      if(open)state.setFlag(door.flag);
      const plain=state.serialize();
      for(const portrait of [false,true]){
        const calls=[];
        const ctx={save(){},restore(){},fillRect(){},strokeRect(){},drawImage(...args){calls.push(args);}};
        const load=url=>({url,naturalWidth:1440,naturalHeight:864});
        assert.equal(drawRanchDoorDetail(ctx,load,plain,noun,portrait),true);
        assert.equal(calls.length,open?2:1);
        assert.equal(calls[0][0].url,scene.background.image);
        assert.equal(calls[0][8],portrait?157:123);
        if(room==='hallway')assert.ok(calls[0][5]>340,'门的近景不盖住主角');
        if(open){
          assert.equal(calls[1][0].url,'./assets/'+door.openOverlay+'-v1.png');
          assert.deepEqual(calls[0].slice(1),calls[1].slice(1));
          assert.equal(drawRanchDoorDetail(ctx,url=>url===scene.background.image?load(url):null,plain,noun),false);
        }
      }
    }
  }
});
