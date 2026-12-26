import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {makeVisualSave,parseVisualSave} from '../save.js';
import {SCENES} from '../scene-manifest.js';
import {pointInPolygon} from '../world.js';
import {bankEntry,bankRetryLabel,canRewindBank,waterLoss} from '../reservoir-return.js';
import {canRestCage,isRanchTrail,ranchClue,reservoirPages,trailTime} from '../ranch-exploration.js';
import {cageStatus} from '../cliff-encounter.js';

const snapshot=e=>{
  const room=e.state.room,[x,y]=SCENES[room].spawn;
  return makeVisualSave(e,{room,x,y,face:'up'});
};

async function arrive(room='under_windmill'){
  const e=createPrologueSession();
  await e.transitionChapter({to:'ranch',roomCandidates:[room]});
  const s=e.state;
  s.setFlag('cottage_magpie_escaped');
  s.setFlag('cage_has_lemming');
  for(const [id,loc] of Object.entries({cage:'inventory',lemming:'cage',watch:'worn',skink:'pocket'}))s.placeItem(id,loc);
  return e;
}

test('画面尽头的土路有唯一可点击的方向',()=>{
  for(const [room,dir,x,y] of [
    ['shallow_crater','se',446,283],['nw_ranch','nw',8,21],['nw_ranch','e',477,81],
    ['ne_ranch','s',266,284],['front_yard','ne',447,5],['front_yard','se',476,279],
    ['north_reservoir','se',475,284],['north_reservoir','sw',12,282],['south_reservoir','ne',466,4],
    ['under_windmill','nw',16,5],['under_windmill','sw',54,283],
  ]){
    const hits=Object.entries(SCENES[room].exitPointerPolygons).filter(([,poly])=>pointInPolygon(x,y,poly));
    assert.deepEqual(hits.map(([d])=>d),[dir],room);
  }
});

test('赶路只标明已知长路的用时，短路、岔路和未戴表时不预报',()=>{
  const s={room:'shallow_crater',counters:{desert_clock_arrival_turn:5},itemLoc:{watch:'worn'}};
  const road={target:'nw_ranch'};
  assert.equal(trailTime(s,road,false),'步行 5分');
  assert.equal(trailTime(s,road,true),'跑 2分30秒');
  for(const attr of [{locked:true},{possibleTargets:['nw_ranch','ne_ranch']},{interactionOnly:true}]){
    assert.equal(isRanchTrail(s.room,{...road,...attr}),false);
    assert.equal(trailTime(s,{...road,...attr},true),'');
  }
  assert.equal(trailTime({...s,room:'front_yard'},{target:'north_reservoir'},true),'');
  assert.equal(trailTime({...s,counters:{}},road,false),'');
  assert.equal(trailTime({...s,itemLoc:{watch:'pocket'}},road,false),'');
});

test('木台翻折按实际去向提示沉物和溺亡，续玩保留最初登梯处',async()=>{
  const e=await arrive(),s=e.state,origin=snapshot(e),start=origin.engine.state;
  assert.ok(canRestCage(s,'cage'));
  assert.match(ranchClue(s),/干燥/);
  await e.processInput('u');
  assert.equal(s.room,'windmill');
  assert.ok(bankEntry(start.room,s.room));
  assert.equal(canRestCage(s,'cage'),false);
  assert.ok(canRewindBank(start,s));
  const top=snapshot(e);
  await e.processInput('take binoculars');
  assert.equal(s.room,'reservoir');
  assert.equal(s.turns,top.engine.state.turns);
  assert.deepEqual(waterLoss(top.engine.state,s),{sunk:['cage'],drowned:true});
  assert.equal(s.itemAt('skink'),'pocket');
  assert.equal(s.itemAt('watch'),'worn');
  const packet={...snapshot(e),bankDeparture:origin};
  assert.deepEqual(parseVisualSave(JSON.stringify(packet)).bankDeparture,origin);
  assert.equal(bankRetryLabel(start),'回到登梯前');
  for(const invalidate of [
    a=>a.flags.push('binoculars_broken'),
    a=>a.turns=s.turns,
    a=>a.counters.desert_clock_arrival_turn=31,
  ]){
    const altered=structuredClone(packet);
    invalidate(altered.bankDeparture.engine.state);
    assert.throws(()=>parseVisualSave(altered),/岸边/);
  }
  assert.equal(canRewindBank(start,{...packet.engine.state,chapter:'desert'}),false);
  assert.equal(canRewindBank(start,{...packet.engine.state,room:'front_yard'}),false);
});

test('安全下梯不留重试，第四次登梯直接落水仍可回到这次登梯前',async()=>{
  const e=await arrive(),s=e.state;
  for(let i=0;i<3;i++){
    const a=snapshot(e);
    await e.processInput('u');
    await e.processInput('d');
    assert.equal(s.room,'under_windmill');
    assert.equal(canRewindBank(a.engine.state,s),false);
  }
  const last=snapshot(e);
  assert.equal(last.engine.state.counters.windmill_strain,3);
  await e.processInput('u');
  assert.equal(s.room,'reservoir');
  assert.ok(canRewindBank(last.engine.state,s));
});

test('从岸边携笼跳水并不丢笼，背包同步变化，浮出时不重复报告',async()=>{
  const e=await arrive('edge_reservoir'),s=e.state;
  const dry=snapshot(e).engine.state;
  assert.equal(bankRetryLabel(dry),'回到入水前');
  await e.processInput('n');
  assert.ok(bankEntry(dry.room,s.room));
  assert.deepEqual(waterLoss(dry,s),{sunk:[],drowned:true});
  assert.match(cageStatus(s),/溺死的旅鼠/);
  await e.processInput('d');
  const submerged=snapshot(e).engine.state;
  assert.ok(canRewindBank(dry,s));
  await e.processInput('u');
  assert.equal(waterLoss(submerged,s),null);
  await e.processInput('s');
  assert.equal(s.room,'edge_reservoir');
  assert.ok(canRewindBank(dry,s));
  assert.equal(canRewindBank(dry,{...snapshot(e).engine.state,room:'under_windmill'}),false);
});

test('只收拢对应的中文抵达段落，减少动效时补足伸手动作，保留插入消息',()=>{
  const lines=['木板发出刺耳的吱呀声。','你向望远镜伸出手……','咔嚓！木台倾翻。','……水便灌进了嘴里。','你在一座大型水泥蓄水池里踩水。','石龙子在你的口袋里扭动。'];
  const collapse=effects=>reservoirPages(lines,'reservoir','take binoculars',effects);
  assert.match(collapse(true)[0],/^咔嚓/);
  assert.match(collapse(false)[0],/伸手/);
  assert.equal(collapse(true)[1],lines[5]);
  assert.deepEqual(reservoirPages(lines,'reservoir','wait',true),lines);
  const dive=['[你先屏住了呼吸]','你沉入水下。','四周一片漆黑。'];
  assert.deepEqual(reservoirPages(dive,'underwater','d',true),[dive.join('')]);
  const warning=[...dive,'你快憋不住气了。'];
  assert.deepEqual(reservoirPages(warning,'underwater','d',true),warning);
});
