import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {skinkGripCut,drawSkinkGrip,SKINK_POCKET_SECONDS,captureBeat,captureCue,capturePose,circlePose,heldSkinkPose,skinkBodyTarget,litFissure} from '../skink-capture-art.js';
import {pointerTarget} from '../interaction-targets.js';
import {resolveInteraction} from '../interaction-intent.js';
import {SKINK_CREVICE} from '../skink-capture.js';

globalThis.Image=class{};
const {tunnelEmitters}=await import('../underground-art.js');
const player={x:253,y:172,face:'right'},room='underground_1';
test('缝底的磷光只从真实窄口发出，离开西室既没有木片图标也没有远处光晕',()=>{
  const s={room,flags:[],itemLoc:{splinter:SKINK_CREVICE,lantern:'underground_2'}};
  assert.deepEqual(tunnelEmitters(s,player,[]),[{id:'splinter',...litFissure}]);
  s.room='underground_2';assert.deepEqual(tunnelEmitters(s,player,[]),[]);
});
test('脚边身体与手中的物体分开命中，圈跑时一点就抓，入袋后不留重复对象',()=>{
  for(const t of [0,.1,.65,1.1,2.9]){
    const feet=skinkBodyTarget(room,{canTake:true},player,t),pose=circlePose(player,t);
    assert.equal(pointerTarget([feet],pose),feet);
    assert.equal(resolveInteraction({},feet),'take skink');
    assert.equal(feet.actorRelative,true);
    const hand=skinkBodyTarget(room,{held:true},player,t);
    assert.equal(pointerTarget([hand],heldSkinkPose(player,t)),hand);
    assert.equal(resolveInteraction({},hand),'put skink in pocket');
    assert.equal(skinkBodyTarget(room,{pocketed:true},player,t),null);
  }
});
test('两盏光引起折返，只设木片则东逃；手中挣脱另走手到缝的路',()=>{
  const initial={stage:'inactive'},wood={stage:'middle'},circle={stage:'circling'};
  assert.equal(captureBeat(initial,circle,room),'turn-back');
  assert.equal(captureBeat(initial,wood,room),'flush-east');
  assert.equal(captureBeat(circle,circle,room),null);
  assert.equal(captureCue('turn-back','软木掉到了缝底',false),false);
  assert.equal(captureCue('turn-back','向东侧隧道逃去。',false),true);
  const start=capturePose('turn-back',0,player),turn=capturePose('turn-back',1.6,player);
  assert.deepEqual([start.x,start.y],[litFissure.x,litFissure.y]);assert.ok(turn.x>450 && turn.y<145);
  assert.equal(capturePose('flush-east',1.6,player),null);
  const escaped=captureBeat({held:true},{stage:'crevice'},room),hand=heldSkinkPose(player,0);
  assert.equal(escaped,'slip-crevice');assert.equal(capturePose(escaped,0,player).x,hand.x);
  const end=capturePose(escaped,1.3,player);assert.ok(Math.hypot(end.x-litFissure.x,end.y-litFissure.y)<1);
  assert.equal(captureBeat({held:true},{stage:'pocket',pocketed:true},room),null);
});
test('抓住时看见掌中真物，塞袋后袋口合拢，静帧、读档和超时不会重播',()=>{
  const held={held:true},pocket={pocketed:true};
  assert.equal(skinkGripCut({},held),'hold');assert.equal(skinkGripCut(held,pocket),'pocket');
  assert.equal(skinkGripCut(held,held),null);assert.equal(skinkGripCut(pocket,pocket),null);
  const src='./assets/skink-hand-pocket-v1.webp',asset=readFileSync(new URL('../'+src,import.meta.url));
  assert.equal(asset.toString('ascii',8,12),'WEBP');
  const sheet={naturalWidth:384,naturalHeight:576},rows=[];
  const c=new Proxy({globalAlpha:1,drawImage(_,x,y){rows.push(y);}},{get:(o,k)=>k in o?o[k]:()=>{}});
  const get=id=>id===src?sheet:null;
  assert.ok(drawSkinkGrip(c,'hold',4,get));assert.ok(drawSkinkGrip(c,'pocket',.2,get));
  assert.ok(drawSkinkGrip(c,'pocket',1,get));assert.ok(drawSkinkGrip(c,'pocket',.02,get,true));
  assert.equal(drawSkinkGrip(c,'pocket',SKINK_POCKET_SECONDS,get),false);assert.equal(drawSkinkGrip(c,null,0,get),false);
  assert.deepEqual(rows,[0,192,384,384]);
});
