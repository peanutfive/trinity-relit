import assert from 'node:assert/strict';
import test from 'node:test';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';
import {yardLensMotion} from '../ranch-yard-layout.js';

const locations={
  se_yard:{from:'sw_yard',points:{house:[71,59],wall:[239,229],path:[73,143],deck:[256,42]},floor:[183,38]},
  front_deck:{from:'se_yard',points:{house:[49,125],wall:[344,88],path:[142,250],deck:[230,172]},floor:[180,175]},
  ne_yard:{from:'front_deck',points:{house:[59,125],wall:[285,39],path:[143,188],deck:[252,238]},floor:[170,229]},
};
const focus={house:3,wall:4,path:14,deck:6};
const snapshot=s=>({...s.serialize(),visual:{effects:true,player:{x:160,y:169}}});
const at=(objs,[x,y])=>pointerTarget(objs,{x,y},{padding:5});

for(const [room,{points,from,floor}] of Object.entries(locations)){
  test(room+' 的房、墙、路和木缘可走近观察，中心木板留给移动',()=>{
    const s=new GameState();s.chapter='ranch';s.room=room;s.wear('binoculars');
    const scene=SCENES[room],arrival=scene.sourceArrivals[from];
    for(const heldItem of [null,'binoculars']){
      const spots=getHotspots(s,{heldItem});
      assert.equal(at(spots,floor),undefined);
      for(const [target,p] of Object.entries(points)){
        const spot=at(spots,p);
        assert.equal(spots.filter(o=>o.id===room+':'+target).length,1);
        assert.equal(spot?.id,room+':'+target);assert.equal(nearbyTarget(spots,spot)?.id,spot.id);
        assert.ok(findPath(scene,arrival,spot)?.length);
        const command=keyboardInteraction(s,spot,{heldItem}).command;
        const bare=room==='ne_yard'&&target==='wall'?'stone wall':target;
        assert.equal(command,heldItem?'look at '+target+' through binoculars':'examine '+bare);
        const before=snapshot(s),after={...before,turns:1,counters:{binoculars_shore_target:focus[target]}};
        const motion=yardLensMotion(before,after,command);
        if(!heldItem){assert.equal(motion,null);continue;}
        assert.equal(motion.plateURL,scene.background.image);assert.equal(motion.still,false);
        assert.ok(yardLensMotion({...before,counters:after.counters},after,command).still);
      }
    }
  });
}
test('东北院外门窄门叶举镜，余下把手与门洞保持开关和通行',()=>{
  const room='ne_yard',s=new GameState();s.room=room;s.chapter='ranch';s.take('binoculars');
  for(const open of [false,true]){
    if(open)s.setFlag('ne_yard_outside_door_open');
    const spots=getHotspots(s,{heldItem:'binoculars'});
    const point=open?[100,134]:[90,144],door=at(spots,point);
    assert.equal(door?.id,'ne_yard:outside-door-view');
    assert.equal(nearbyTarget(spots,door).id,door.id);
    assert.equal(at(spots,open?[100,155]:[90,156]).id,'ne_yard:outside-door');
    if(open)assert.equal(at(spots,[86,148]).id,'ne_yard:outside-door:opening');
    assert.ok(!getHotspots(s).some(o=>o.id===door.id));
    const command=keyboardInteraction(s,door,{heldItem:'binoculars'}).command;
    assert.equal(command,'look at outside door through binoculars');
    const before=snapshot(s),after={...before,turns:1,counters:{binoculars_shore_target:19}};
    const m=yardLensMotion(before,after,command);
    assert.deepEqual(m.focusAt,point);
    assert.deepEqual(m.overlays,open?['./assets/ranch-ne_yard-door-open-v1.png']:[]);
  }
});
