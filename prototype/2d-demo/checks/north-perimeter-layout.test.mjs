import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {yardLensMotion} from '../ranch-yard-layout.js';
import {SCENES} from '../scene-manifest.js';
import {findPath,isBlocked} from '../world.js';

const subjects={
  back_yard:[['path',[175,205],14]],
  ne_ranch:[['road',[98,81],9],['wall',[157,121],4],['house',[95,187],3],['reservoir',[322,180],1]],
};
function stateIn(room){
  const s=new GameState();s.chapter='ranch';s.room=room;s.wear('binoculars');return s;
}
const pick=(spots,[x,y])=>pointerTarget(spots,{x,y},{padding:5});
function checkSubject(s,spot,noun,focus,p){
  assert.equal(nearbyTarget(getHotspots(s,{heldItem:'binoculars'}),spot).id,spot.id);
  const command=keyboardInteraction(s,spot,{heldItem:'binoculars'}).command;
  assert.equal(command,'look at '+noun+' through binoculars');
  const before={...s.serialize(),visual:{effects:true,player:{x:spot.x,y:spot.y}}};
  const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:focus}};
  const m=yardLensMotion(before,after,command);
  assert.equal(m.plateURL,SCENES[s.room].background.image);
  const [cx,cy]=m.focusAt;
  assert.ok(Math.hypot(cx-p[0],cy-p[1])<30,'镜头应包含点选的实物');
  const initial=m.zoom-.4;
  assert.ok(cx-146/initial>=0&&cx+146/initial<=480&&cy-94/initial>=0&&cy+88/initial<=288);
  assert.equal(yardLensMotion({...before,counters:after.counters},after,command).still,true);
  assert.ok(!isBlocked(SCENES[s.room],spot.x,spot.y));
  for(const a of Object.values(SCENES[s.room].sourceArrivals))assert.ok(findPath(SCENES[s.room],a,spot)?.length);
  return m;
}
for(const [room,items] of Object.entries(subjects)){
  test(room+' 的新观察点贴合实物，留出路心并可从所有来路到达',()=>{
    const s=stateIn(room),bare=getHotspots(s),held=getHotspots(s,{heldItem:'binoculars'});
    for(const [noun,p,focus] of items){
      const spot=pick(held,p),normal=pick(bare,p);
      assert.equal(spot.id,normal.id);
      assert.equal(keyboardInteraction(s,normal).command,'examine '+noun);
      checkSubject(s,spot,noun,focus,p);
    }
    const lane=room==='back_yard'?[[236,222],[236,110]]:[[98,92],[249,193],[421,97]];
    for(const p of lane)assert.equal(pick(held,p),undefined);
    assert.ok(!held.some(o=>o.id===room+':mountains'));
  });
}
test('西北铁门镜头随原图门叶开合，门把和通口各自保留',()=>{
  const s=stateIn('nw_ranch');
  for(const open of [false,true]){
    if(open)s.setFlag('back_yard_iron_gate_open');
    const held=getHotspots(s,{heldItem:'binoculars'}),p=open?[254,126]:[229,122];
    const spot=pick(held,p);
    assert.equal(spot.id,'nw_ranch:iron-gate:inspection');
    assert.equal(pick(getHotspots(s),p).actions[0].command,'examine iron gate');
    const m=checkSubject(s,spot,'gate',21,p);
    assert.deepEqual(m.overlays,open?['./assets/ranch-nw_ranch-gate-open-v1.png']:[]);
    assert.equal(pick(held,open?[253,136]:[227,134]).actions[0].command,open?'close iron gate':'open iron gate');
    if(open)assert.equal(pick(held,[229,122]).actions[0].command,'se');
  }
});

test('东北角接续上一回合的有效观察仍能举镜，拒绝本身不显示镜头',()=>{
  const s=stateIn('ne_ranch');
  s.setFlag('ne_ranch_unseen_gate');
  const before={...s.serialize(),visual:{effects:true,player:{x:101,y:89}}};
  const after={...before,flags:[],counters:{binoculars_shore_target:9}};
  assert.equal(yardLensMotion(before,before,'look at gate through binoculars'),null);
  assert.equal(yardLensMotion(before,after,'look at road through binoculars').target,'road');
  assert.equal(yardLensMotion(after,after,'look at road through binoculars'),null);
});
