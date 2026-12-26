import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {keyboardInteraction} from '../interaction-context.js';
import {nearbyTarget,pointerTarget} from '../interaction-targets.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';
import {yardLensMotion} from '../ranch-yard-layout.js';
import {drawRanchDoorDetail,ranchDoorDetailNoun,ranchDoorObservationChoices} from '../ranch-door-inspection.js';

const pick=(spots,[x,y])=>pointerTarget(spots,{x,y},{padding:5});
const leafFlag='front_deck_left_door_open';
const faces=[
  {room:'front_deck',noun:'left door',focus:7,closed:[74,171],open:[69,179],
    handle:[[74,191],[68,201]],opening:[79,186],exit:'sw',leaf:'ranch-front-deck-left-open'},
  {room:'se_room',noun:'front door',focus:23,closed:[442,140],open:[435,154],
    handle:[[444,161],[438,178]],opening:[438,142],exit:'e',leaf:'ranch-se_room-door-open'},
];
function roomState(room){
  const s=new GameState();s.room=room;s.chapter='ranch';s.wear('binoculars');return s;
}
function lensAt(s,spot,target,focus){
  const command='look at '+target+' through binoculars';
  assert.equal(keyboardInteraction(s,spot,{heldItem:'binoculars'}).command,command);
  const before={...s.serialize(),visual:{player:{x:spot.x,y:spot.y},effects:true}};
  const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:focus}};
  const m=yardLensMotion(before,after,command);
  assert.equal(m?.plateURL,SCENES[s.room].background.image);
  assert.equal(m.still,false);
  assert.equal(yardLensMotion({...before,counters:after.counters},after,command).still,true);
  return m;
}
for(const face of faces){
  test(face.room+' 的门顶可独立近看或举镜；门把和开启后的门洞分别响应',()=>{
    const s=roomState(face.room),cmd='examine '+face.noun;
    assert.equal(ranchDoorDetailNoun(s,cmd),face.noun);
    const expected=['look through '+face.noun,'listen to '+face.noun];
    if(face.room==='se_room')expected.push('knock on front door');
    const centers=[];
    for(const open of [false,true]){
      if(open)s.setFlag(leafFlag);
      const choices=ranchDoorObservationChoices(s,cmd);
      assert.deepEqual(choices.map(a=>a.command),open?expected:['open '+face.noun,...expected]);
      assert.equal(choices.some(a=>a.id==='room-push-door'),!open);
      const bare=getHotspots(s),held=getHotspots(s,{heldItem:'binoculars'}),point=open?face.open:face.closed;
      const spot=pick(bare,point),optic=pick(held,point);
      assert.equal(spot.actions[0].command,cmd);
      assert.equal(nearbyTarget(bare,spot).id,spot.id);
      assert.equal(spot.id,optic.id);
      assert.equal(nearbyTarget(held,optic).id,optic.id);
      for(const arrival of Object.values(SCENES[s.room].sourceArrivals))assert.ok(findPath(SCENES[s.room],arrival,spot)?.length);
      const m=lensAt(s,optic,face.noun,face.focus);
      centers.push(m.focusAt);
      assert.deepEqual(m.overlays,open?['./assets/'+face.leaf+'-v1.png']:[]);
      assert.equal(pick(held,face.handle[Number(open)]).actions[0].command,(open?'close ':'open ')+face.noun);
      if(open)assert.equal(pick(held,face.opening).actions[0].command,face.exit);
      for(const portrait of [false,true]){
        const sources=[],ctx={save(){},restore(){},fillRect(){},strokeRect(){},drawImage(img){sources.push(img.url);}};
        assert.ok(drawRanchDoorDetail(ctx,url=>({url,naturalWidth:1440,naturalHeight:864}),s,face.noun,portrait));
        assert.deepEqual(sources,[SCENES[s.room].background.image,...m.overlays]);
      }
    }
    assert.notDeepEqual(...centers);
  });
}
test('东南房地板可举镜，厨房门边可查看，厨房通口与室内过道仍可走',()=>{
  const s=roomState('se_room'),bare=getHotspots(s),held=getHotspots(s,{heldItem:'binoculars'});
  const floor=pick(bare,[155,246]),frame=pick(bare,[42,126]);
  assert.equal(keyboardInteraction(s,nearbyTarget(bare,floor)).command,'examine floor');
  assert.equal(keyboardInteraction(s,nearbyTarget(bare,frame)).command,'examine kitchen');
  assert.deepEqual(lensAt(s,pick(held,[155,246]),'floor',24).focusAt,[155,243]);
  assert.equal(pick(held,[31,137]),undefined);
  const room=SCENES.se_room;
  assert.ok(findPath(room,frame,room.exitAnchors.w)?.length);
  assert.equal(pick(held,[244,170]),undefined);
});

for(const [room,x,y] of [['se_room',344,40],['bedroom',104,30],['kitchen',168,40],['nw_room',325,31],['spare_room',168,31]]){
  test(room+' · 画中玻璃的点击、键盘靠近及举镜共用同一个中心',()=>{
    const s=roomState(room);
    const bare=getHotspots(s),glass=pick(bare,[x,y]);
    assert.equal(glass.id,room+':window');
    assert.equal(nearbyTarget(bare,glass).id,glass.id);
    assert.equal(keyboardInteraction(s,glass).command,'examine window');
    for(const arrival of Object.values(SCENES[room].sourceArrivals))
      assert.ok(findPath(SCENES[room],arrival,glass).length);
    const held=getHotspots(s,{heldItem:'binoculars'});
    const motion=lensAt(s,pick(held,[x,y]),'window',41);
    assert.deepEqual(motion.focusAt,[x,y]);
    assert.deepEqual(ranchDoorObservationChoices(s,'examine window').map(a=>a.command),
      ['look through window','push window','listen to window']);
  });
}
