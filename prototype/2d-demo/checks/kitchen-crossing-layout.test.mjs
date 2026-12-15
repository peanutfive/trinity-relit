import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';
import {yardLensMotion} from '../ranch-yard-layout.js';

const cases={
  kitchen:[
    [[159,248],'examine floor','floor',24],
    [[107,45],'examine stove pipes','stove pipes',26],
    [[42,150],'examine outer door','outer door',25],
  ],
  nw_room:[[[309,237],'examine floor','floor',24]],
  hallway:[
    [[260,223],'examine floor','floor',24],
    [[138,142],'examine stairs','stairway',27],
    [[318,136],'examine outer door','outer door',25],
  ],
  icehouse:[
    [[253,220],'examine floor','floor',24],
    [[440,70],'look up','stairway',27],
    [[232,57],'touch wall','wall',28],
  ],
};
const pick=(spots,[x,y])=>pointerTarget(spots,{x,y},{padding:5});
function stateIn(room){
  const state=new GameState();state.chapter='ranch';state.room=room;state.wear('binoculars');return state;
}
function lens(s,spot,noun,focus){
  const command='look at '+noun+' through binoculars';
  assert.equal(keyboardInteraction(s,spot,{heldItem:'binoculars'}).command,command);
  const before={...s.serialize(),visual:{player:{x:spot.x,y:spot.y},effects:true}};
  const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:focus}};
  const motion=yardLensMotion(before,after,command);
  assert.equal(motion?.plateURL,SCENES[s.room].background.image);
  assert.ok(yardLensMotion({...before,counters:after.counters},after,command).still);
  const [cx,cy]=motion.focusAt,scale=motion.zoom-.4;
  assert.ok(cx-146/scale>=0&&cx+146/scale<=480&&cy-94/scale>=0&&cy+88/scale<=288);
  return motion;
}
for(const [room,subjects] of Object.entries(cases)){
  test(room+' 现有观察、通行和举镜互不遮挡，收镜后复原',()=>{
    const s=stateIn(room),scene=SCENES[room];
    for(const [p,bareCommand,noun,focus] of subjects){
      const bare=getHotspots(s),old=pick(bare,p),held=getHotspots(s,{heldItem:'binoculars'}),o=pick(held,p);
      assert.equal(keyboardInteraction(s,old).command,bareCommand);
      assert.equal(o.id,old.id);
      assert.equal(nearbyTarget(held,o).id,o.id);
      lens(s,o,noun,focus);
      assert.equal(keyboardInteraction(s,pick(getHotspots(s),p)).command,bareCommand);
      assert.ok(!isBlocked(scene,o.x,o.y));
      for(const start of Object.values(scene.sourceArrivals))assert.ok(findPath(scene,start,o)?.length);
    }
    const spots=getHotspots(s,{heldItem:'binoculars'});
    assert.equal(pick(spots,[236,157]),undefined);
    if(room==='icehouse')assert.equal(pick(spots,[375,130]).actions[0].command,'e');
    if(room==='hallway')assert.equal(pick(spots,[107,173]).actions[0].command,'w');
  });
}
test('外门在厅内和厨房共用焦距与开合状态，从各自一面观察',()=>{
  for(const [room,point,opening,dir,overlay] of [
    ['hallway',[307,133],[319,153],'e','ranch-hallway-door-open'],
    ['kitchen',[50,143],[39,168],'w','ranch-kitchen-door-open'],
  ]){
    const s=stateIn(room);s.setFlag('hallway_outer_door_open');
    const held=getHotspots(s,{heldItem:'binoculars'}),m=lens(s,pick(held,point),'outer door',25);
    assert.deepEqual(m.overlays,['./assets/'+overlay+'-v1.png']);
    assert.equal(pick(held,opening).actions[0].command,dir);
  }
});
