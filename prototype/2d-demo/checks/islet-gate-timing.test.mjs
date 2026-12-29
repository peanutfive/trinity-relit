import assert from 'node:assert/strict';
import test from 'node:test';
import {createPrologueSession} from '../engine-adapter.js';
import {ferryView} from '../ferry-state.js';
import {desertClockView} from '../desert-clock.js';
import {isletDoorView,isletGateBeat,vertexShadowView} from '../islet-shadow.js';
import {offerVigil,nextVigil,vigilTrail,waitNotice} from '../islet-vigil.js';
import {installCarriedGnomon} from './vertex-install-fixture.mjs';

const birdFlag='roadrunner_entered_white_door';
const beatLines=[['open','白门打开了'],['sweep','影子徐徐掠过'],['close','门在轻微'],['bird','走鹃朝你']];
function beats(lines){
  return lines.flatMap(line=>beatLines.filter(([,part])=>line.includes(part)).map(([beat])=>beat));
}
async function step(game,command){
  const lines=[], before=game.state.serialize();
  game.ui.text=game.ui.system=line=>lines.push(line);
  await game.processInput(command);
  assert.equal(game.state.dead,false,command);
  return {lines,events:beats(lines),beat:isletGateBeat(before,game.state),moves:game.state.turns-before.turns};
}
async function toPhase(game,sector,phase){
  for(let n=0;n<169;n++){
    const view=vertexShadowView(game.state);
    if(view.sector===sector && view.phase===phase)return;
    assert.equal((await step(game,'look')).moves,1);
  }
  assert.fail('未抵达目标刻度');
}
async function resume(save){
  const game=createPrologueSession();
  assert.ok(await game.deserialize(structuredClone(save)));
  return game;
}
async function prepareSandbar(){
  // Focus on the clock and the ferry. The acquisition of the fare and the
  // carried objects has separate full-route coverage.
  const game=createPrologueSession(),s=game.state;
  await game.transitionChapter({to:'wabe',roomCandidates:['bottom_of_stairs']});
  await game.processInput('u');s.take('gnomon');
  await installCarriedGnomon(game);
  s.wear('shroud');
  for(const id of ['silver_coin','bandage','spade','splinter'])s.take(id);
  for(const cmd of ['turn ring to sixth symbol','d','sw'])await game.processInput(cmd);
  for(let n=0;n<12 && !ferryView(s).docked;n++)await game.processInput('look');
  for(const cmd of ['enter dory','give silver coin to oarsman'])await game.processInput(cmd);
  assert.equal(s.room,'sand_bar');
  assert.ok(vertexShadowView(s).leverUp);
  return game.serialize();
}
const sandbar=prepareSandbar();

test('岛上投物先结算门态；晚一拍没赶上时，下一轮仍能取回屋中原物',async()=>{
  let g=await resume(await sandbar);
  await step(g,'s');await toPhase(g,12,4);
  for(const [item,location,events] of [
    ['bandage','islet',['open','bird']],['spade','shack',['sweep']],['splinter','shack',['close']],
  ]){
    const score=g.state.score;
    const result=await step(g,'throw '+item+' through door');
    assert.equal(result.beat,events[0]);assert.equal(result.moves,1);
    assert.equal(g.state.itemAt(item),location);assert.equal(g.state.score,score);
    assert.deepEqual(result.events,events);
    assert.deepEqual(beats(result.lines.slice(0,1)),[]);
    assert.match(result.lines[0],location==='islet'?/撞上关着的门/:/穿过敞开的门/);
    const old=g.state.serialize();
    g=await resume(g.serialize());
    assert.equal(isletGateBeat(old,g.state),null);
    assert.equal(g.state.itemAt(item),location);
  }
  await step(g,'enter door');assert.equal(g.state.room,'islet');
  await toPhase(g,12,4);
  assert.deepEqual((await step(g,'wait')).events,['open']);
  const entry=await step(g,'enter door');
  assert.equal(g.state.room,'shack');assert.deepEqual(entry.events,[]);
  assert.equal(desertClockView(g.state).seconds,17925);
  for(const id of ['spade','splinter']){
    assert.equal(g.state.itemAt(id),'shack');
    await step(g,'take '+id);assert.ok(g.state.carrying(id));
  }
  assert.equal(g.state.itemAt('bandage'),'islet');
});

test('等待在影尖的可见变化处停下；影子离开后查看、重载均不推进时钟',async()=>{
  const g=await resume(await sandbar);
  await step(g,'s');await toPhase(g,11,10);
  const absent=await step(g,'examine shadow');
  assert.equal(absent.moves,0);assert.deepEqual(absent.events,[]);
  for(const [elapsed,sector,phase,beat] of [
    [3,12,0,null],[4,12,4,null],[1,12,5,'open'],[1,12,6,'sweep'],[1,12,7,'close'],
    [4,12,11,null],[2,0,0,null],[4,0,4,null],
  ]){
    const r=await step(g,'wait'),v=vertexShadowView(g.state);
    assert.deepEqual([r.moves,v.sector,v.phase,r.beat],[elapsed,sector,phase,beat]);
    if(phase===11||sector===0&&phase===0)assert.match(r.lines.join('\n'),/南/);
  }
  const old=g.state.serialize(),again=await resume(g.serialize());
  assert.equal((await step(again,'examine shadow')).moves,0);
  assert.equal(isletGateBeat(old,again.state),null);
});

test('从沙洲抵岛按到达前后两种门态排列鸟与门的反馈，只在现场发生',async()=>{
  for(const [phase,events,beat] of [[4,['open','bird'],'open'],[5,['bird','sweep'],'sweep'],[6,['bird','close'],'close'],[7,[],null]]){
    const g=await resume(await sandbar);
    await toPhase(g,12,phase);
    assert.equal(g.state.hasFlag(birdFlag),false);
    const entry=await step(g,'s');
    assert.deepEqual(entry.events,events,'到达前相位 '+phase);
    assert.equal(entry.beat,beat);
    assert.equal(g.state.hasFlag(birdFlag),events.includes('bird'));
    const leave=await step(g,'n');
    assert.equal(g.state.room,'sand_bar');assert.deepEqual(leave.events,[]);
    assert.equal(leave.beat,null);
  }
});

test('固定影尖、旧渡程及指针不在盘上时不触发门扇演出',async()=>{
  const g=await resume(await sandbar);
  await toPhase(g,12,4);await step(g,'s');
  const before=g.state.serialize();
  await step(g,'look');const after=g.state.serialize();
  assert.equal(isletGateBeat(before,after),'sweep');assert.equal(isletDoorView(after).open,true);
  for(const flag of ['locked','legacy_islet_crater','missing']){
    const copy=structuredClone(after);
    if(flag==='locked')copy.flags=copy.flags.filter(id=>id!=='vertex_lever_up');
    else if(flag==='missing')delete copy.itemLoc.gnomon;
    else copy.flags.push(flag);
    assert.equal(isletGateBeat(before,copy),null,flag);
  }
});

test('十三处影尖与可点击的尖端重合，可行走的观察点不会覆盖门板',async()=>{
  const {getHotspots}=await import('../interaction-catalog.js');
  const {pointerTarget}=await import('../interaction-targets.js');
  const {gateFrame}=await import('../islet-gate.js');
  const {isBlocked}=await import('../world.js');
  const {SCENES}=await import('../scene-manifest.js');
  const g=await resume(await sandbar);
  await step(g,'s');await toPhase(g,12,0);
  for(let i=0;i<13;i++){
    const targets=getHotspots(g.state),o=targets.find(o=>o.id==='islet:shadow');
    const v=gateFrame(g.state,null,0);
    assert.deepEqual(o.faceAt,[v.x,v.y]);
    assert.ok(!isBlocked(SCENES.islet,o.x,o.y),'影尖 '+i);
    assert.equal(pointerTarget(targets,{x:v.x-4,y:v.y+1})?.id,o.id);
    assert.equal(pointerTarget(targets,{x:363,y:135},{padding:5})?.id,'islet:gate');
    await step(g,'look');
  }
  assert.equal(gateFrame(g.state,null,0),undefined);
});

test('早投的绷带先弹回，门开才见走鹃落地小跑，最后一拍投物先穿过再关门',async()=>{
  const {gateMotion,gateFrame}=await import('../islet-gate.js');
  const {sampleRoadrunnerBeat}=await import('../roadrunner-art.js');
  const {recordCompanionArrival}=await import('../roadrunner-layout.js');
  const g=await resume(await sandbar);
  await step(g,'s');await toPhase(g,12,4);
  const before=g.state.serialize();
  await step(g,'throw bandage through door');
  const swing=gateMotion(before,g.state,0,{sill:true});
  assert.equal(gateFrame(g.state,swing,1).turn,0);
  const run=recordCompanionArrival(before,g.state);
  run.delay=swing.delay;
  const poses=new Set();
  for(let t=0;t<5;t+=.03){
    const {bird}=sampleRoadrunnerBeat('door',t,run);
    if(!bird)break;
    poses.add(bird.pose);
    if(bird.pose!=='offer')assert.equal(gateFrame(g.state,swing,t).turn,1);
  }
  assert.deepEqual([...poses],['offer','flutter','run']);
  await step(g,'wait');
  const last=g.state.serialize();
  await step(g,'throw spade through door');
  const back=gateMotion(last,g.state,0,{});
  assert.equal(gateFrame(g.state,back,.8).turn,1);
  assert.equal(gateFrame(g.state,back,1.5).turn,0);
  assert.equal(gateFrame(g.state,null,0).turn,0);
  assert.equal(gateMotion(last,last,0),undefined);
});

test('在影尖触门之前，裸方向不扣步，明确尝试推门仍先受阻再放鸟',async()=>{
  const g=await resume(await sandbar);
  await step(g,'s');await toPhase(g,12,4);
  for(const cmd of ['in','go in']){
    const {moves,lines}=await step(g,cmd);
    assert.equal(moves,0);assert.match(lines[0],/白门关着/);
    assert.equal(vertexShadowView(g.state).phase,4);
  }
  for(const cmd of ['enter door','go through door']){
    const first=await resume(g.serialize());
    const {moves,events,lines}=await step(first,cmd);
    assert.equal(moves,1);assert.deepEqual(events,['open','bird']);assert.match(lines[0],/白门关着/);
    assert.equal(first.state.room,'islet');
    assert.equal(offerVigil(first.state,'wait'),false);
    for(const action of ['in','go in','enter door','go through the white door']){
      const inside=await resume(first.serialize());
      assert.equal((await step(inside,action)).moves,1);
      assert.equal(inside.state.room,'shack');assert.equal(desertClockView(inside.state).seconds,17925);
    }
  }
});

test('失手后守候沿用逐次等候，换天、影缘和门开均交还控制，不向存档写入计划',async()=>{
  const g=await resume(await sandbar);
  assert.equal(offerVigil(g.state,'wait'),false);
  await step(g,'s');await toPhase(g,12,6);
  await step(g,'throw bandage through door');
  await step(g,'enter door');
  const stops=[];
  for(let i=0;i<55&&!isletDoorView(g.state).open;i++){
    assert.ok(offerVigil(g.state,'examine sun'));
    const before=g.state.serialize();
    const {lines}=await step(g,'wait');
    const again=nextVigil(before,g.state,lines,2);
    assert.equal(g.state.itemAt('bandage'),'shack');
    if(again){
      assert.equal(nextVigil(before,g.state,[waitNotice,lines[0]],2),null);
      assert.deepEqual(lines,[waitNotice]);
      const spot={faceAt:[240,254]};
      assert.deepEqual(vigilTrail(spot,again,2).faceAt,again.from);
      assert.deepEqual(vigilTrail(spot,again,3).faceAt,spot.faceAt);
    }else stops.push(g.state.counters.vertex_shadow_tick);
  }
  assert.deepEqual(stops,[167,0,156,161]);
  const atGate=await resume(g.serialize());
  assert.equal(offerVigil(atGate.state,'examine door'),false);
  await step(atGate,'in');assert.equal(atGate.state.room,'shack');
  await step(atGate,'take bandage');assert.ok(atGate.state.has('bandage'));
  const old=g.state.serialize();
  old.counters.vertex_shadow_tick=154;
  for(const id of ['legacy','locked','missing']){
    const s=structuredClone(old);
    if(id==='missing')delete s.itemLoc.gnomon;
    if(id==='locked')s.flags=s.flags.filter(x=>x!=='vertex_lever_up');
    if(id==='legacy')s.flags.push('legacy_islet_crater');
    assert.equal(offerVigil(s,'wait'),false,id);
  }
});
