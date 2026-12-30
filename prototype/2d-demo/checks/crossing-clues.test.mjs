import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrologueSession} from '../engine-adapter.js';
import {getHotspots} from '../interaction-catalog.js';
import {pointerTarget} from '../interaction-targets.js';
import {keyboardInteraction} from '../interaction-context.js';
import {resolveHeldSelf,resolveInteraction} from '../interaction-intent.js';
import {installCarriedGnomon,lockPortalShadow} from './vertex-install-fixture.mjs';
import {landInJapan} from './japan-route-fixture.mjs';
import {markName} from '../dial-inspection.js';
import {canReadBolt,wabeClue,shadowLandmark,threadDetail} from '../wabe-exploration.js';
import {canUnfoldInJapan,crossingClue,crossingFeedback} from '../crossing-clues.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {SCENES} from '../scene-manifest.js';

async function start(room='vertex'){
  const e=createPrologueSession();
  await e.transitionChapter({to:'wabe',roomCandidates:[room]});
  e.state.take('gnomon');
  return e;
}
async function play(e,...commands){
  for(const input of commands){
    await e.processInput(input);
    assert.equal(e.state.dead,false,input);
  }
}
function snapshot(e){
  const room=e.state.room,[x,y]=SCENES[room].spawn;
  return makeVisualSave(e,{room,x,y,face:'up'});
}

test('铭文反转后仍可对照随身指针，黑暗中不能凭空看螺栓',async()=>{
  const e=await start('arboretum'),s=e.state,lines=[];
  e.ui.text=t=>lines.push(t);
  for(const flipped of [false,true]){
    assert.equal(s.flipped,flipped);
    assert.equal(canReadBolt(s),true);
    const input=resolveHeldSelf('gnomon',s);
    assert.equal(input,'examine bolt');
    await play(e,input);
    assert.match(lines.pop(),/左旋/);
    assert.deepEqual(threadDetail(s,input),{boltThread:'left'});
    if(!flipped){
      await play(e,'n','u');
      assert.equal(canReadBolt(s),false);
      assert.equal(threadDetail(s,input),null);
      await play(e,'s','d');
    }
  }
});

test('读盘面不会误转，停准后影尖指向地标，不能从预选、错位和已消失的门获得虚假线索',async()=>{
  const e=await start(),s=e.state,seen=new Set(['vertex:ring']);
  await installCarriedGnomon(e);
  const targets=getHotspots(s);
  assert.equal(pointerTarget(targets,{x:209,y:112}).id,'vertex:sundial');
  assert.equal(pointerTarget(targets,{x:286,y:132}).id,'vertex:ring');
  assert.equal(pointerTarget(targets,{x:180,y:122}).id,'vertex:lever');
  assert.equal(shadowLandmark(s),null);
  assert.match(wabeClue(s,seen),/拉杆/);
  await play(e,'push lever');
  assert.equal(shadowLandmark(s),null);
  assert.match(wabeClue(s,seen),/偏离/);
  await play(e,'turn ring to sixth symbol','turn ring to first symbol');
  assert.equal(shadowLandmark(s),null);
  assert.match(wabeClue(s,seen),/欧米伽/);
  const places=['waterfall','ossuary','wabe_mesa','herb_garden','moor','the_river'];
  for(const [i,number] of ['second','third','fourth','fifth','sixth','seventh'].entries()){
    await play(e,'turn ring to '+number+' symbol');
    const before=s.serialize();
    assert.equal(shadowLandmark(s),places[i]);
    assert.ok(wabeClue(s,seen).includes(markName(i+2)));
    assert.deepEqual(s.serialize(),before);
  }
  assert.equal(markName(6),'火星');
  await play(e,'turn ring to sixth symbol');
  s.setFlag('moor_door_spent');
  assert.equal(shadowLandmark(s),null);
  assert.match(wabeClue(s,seen),/消失/);
  await play(e,'turn ring to second symbol','d');
  assert.equal(s.flipped,true);
  assert.match(wabeClue(s,seen),/东边的沼泽/);
  await play(e,'e');
  assert.equal(s.room,'south_bog');
  assert.match(wabeClue(s,seen),/东边的水声/);
});

test('最后一拍点瀑布白门直接带着皂膜过门，查看提示不扣时间，穿门前进度仅能用于这次行程',async()=>{
  const e=await start(),s=e.state;
  await lockPortalShadow(e,'second');
  await play(e,'d',s.flipped?'ne':'nw','n','enter dish');
  for(let i=0;i<4&&!s.hasFlag('giant_bubble_wrapped');i++)await play(e,'wait');
  await play(e,'wait','s',s.flipped?'se':'sw');
  assert.equal(s.cnt('giant_bubble_age'),3);
  const gate=getHotspots(s).find(o=>o.id==='waterfall:mushroom');
  const atGate=snapshot(e);
  assert.equal(resolveInteraction(s,gate),'in');
  assert.equal(keyboardInteraction(s,gate).command,'in');
  await play(e,'in');
  assert.equal(s.room,'orbit_space');
  assert.ok(s.hasFlag('orbit_film_frozen'));
  const save=snapshot(e);
  assert.match(crossingClue(s),/泡膜/);
  assert.deepEqual(s.serialize(),save.engine.state);
  const packet={...save,portalDeparture:atGate};
  assert.deepEqual(parseVisualSave(packet).portalDeparture,atGate);
  const wrong=structuredClone(packet);
  wrong.portalDeparture.engine.state.turns+=50;
  assert.throws(()=>parseVisualSave(wrong),/白门/);
  assert.equal(parseVisualSave(save).portalDeparture,undefined);
});

test('圆池塘取到但没有展开的纸鸟可以在避难所展开，女孩重折后不能再拆',async()=>{
  const e=await start(),s=e.state;
  s.take('paper_bird');s.take('umbrella');
  await landInJapan(e);
  for(let i=0;i<8&&!s.hasFlag('girl_found_playground');i++)await play(e,'wait');
  await play(e,'give umbrella to girl','e','take spade');
  assert.equal(canUnfoldInJapan(s),true);
  assert.equal(keyboardInteraction(s,null,{heldItem:'paper_bird'}).command,'open paper bird');
  const girl=()=>getHotspots(s).find(o=>o.kind==='japan_girl');
  assert.match(crossingFeedback(s,'paper_bird',girl()),/展开/);
  assert.match(crossingClue(s),/折痕/);
  await play(e,resolveHeldSelf('paper_bird',s));
  assert.ok(s.hasFlag('bird_unfolded'));
  const offer=resolveInteraction(s,girl(),{heldItem:'paper_bird'});
  assert.equal(offer,'give paper to girl');
  await play(e,offer);
  assert.equal(canUnfoldInJapan(s),false);
  assert.ok(!s.hasFlag('bird_unfolded'));
  await play(e,'w','ride bird','enter white door');
  assert.equal(s.room,'moor');
  assert.equal(s.itemAt('paper_bird'),'destroyed');
  assert.ok(s.has('spade'));
});
