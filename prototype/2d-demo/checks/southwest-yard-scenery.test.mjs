import test from 'node:test';
import assert from 'node:assert/strict';
import {GameState} from '../../js/engine.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget,nearbyTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {yardLensMotion} from '../ranch-yard-layout.js';
import {SCENES} from '../scene-manifest.js';
import {findPath} from '../world.js';

globalThis.Image=class{complete=true;naturalWidth=1280;set src(value){this.url=value;}};
const {drawRanchMotion}=await import('../ranch-art.js');

const rooms={
  sw_ranch:{house:[377,53],wall:[304,123],path:[251,200],shut:[243,101],open:[230,83],
    shutLatch:[257,110],openLatch:[242,72],gap:[246,105],arrival:'se_ranch'},
  sw_yard:{house:[282,40],wall:[263,226],path:[326,111],shut:[100,195],open:[86,172],
    shutLatch:[115,205],openLatch:[97,157],gap:[104,202],arrival:'sw_ranch'},
};
for(const [room,sites] of Object.entries(rooms)){
  test(room+' 同一铁门的两种姿态均可举镜，门把、门洞、裸眼与道路各有入口',()=>{
    const s=new GameState();s.chapter='ranch';s.room=room;s.take('binoculars');
    const scene=SCENES[room],arrival=scene.sourceArrivals[sites.arrival];
    for(const open of [false,true]){
      if(open)s.setFlag('sw_yard_iron_gate_open');
      for(const heldItem of [null,'binoculars']){
        const spots=getHotspots(s,{heldItem});
        const hit=p=>pointerTarget(spots,{x:p[0],y:p[1]},{padding:5});
        for(const [id,focus] of [['house',3],['wall',4],['path',14],['gate',17]]){
          const point=id==='gate'?sites[open?'open':'shut']:sites[id],obj=hit(point);
          if(id==='gate'&&!heldItem){
            assert.ok(!spots.some(o=>o.id===room+':gate'));
            continue;
          }
          assert.equal(obj?.id,room+':'+id);
          assert.equal(nearbyTarget(spots,{...obj,face:'up'}).id,obj.id);
          assert.ok(findPath(scene,arrival,obj)?.length,room+' '+id);
          const cmd=keyboardInteraction(s,obj,{heldItem}).command;
          assert.equal(cmd,heldItem?'look at '+id+' through binoculars':'examine '+id);
          if(!heldItem)continue;
          const before={...s.serialize(),visual:{player:obj,effects:true}};
          const after={...before,turns:before.turns+1,counters:{binoculars_shore_target:focus}};
          const m=yardLensMotion(before,after,cmd);
          assert.deepEqual(m.focusAt,point);
          assert.ok(yardLensMotion({...before,counters:after.counters},after,cmd).still);
          const calls=[];
          drawRanchMotion(new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])}),m,.8);
          const imgs=calls.filter(c=>c[0]==='drawImage');
          assert.equal(imgs.length,open?2:1);
          if(open){assert.ok(imgs[1][1].url.endsWith('ranch-'+room+'-gate-open-v1.png'));
            assert.deepEqual(imgs[1].slice(2),imgs[0].slice(2));}
        }
        assert.equal(hit(sites[open?'openLatch':'shutLatch']).actions[0].command,open?'close iron gate':'open iron gate');
        if(open)assert.equal(hit(sites.gap).id,room+':iron-gate:opening');
      }
    }
  });
}
